import express from "express";

import {
    getActivities
} from "../controllers/activityController.js";

import {
    protect
} from "../middleware/authMiddleware.js";

import {
    bugAccess
} from "../middleware/bugMiddleware.js";

const router = express.Router({
    mergeParams: true
});

router.get(
    "/",
    protect,
    bugAccess,
    getActivities
);

export default router;