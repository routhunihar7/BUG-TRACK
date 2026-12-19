import Project from "../models/Project.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    objectIdSchema
} from "../validators/projectValidator.js";

export const projectAccess = asyncHandler(
    async (req, res, next) => {
        const projectId = objectIdSchema.parse(
            req.params.id
        );

        const project = await Project.findById(
            projectId
        );

        if (!project) {
            throw new AppError(
                "Project not found",
                404
            );
        }

        const userId = req.user._id.toString();

        const isOwner =
            project.owner.toString() === userId;

        const isMember = project.members.some(
            member => member.toString() === userId
        );

        const isAdmin = req.user.role === "admin";

        if (!isAdmin && !isOwner && !isMember) {
            throw new AppError(
                "You do not have access to this project",
                403
            );
        }

        req.project = project;

        next();
    }
);