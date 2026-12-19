import Notification from "../models/Notification.js";
import Project from "../models/Project.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    objectIdSchema
} from "../validators/projectValidator.js";

const notificationFilter = async user => {
    const filter = {
        recipient: user._id
    };

    if (user.role !== "admin") {
        const projects = await Project.find({
            $or: [
                { owner: user._id },
                { members: user._id }
            ]
        }).select("_id");

        filter.$or = [
            { project: null },
            {
                project: {
                    $in: projects.map(p => p._id)
                }
            }
        ];
    }

    return filter;
};

// Get notifications
export const getNotifications = asyncHandler(
    async (req, res) => {
        const filter = await notificationFilter(
            req.user
        );

        const notifications =
            await Notification.find(filter)
                .populate("sender", "name avatar")
                .populate("bug", "title status")
                .populate("project", "name key")
                .sort({ createdAt: -1 })
                .limit(100);

        res.status(200).json({
            success: true,
            count: notifications.length,
            notifications
        });
    }
);

// Get unread count
export const getUnreadCount = asyncHandler(
    async (req, res) => {
        const filter = await notificationFilter(
            req.user
        );

        const count =
            await Notification.countDocuments({
                ...filter,
                isRead: false
            });

        res.status(200).json({
            success: true,
            unreadCount: count
        });
    }
);

// Mark one notification as read
export const markAsRead = asyncHandler(
    async (req, res) => {
        const id = objectIdSchema.parse(
            req.params.id
        );

        const filter = await notificationFilter(
            req.user
        );

        const notification =
            await Notification.findOneAndUpdate(
                {
                    ...filter,
                    _id: id
                },
                {
                    $set: {
                        isRead: true
                    }
                },
                {
                    new: true
                }
            );

        if (!notification) {
            throw new AppError(
                "Notification not found",
                404
            );
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification
        });
    }
);

// Mark all notifications as read
export const markAllAsRead = asyncHandler(
    async (req, res) => {
        const filter = await notificationFilter(
            req.user
        );

        const result =
            await Notification.updateMany(
                {
                    ...filter,
                    isRead: false
                },
                {
                    $set: {
                        isRead: true
                    }
                }
            );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read",
            updatedCount: result.modifiedCount
        });
    }
);