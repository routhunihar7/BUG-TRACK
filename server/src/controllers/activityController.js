import Activity from "../models/Activity.js";

import asyncHandler from "../utils/asyncHandler.js";

export const getActivities = asyncHandler(
    async (req, res) => {
        const activities = await Activity.find({
            bug: req.bug._id
        })
        .populate(
            "user",
            "name email role avatar"
        )
        .sort({ createdAt: -1 })
        .limit(100);

        res.status(200).json({
            success: true,
            count: activities.length,
            activities
        });
    }
);