import Bug from "../models/Bug.js";
import Project from "../models/Project.js";
import User from "../models/User.js";

import asyncHandler from "../utils/asyncHandler.js";


// ==========================================
// PROJECT ACCESS FILTER
// ==========================================

const getDashboardFilters = async user => {

    const projectFilter = user.role === "admin"
        ? {}
        : {
            $or: [
                { owner: user._id },
                { members: user._id }
            ]
        };

    const projects = await Project.find(
        projectFilter
    ).select("_id");

    const bugFilter = {
        project: {
            $in: projects.map(
                project => project._id
            )
        }
    };

    return {
        projectFilter,
        bugFilter
    };

};


// ==========================================
// 1. DASHBOARD STATISTICS
// ==========================================

export const getDashboardStats = asyncHandler(
    async (req, res) => {

        const {
            projectFilter,
            bugFilter
        } = await getDashboardFilters(req.user);

        const [
            totalProjects,
            activeProjects,
            totalBugs,
            openBugs,
            inProgressBugs,
            resolvedBugs,
            closedBugs,
            reopenedBugs,
            criticalBugs,
            myAssignedBugs,
            overdueBugs
        ] = await Promise.all([

            Project.countDocuments(projectFilter),

            Project.countDocuments({
                ...projectFilter,
                status: "active"
            }),

            Bug.countDocuments(bugFilter),

            Bug.countDocuments({
                ...bugFilter,
                status: "open"
            }),

            Bug.countDocuments({
                ...bugFilter,
                status: "in-progress"
            }),

            Bug.countDocuments({
                ...bugFilter,
                status: "resolved"
            }),

            Bug.countDocuments({
                ...bugFilter,
                status: "closed"
            }),

            Bug.countDocuments({
                ...bugFilter,
                status: "reopened"
            }),

            Bug.countDocuments({
                ...bugFilter,
                severity: "critical",
                status: {
                    $nin: ["resolved", "closed"]
                }
            }),

            Bug.countDocuments({
                ...bugFilter,
                assignedTo: req.user._id
            }),

            Bug.countDocuments({
                ...bugFilter,
                dueDate: {
                    $ne: null,
                    $lt: new Date()
                },
                status: {
                    $nin: ["resolved", "closed"]
                }
            })

        ]);

        const resolutionRate = totalBugs === 0
            ? 0
            : Number(
                (
                    (resolvedBugs + closedBugs) /
                    totalBugs * 100
                ).toFixed(2)
            );

        const stats = {
            totalProjects,
            activeProjects,
            totalBugs,
            openBugs,
            inProgressBugs,
            resolvedBugs,
            closedBugs,
            reopenedBugs,
            criticalBugs,
            myAssignedBugs,
            overdueBugs,
            resolutionRate
        };

        if (req.user.role === "admin") {

            stats.totalUsers =
                await User.countDocuments();

            stats.totalDevelopers =
                await User.countDocuments({
                    role: "developer",
                    isActive: true
                });

            stats.totalTesters =
                await User.countDocuments({
                    role: "tester",
                    isActive: true
                });

        }

        res.status(200).json({
            success: true,
            stats
        });

    }
);


// ==========================================
// 2. DASHBOARD ANALYTICS
// ==========================================

export const getDashboardAnalytics = asyncHandler(
    async (req, res) => {

        const { bugFilter } =
            await getDashboardFilters(req.user);

        const startDate = new Date();

        startDate.setUTCHours(0, 0, 0, 0);

        startDate.setUTCDate(
            startDate.getUTCDate() - 6
        );

        const [
            statusDistribution,
            severityDistribution,
            priorityDistribution,
            developerWorkload,
            bugTrend,
            recentBugs
        ] = await Promise.all([

            // Status distribution

            Bug.aggregate([
                { $match: bugFilter },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),

            // Severity distribution

            Bug.aggregate([
                { $match: bugFilter },
                {
                    $group: {
                        _id: "$severity",
                        count: { $sum: 1 }
                    }
                }
            ]),

            // Priority distribution

            Bug.aggregate([
                { $match: bugFilter },
                {
                    $group: {
                        _id: "$priority",
                        count: { $sum: 1 }
                    }
                }
            ]),

            // Developer workload

            Bug.aggregate([
                {
                    $match: {
                        ...bugFilter,
                        assignedTo: { $ne: null },
                        status: {
                            $in: [
                                "open",
                                "in-progress",
                                "reopened"
                            ]
                        }
                    }
                },
                {
                    $group: {
                        _id: "$assignedTo",
                        assignedBugs: { $sum: 1 }
                    }
                },
                {
                    $lookup: {
                        from: User.collection.name,
                        localField: "_id",
                        foreignField: "_id",
                        as: "developer"
                    }
                },
                {
                    $unwind: "$developer"
                },
                {
                    $project: {
                        _id: 0,
                        developerId: "$_id",
                        name: "$developer.name",
                        assignedBugs: 1
                    }
                },
                {
                    $sort: {
                        assignedBugs: -1
                    }
                }
            ]),

            // Last seven days bug trend

            Bug.aggregate([
                {
                    $match: {
                        ...bugFilter,
                        createdAt: {
                            $gte: startDate
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: "UTC"
                            }
                        },
                        count: { $sum: 1 }
                    }
                },
                {
                    $sort: { _id: 1 }
                }
            ]),

            // Recently reported bugs

            Bug.find(bugFilter)
                .populate(
                    "project",
                    "name key"
                )
                .populate(
                    "assignedTo",
                    "name"
                )
                .populate(
                    "reportedBy",
                    "name"
                )
                .sort({ createdAt: -1 })
                .limit(5)

        ]);

        // Include categories with zero bugs

        const formatDistribution = (
            categories,
            records
        ) => categories.map(name => ({
            name,
            count: records.find(
                item => item._id === name
            )?.count ?? 0
        }));

        // Fill missing dates with zero

        const sevenDayTrend = Array.from(
            { length: 7 },
            (_, index) => {

                const date = new Date(startDate);

                date.setUTCDate(
                    date.getUTCDate() + index
                );

                const day = date
                    .toISOString()
                    .slice(0, 10);

                return {
                    date: day,
                    count: bugTrend.find(
                        item => item._id === day
                    )?.count ?? 0
                };

            }
        );

        res.status(200).json({
            success: true,

            analytics: {

                statusDistribution:
                    formatDistribution(
                        [
                            "open",
                            "in-progress",
                            "resolved",
                            "closed",
                            "reopened"
                        ],
                        statusDistribution
                    ),

                severityDistribution:
                    formatDistribution(
                        [
                            "critical",
                            "high",
                            "medium",
                            "low"
                        ],
                        severityDistribution
                    ),

                priorityDistribution:
                    formatDistribution(
                        ["P0", "P1", "P2", "P3"],
                        priorityDistribution
                    ),

                developerWorkload,

                bugTrend: sevenDayTrend,

                recentBugs

            }
        });

    }
);