import mongoose from "mongoose";

import Bug from "../models/Bug.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import Comment from "../models/Comment.js";
import Activity from "../models/Activity.js";
import Notification from "../models/Notification.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    createBugSchema,
    updateBugSchema,
    assignBugSchema,
    updateStatusSchema,
    bugQuerySchema
} from "../validators/bugValidator.js";

import {
    canAccessProject
} from "../middleware/bugMiddleware.js";

import {
    validateTransition
} from "../utils/bugLifecycle.js";

import {
    logActivity
} from "../services/activityService.js";

import {
    createNotification,
    notifyUsers
} from "../services/notificationService.js";


// ==========================================
// POPULATE BUG REFERENCES
// ==========================================

const populateBug = query => query
    .populate("project", "name key status")
    .populate("reportedBy", "name email role")
    .populate("assignedTo", "name email role");


// ==========================================
// 1. CREATE BUG
// ==========================================

export const createBug = asyncHandler(
    async (req, res) => {

        const data = createBugSchema.parse(req.body);

        const project = await Project.findById(
            data.project
        );

        if (!project) {
            throw new AppError(
                "Project not found",
                404
            );
        }

        if (!canAccessProject(project, req.user)) {
            throw new AppError(
                "Access denied",
                403
            );
        }

        if (project.status !== "active") {
            throw new AppError(
                "Project is not active",
                400
            );
        }

        const bug = await Bug.create({
            ...data,
            reportedBy: req.user._id,
            status: "open"
        });

        // Record activity

        await logActivity({
            bug: bug._id,
            project: bug.project,
            user: req.user._id,
            action: "bug_created",
            description: `${req.user.name} reported a bug`
        });

        // Notify project owner for critical bugs

        if (bug.severity === "critical") {

            await notifyUsers(
                [project.owner],
                {
                    sender: req.user._id,
                    bug: bug._id,
                    project: bug.project,
                    type: "critical_bug",
                    title: "Critical bug reported",
                    message: bug.title
                }
            );

        }

        res.status(201).json({
            success: true,
            message: "Bug reported successfully",
            bug
        });

    }
);


// ==========================================
// SHARED BUG LISTING LOGIC
// ==========================================

const listBugs = async (
    req,
    res,
    assignedOnly
) => {

    const query = bugQuerySchema.parse(req.query);

    const filter = {};

    // Project-level access control

    if (req.user.role !== "admin") {

        const projects = await Project.find({
            $or: [
                { owner: req.user._id },
                { members: req.user._id }
            ]
        }).select("_id");

        const projectIds = projects.map(
            project => project._id.toString()
        );

        if (
            query.project &&
            !projectIds.includes(
                query.project.toLowerCase()
            )
        ) {
            throw new AppError(
                "Access denied",
                403
            );
        }

        filter.project = {
            $in: projectIds
        };

    }

    // Filter by project

    if (query.project) {
        filter.project = query.project;
    }

    // Filter by status

    if (query.status) {
        filter.status = query.status;
    }

    // Filter by severity

    if (query.severity) {
        filter.severity = query.severity;
    }

    // Filter by priority

    if (query.priority) {
        filter.priority = query.priority;
    }

    // Filter by developer

    if (query.assignedTo) {
        filter.assignedTo = query.assignedTo;
    }

    // My assigned bugs

    if (assignedOnly) {
        filter.assignedTo = req.user._id;
    }

    // Search by title and description

    if (query.search) {

        const escaped = query.search.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        filter.$or = [
            {
                title: {
                    $regex: escaped,
                    $options: "i"
                }
            },
            {
                description: {
                    $regex: escaped,
                    $options: "i"
                }
            }
        ];

    }

    // Sorting

    const sortOptions = {
        newest: {
            createdAt: -1,
            _id: -1
        },
        oldest: {
            createdAt: 1,
            _id: 1
        },
        updated: {
            updatedAt: -1,
            _id: -1
        }
    };

    // Pagination

    const skip = (
        query.page - 1
    ) * query.limit;

    const [bugs, total] = await Promise.all([

        populateBug(
            Bug.find(filter)
        )
            .sort(sortOptions[query.sort])
            .skip(skip)
            .limit(query.limit),

        Bug.countDocuments(filter)

    ]);

    res.status(200).json({
        success: true,
        count: bugs.length,
        total,
        page: query.page,
        totalPages: Math.ceil(
            total / query.limit
        ),
        bugs
    });

};


// ==========================================
// 2. GET ALL BUGS
// ==========================================

export const getBugs = asyncHandler(
    async (req, res) => {

        await listBugs(req, res, false);

    }
);


// ==========================================
// 3. GET MY ASSIGNED BUGS
// ==========================================

export const getMyBugs = asyncHandler(
    async (req, res) => {

        await listBugs(req, res, true);

    }
);


// ==========================================
// 4. GET SINGLE BUG
// ==========================================

export const getBug = asyncHandler(
    async (req, res) => {

        const bug = await populateBug(
            Bug.findById(req.bug._id)
        );

        if (!bug) {
            throw new AppError(
                "Bug not found",
                404
            );
        }

        res.status(200).json({
            success: true,
            bug
        });

    }
);


// ==========================================
// 5. UPDATE BUG
// ==========================================

export const updateBug = asyncHandler(
    async (req, res) => {

        const isReporter =
            req.bug.reportedBy.toString() ===
            req.user._id.toString();

        if (
            req.user.role !== "admin" &&
            !isReporter
        ) {
            throw new AppError(
                "Access denied",
                403
            );
        }

        const data = updateBugSchema.parse(
            req.body
        );

        const bug = await Bug.findByIdAndUpdate(
            req.bug._id,
            {
                $set: data
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!bug) {
            throw new AppError(
                "Bug not found",
                404
            );
        }

        // Record updated fields

        await logActivity({
            bug: bug._id,
            project: bug.project,
            user: req.user._id,
            action: "bug_updated",
            description:
                `${req.user.name} updated bug details`,

            oldValue: Object.fromEntries(
                Object.keys(data).map(
                    key => [key, req.bug[key]]
                )
            ),

            newValue: Object.fromEntries(
                Object.keys(data).map(
                    key => [key, bug[key]]
                )
            )
        });

        res.status(200).json({
            success: true,
            message: "Bug updated successfully",
            bug
        });

    }
);


// ==========================================
// 6. ASSIGN BUG TO DEVELOPER
// ==========================================

export const assignBug = asyncHandler(
    async (req, res) => {

        const { assignedTo } =
            assignBugSchema.parse(req.body);

        // Verify developer

        const developer = await User.findOne({
            _id: assignedTo,
            role: "developer",
            isActive: true
        });

        if (!developer) {
            throw new AppError(
                "Active developer not found",
                404
            );
        }

        // Verify project membership

        const isMember = req.project.members.some(
            member =>
                member.toString() ===
                developer._id.toString()
        );

        if (!isMember) {
            throw new AppError(
                "Developer is not a project member",
                400
            );
        }

        const bug = await Bug.findOneAndUpdate(
            {
                _id: req.bug._id,
                status: {
                    $in: [
                        "open",
                        "reopened",
                        "in-progress"
                    ]
                }
            },
            {
                $set: {
                    assignedTo: developer._id
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!bug) {
            throw new AppError(
                "Bug cannot be assigned in its current status",
                409
            );
        }

        // Record assignment activity

        await logActivity({
            bug: bug._id,
            project: bug.project,
            user: req.user._id,
            action: "bug_assigned",
            description:
                `Bug assigned to ${developer.name}`,
            oldValue: req.bug.assignedTo,
            newValue: developer._id
        });

        // Notify assigned developer

        await createNotification({
            recipient: developer._id,
            sender: req.user._id,
            bug: bug._id,
            project: bug.project,
            type: "bug_assigned",
            title: "New bug assigned",
            message:
                `You have been assigned: ${bug.title}`
        });

        res.status(200).json({
            success: true,
            message: "Developer assigned successfully",
            bug
        });

    }
);


// ==========================================
// 7. UPDATE BUG STATUS
// ==========================================

export const updateBugStatus = asyncHandler(
    async (req, res) => {

        const { status } =
            updateStatusSchema.parse(req.body);

        // Validate lifecycle and permissions

        validateTransition(
            req.bug,
            status,
            req.user
        );

        const changes = {
            status
        };

        // Record resolution time

        if (status === "resolved") {
            changes.resolvedAt = new Date();
        }

        // Reset resolution time when reopened

        if (status === "reopened") {
            changes.resolvedAt = null;
        }

        const bug = await Bug.findOneAndUpdate(
            {
                _id: req.bug._id,
                status: req.bug.status,
                assignedTo:
                    req.bug.assignedTo ?? null
            },
            {
                $set: changes
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!bug) {
            throw new AppError(
                "Bug changed. Refresh and try again.",
                409
            );
        }

        // Record status change activity

        await logActivity({
            bug: bug._id,
            project: bug.project,
            user: req.user._id,
            action: "status_changed",
            description:
                `Status changed from ${req.bug.status} to ${status}`,
            oldValue: req.bug.status,
            newValue: status
        });

        // Notify reporter and assigned developer

        await notifyUsers(
            [
                bug.reportedBy,
                bug.assignedTo
            ],
            {
                sender: req.user._id,
                bug: bug._id,
                project: bug.project,
                type: "status_changed",
                title: "Bug status updated",
                message:
                    `${bug.title} is now ${status}`
            }
        );

        res.status(200).json({
            success: true,
            message: "Bug status updated successfully",
            bug
        });

    }
);


// ==========================================
// 8. DELETE BUG
// ==========================================

export const deleteBug = asyncHandler(
    async (req, res) => {

        const session =
            await mongoose.startSession();

        try {

            await session.withTransaction(
                async () => {

                    const bug = await Bug.findOne({
                        _id: req.bug._id,
                        status: "open"
                    }).session(session);

                    if (!bug) {
                        throw new AppError(
                            "Only open bugs can be deleted",
                            400
                        );
                    }

                    // Prevent orphaned attachments

                    if (bug.attachments?.length) {
                        throw new AppError(
                            "Remove attachments before deleting",
                            400
                        );
                    }

                    // Delete related comments

                    await Comment.deleteMany(
                        {
                            bug: bug._id
                        },
                        {
                            session
                        }
                    );

                    // Delete related activities

                    await Activity.deleteMany(
                        {
                            bug: bug._id
                        },
                        {
                            session
                        }
                    );

                    // Delete related notifications

                    await Notification.deleteMany(
                        {
                            bug: bug._id
                        },
                        {
                            session
                        }
                    );

                    // Delete bug

                    await Bug.deleteOne(
                        {
                            _id: bug._id
                        },
                        {
                            session
                        }
                    );

                }
            );

        } finally {

            await session.endSession();

        }

        res.status(200).json({
            success: true,
            message: "Bug deleted successfully"
        });

    }
);