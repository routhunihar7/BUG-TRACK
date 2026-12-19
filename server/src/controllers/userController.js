import User from "../models/User.js";
import Bug from "../models/Bug.js";

import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
    objectIdSchema
} from "../validators/projectValidator.js";

import {
    updateProfileSchema,
    updateRoleSchema,
    updateUserStatusSchema
} from "../validators/userValidator.js";


// ==========================================
// 1. GET ALL USERS
// ==========================================

export const getUsers = asyncHandler(
    async (req, res) => {

        const users = await User.find()
            .select("-password")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });

    }
);


// ==========================================
// 2. GET CURRENT USER PROFILE
// ==========================================

export const getProfile = asyncHandler(
    async (req, res) => {

        const user = await User.findById(
            req.user._id
        ).select("-password");

        if (!user) {
            throw new AppError(
                "User not found",
                404
            );
        }

        res.status(200).json({
            success: true,
            user
        });

    }
);


// ==========================================
// 3. UPDATE PROFILE
// ==========================================

export const updateProfile = asyncHandler(
    async (req, res) => {

        const data = updateProfileSchema.parse(
            req.body
        );

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: data },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            throw new AppError(
                "User not found",
                404
            );
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user
        });

    }
);


// ==========================================
// 4. UPDATE USER ROLE
// ==========================================

export const updateUserRole = asyncHandler(
    async (req, res) => {

        const id = objectIdSchema.parse(
            req.params.id
        );

        const { role } = updateRoleSchema.parse(
            req.body
        );

        if (
            id.toLowerCase() ===
            req.user._id.toString()
        ) {
            throw new AppError(
                "You cannot change your own role",
                400
            );
        }

        const user = await User.findById(id);

        if (!user) {
            throw new AppError(
                "User not found",
                404
            );
        }

        // Protect existing administrator accounts

        if (user.role === "admin") {
            throw new AppError(
                "Administrator roles cannot be changed here",
                403
            );
        }

        // Prevent invalid developer assignments

        if (
            user.role === "developer" &&
            role !== "developer"
        ) {
            const assignedBugs = await Bug.exists({
                assignedTo: user._id,
                status: {
                    $in: [
                        "open",
                        "in-progress",
                        "reopened"
                    ]
                }
            });

            if (assignedBugs) {
                throw new AppError(
                    "Reassign active bugs before changing this role",
                    409
                );
            }
        }

        user.role = role;

        await user.save();

        res.status(200).json({
            success: true,
            message: "User role updated successfully",
            user
        });

    }
);


// ==========================================
// 5. ACTIVATE OR DEACTIVATE USER
// ==========================================

export const updateUserStatus = asyncHandler(
    async (req, res) => {

        const id = objectIdSchema.parse(
            req.params.id
        );

        const { isActive } =
            updateUserStatusSchema.parse(req.body);

        if (
            id.toLowerCase() ===
            req.user._id.toString()
        ) {
            throw new AppError(
                "You cannot deactivate your own account",
                400
            );
        }

        const user = await User.findById(id);

        if (!user) {
            throw new AppError(
                "User not found",
                404
            );
        }

        if (user.role === "admin") {
            throw new AppError(
                "Administrator accounts cannot be modified here",
                403
            );
        }

        if (!isActive) {

            const assignedBugs = await Bug.exists({
                assignedTo: user._id,
                status: {
                    $in: [
                        "open",
                        "in-progress",
                        "reopened"
                    ]
                }
            });

            if (assignedBugs) {
                throw new AppError(
                    "Reassign active bugs before deactivating this user",
                    409
                );
            }

        }

        user.isActive = isActive;

        await user.save();

        res.status(200).json({
            success: true,
            message: isActive
                ? "User activated successfully"
                : "User deactivated successfully",
            user
        });

    }
);