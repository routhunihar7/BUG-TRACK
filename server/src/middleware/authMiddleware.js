import jwt from "jsonwebtoken";

import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";


// ==========================================
// 1. PROTECT ROUTES - AUTHENTICATION
// ==========================================

export const protect = asyncHandler(
    async (req, res, next) => {

        // Get JWT token from HTTP-only cookie

        const token = req.cookies?.token;

        if (!token) {
            throw new AppError(
                "Not authenticated. Please login",
                401
            );
        }

        // Verify JWT token

        let decoded;

        try {

            decoded = jwt.verify(
                token,
                process.env.JWT_SECRET,
                {
                    algorithms: ["HS256"]
                }
            );

        } catch (error) {

            if (error.name === "TokenExpiredError") {
                throw new AppError(
                    "Session expired. Please login again",
                    401
                );
            }

            throw new AppError(
                "Invalid authentication token",
                401
            );

        }

        // Validate token payload

        if (
            typeof decoded !== "object" ||
            typeof decoded.id !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(decoded.id)
        ) {
            throw new AppError(
                "Invalid authentication token",
                401
            );
        }

        // Get current user from MongoDB

        const user = await User.findById(
            decoded.id
        ).select("-password");

        // Check whether user exists

        if (!user) {
            throw new AppError(
                "User account no longer exists",
                401
            );
        }

        // Check whether account is active

        if (!user.isActive) {
            throw new AppError(
                "Your account has been deactivated",
                401
            );
        }

        // Attach authenticated user to request

        req.user = user;

        next();

    }
);


// ==========================================
// 2. ROLE-BASED AUTHORIZATION
// ==========================================

export const authorize = (...roles) => {

    return (req, res, next) => {

        // Check authentication

        if (!req.user) {
            return next(
                new AppError(
                    "Not authenticated",
                    401
                )
            );
        }

        // Check user role

        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(
                    "You do not have permission to perform this action",
                    403
                )
            );
        }

        next();

    };

};