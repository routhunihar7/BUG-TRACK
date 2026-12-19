import express from "express";

import {
    addComment,
    getComments,
    updateComment,
    deleteComment
} from "../controllers/commentController.js";

import {
    protect
} from "../middleware/authMiddleware.js";

import {
    bugAccess,
    requireActiveProject
} from "../middleware/bugMiddleware.js";

const router = express.Router({
    mergeParams: true
});

router.use(protect);
router.use(bugAccess);

router.route("/")
    .get(getComments)
    .post(
        requireActiveProject,
        addComment
    );

router.route("/:commentId")
    .patch(
        requireActiveProject,
        updateComment
    )
    .delete(
        requireActiveProject,
        deleteComment
    );

export default router;