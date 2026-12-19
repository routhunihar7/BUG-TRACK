import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";

import generateToken, {
    cookieOptions
} from "../utils/generateToken.js";

import {
    registerSchema,
    loginSchema
} from "../validators/authValidator.js";

export const register = asyncHandler(
    async (req, res) => {
        const { name, email, password } =
            registerSchema.parse(req.body);

        const existingUser = await User.findOne({
            email
        });

        if (existingUser) {
            throw new AppError(
                "Email already registered",
                409
            );
        }

        const user = await User.create({
            name,
            email,
            password,
            role: "tester"
        });

        generateToken(res, user._id);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            user: user.toJSON()
        });
    }
);

export const login = asyncHandler(
    async (req, res) => {
        const { email, password } =
            loginSchema.parse(req.body);

        const user = await User.findOne({
            email
        }).select("+password");

        if (
            !user ||
            !user.isActive ||
            !(await user.comparePassword(password))
        ) {
            throw new AppError(
                "Invalid email or password",
                401
            );
        }

        generateToken(res, user._id);

        res.status(200).json({
            success: true,
            message: "Login successful",
            user: user.toJSON()
        });
    }
);

export const getMe = asyncHandler(
    async (req, res) => {
        res.status(200).json({
            success: true,
            user: req.user
        });
    }
);

export const logout = asyncHandler(
    async (req, res) => {
        res.clearCookie("token", cookieOptions());

        res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    }
);