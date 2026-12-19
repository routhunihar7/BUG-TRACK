import Comment from "../models/Comment.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    commentSchema
} from "../validators/commentValidator.js";

import {
    objectIdSchema
} from "../validators/projectValidator.js";

import {
    logActivity
} from "../services/activityService.js";

import {
    notifyUsers
} from "../services/notificationService.js";

// Add comment
export const addComment = asyncHandler(
    async (req, res) => {
        const { content } =
            commentSchema.parse(req.body);

        const comment = await Comment.create({
            bug: req.bug._id,
            author: req.user._id,
            content
        });

        await logActivity({
            bug: req.bug._id,
            project: req.project._id,
            user: req.user._id,
            action: "comment_added",
            description: `${req.user.name} added a comment`
        });

        await notifyUsers(
            [
                req.bug.reportedBy,
                req.bug.assignedTo
            ],
            {
                sender: req.user._id,
                bug: req.bug._id,
                project: req.project._id,
                type: "comment_added",
                title: "New bug comment",
                message: `${req.user.name} commented on ${req.bug.title}`
            }
        );

        await comment.populate(
            "author",
            "name email role avatar"
        );

        res.status(201).json({
            success: true,
            message: "Comment added successfully",
            comment
        });
    }
);

// Get comments
export const getComments = asyncHandler(
    async (req, res) => {
        const comments = await Comment.find({
            bug: req.bug._id
        })
        .populate(
            "author",
            "name email role avatar"
        )
        .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            count: comments.length,
            comments
        });
    }
);

// Update comment
export const updateComment = asyncHandler(
    async (req, res) => {
        const commentId = objectIdSchema.parse(
            req.params.commentId
        );

        const { content } =
            commentSchema.parse(req.body);

        const comment = await Comment.findOne({
            _id: commentId,
            bug: req.bug._id
        });

        if (!comment) {
            throw new AppError(
                "Comment not found",
                404
            );
        }

        if (
            comment.author.toString() !==
            req.user._id.toString()
        ) {
            throw new AppError(
                "You can only edit your own comments",
                403
            );
        }

        comment.content = content;
        comment.isEdited = true;

        await comment.save();

        await logActivity({
            bug: req.bug._id,
            project: req.project._id,
            user: req.user._id,
            action: "comment_updated",
            description: `${req.user.name} edited a comment`
        });

        await comment.populate(
            "author",
            "name email role avatar"
        );

        res.status(200).json({
            success: true,
            message: "Comment updated successfully",
            comment
        });
    }
);

// Delete comment
export const deleteComment = asyncHandler(
    async (req, res) => {
        const commentId = objectIdSchema.parse(
            req.params.commentId
        );

        const comment = await Comment.findOne({
            _id: commentId,
            bug: req.bug._id
        });

        if (!comment) {
            throw new AppError(
                "Comment not found",
                404
            );
        }

        const isAuthor =
            comment.author.toString() ===
            req.user._id.toString();

        if (!isAuthor && req.user.role !== "admin") {
            throw new AppError(
                "Access denied",
                403
            );
        }

        await comment.deleteOne();

        await logActivity({
            bug: req.bug._id,
            project: req.project._id,
            user: req.user._id,
            action: "comment_deleted",
            description: `${req.user.name} deleted a comment`
        });

        res.status(200).json({
            success: true,
            message: "Comment deleted successfully"
        });
    }
);