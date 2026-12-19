import Bug from "../models/Bug.js";
import Project from "../models/Project.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    objectIdSchema
} from "../validators/projectValidator.js";

export const canAccessProject = (project, user) => {
    const userId = user._id.toString();

    return (
        user.role === "admin" ||
        project.owner.toString() === userId ||
        project.members.some(
            member => member.toString() === userId
        )
    );
};

export const bugAccess = asyncHandler(
    async (req, res, next) => {
        const id = objectIdSchema.parse(req.params.id);

        const bug = await Bug.findById(id);

        if (!bug) {
            throw new AppError("Bug not found", 404);
        }

        const project = await Project.findById(
            bug.project
        );

        if (!project) {
            throw new AppError("Project not found", 404);
        }

        if (!canAccessProject(project, req.user)) {
            throw new AppError("Access denied", 403);
        }

        req.bug = bug;
        req.project = project;

        next();
    }
);

export const requireActiveProject = (
    req, res, next
) => {
    if (req.project.status !== "active") {
        return next(
            new AppError(
                "Only active projects can be modified",
                400
            )
        );
    }

    next();
};