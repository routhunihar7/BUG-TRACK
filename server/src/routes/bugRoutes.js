import express from "express";

import {
    createBug,
    getBugs,
    getMyBugs,
    getBug,
    updateBug,
    deleteBug,
    assignBug,
    updateBugStatus
} from "../controllers/bugController.js";

import {
    protect,
    authorize
} from "../middleware/authMiddleware.js";

import {
    bugAccess,
    requireActiveProject
} from "../middleware/bugMiddleware.js";

const router = express.Router();

router.use(protect);

router.route("/")
    .get(getBugs)
    .post(createBug);

router.get(
    "/assigned/me",
    getMyBugs
);

router.route("/:id")
    .get(
        bugAccess,
        getBug
    )
    .patch(
        bugAccess,
        requireActiveProject,
        updateBug
    )
    .delete(
        authorize("admin"),
        bugAccess,
        requireActiveProject,
        deleteBug
    );

router.patch(
    "/:id/assign",
    authorize("admin"),
    bugAccess,
    requireActiveProject,
    assignBug
);

router.patch(
    "/:id/status",
    bugAccess,
    requireActiveProject,
    updateBugStatus
);

export default router;