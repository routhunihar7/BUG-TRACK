import express from "express";

import {
    getUsers,
    getProfile,
    updateProfile,
    updateUserRole,
    updateUserStatus
} from "../controllers/userController.js";

import {
    protect,
    authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get(
    "/",
    authorize("admin"),
    getUsers
);

router.route("/me")
    .get(getProfile)
    .patch(updateProfile);

router.patch(
    "/:id/role",
    authorize("admin"),
    updateUserRole
);

router.patch(
    "/:id/status",
    authorize("admin"),
    updateUserStatus
);

export default router;