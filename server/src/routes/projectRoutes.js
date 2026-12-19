import express from "express";

import {
    createProject,
    getProjects,
    getProject,
    updateProject,
    addMember,
    removeMember,
    archiveProject
} from "../controllers/projectController.js";

import {
    protect,
    authorize
} from "../middleware/authMiddleware.js";

import {
    projectAccess
} from "../middleware/projectMiddleware.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getProjects)
    .post(
        authorize("admin"),
        createProject
    );

router.route("/:id")
    .get(
        projectAccess,
        getProject
    )
    .patch(
        authorize("admin"),
        projectAccess,
        updateProject
    );

router.post(
    "/:id/members",
    authorize("admin"),
    projectAccess,
    addMember
);

router.delete(
    "/:id/members/:userId",
    authorize("admin"),
    projectAccess,
    removeMember
);

router.patch(
    "/:id/archive",
    authorize("admin"),
    projectAccess,
    archiveProject
);

export default router;