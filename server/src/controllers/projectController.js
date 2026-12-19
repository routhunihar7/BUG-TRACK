import Project from "../models/Project.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    createProjectSchema,
    updateProjectSchema,
    addMemberSchema,
    objectIdSchema
} from "../validators/projectValidator.js";

// Create project
export const createProject = asyncHandler(
    async (req, res) => {
        const data = createProjectSchema.parse(req.body);

        const existingProject = await Project.findOne({
            key: data.key
        });

        if (existingProject) {
            throw new AppError(
                "Project key already exists",
                409
            );
        }

        const project = await Project.create({
            ...data,
            owner: req.user._id,
            members: [req.user._id]
        });

        res.status(201).json({
            success: true,
            message: "Project created successfully",
            project
        });
    }
);

// Get permitted projects
export const getProjects = asyncHandler(
    async (req, res) => {
        const filter = req.user.role === "admin"
            ? {}
            : {
                $or: [
                    { owner: req.user._id },
                    { members: req.user._id }
                ]
            };

        const projects = await Project.find(filter)
            .populate("owner", "name email role")
            .populate("members", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: projects.length,
            projects
        });
    }
);

// Get single project
export const getProject = asyncHandler(
    async (req, res) => {
        const project = await req.project.populate([
            {
                path: "owner",
                select: "name email role"
            },
            {
                path: "members",
                select: "name email role"
            }
        ]);

        res.status(200).json({
            success: true,
            project
        });
    }
);

// Update project
export const updateProject = asyncHandler(
    async (req, res) => {
        const data = updateProjectSchema.parse(req.body);

        const project = await Project.findOneAndUpdate(
            {
                _id: req.project._id,
                status: { $ne: "archived" }
            },
            { $set: data },
            {
                new: true,
                runValidators: true
            }
        );

        if (!project) {
            throw new AppError(
                "Archived projects cannot be updated",
                400
            );
        }

        res.status(200).json({
            success: true,
            message: "Project updated successfully",
            project
        });
    }
);

// Add project member
export const addMember = asyncHandler(
    async (req, res) => {
        const { userId } = addMemberSchema.parse(req.body);

        const user = await User.findOne({
            _id: userId,
            isActive: true
        });

        if (!user) {
            throw new AppError(
                "Active user not found",
                404
            );
        }

        const project = await Project.findOneAndUpdate(
            {
                _id: req.project._id,
                status: { $ne: "archived" },
                members: { $ne: user._id }
            },
            {
                $addToSet: {
                    members: user._id
                }
            },
            { new: true }
        );

        if (!project) {
            throw new AppError(
                "Project archived or user already a member",
                409
            );
        }

        // Notification failure must not hide membership success
        try {
            await Notification.create({
                recipient: user._id,
                sender: req.user._id,
                project: project._id,
                type: "project_added",
                title: "Added to project",
                message: `You have been added to ${project.name}`
            });
        } catch (error) {
            console.error(
                "Project notification failed:",
                error.name
            );
        }

        res.status(200).json({
            success: true,
            message: "Member added successfully",
            project
        });
    }
);

// Remove project member
export const removeMember = asyncHandler(
    async (req, res) => {
        const userId = objectIdSchema.parse(
            req.params.userId
        );

        if (req.project.owner.toString() === userId) {
            throw new AppError(
                "Project owner cannot be removed",
                400
            );
        }

        const project = await Project.findOneAndUpdate(
            {
                _id: req.project._id,
                status: { $ne: "archived" },
                members: userId
            },
            {
                $pull: {
                    members: userId
                }
            },
            { new: true }
        );

        if (!project) {
            throw new AppError(
                "Member not found or project archived",
                409
            );
        }

        res.status(200).json({
            success: true,
            message: "Member removed successfully",
            project
        });
    }
);

// Archive project
export const archiveProject = asyncHandler(
    async (req, res) => {
        const project = await Project.findByIdAndUpdate(
            req.project._id,
            {
                $set: {
                    status: "archived"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        res.status(200).json({
            success: true,
            message: "Project archived successfully",
            project
        });
    }
);