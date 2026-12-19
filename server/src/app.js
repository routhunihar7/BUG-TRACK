import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import bugRoutes from "./routes/bugRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

import csrfProtection from
    "./middleware/csrfMiddleware.js";

import {
    notFound,
    errorHandler
} from "./middleware/errorMiddleware.js";

const app = express();


// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_URL ||
        "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));

app.use(cookieParser());

app.use(csrfProtection);


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
    res.send("Welcome to BugTrack API");
});

app.get("/api/v1/health", (req, res) => {

    const connected =
        mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        success: connected,
        message: "BugTrack API health check",
        database: connected
            ? "Connected"
            : "Disconnected"
    });

});


// ==========================================
// API ROUTES
// ==========================================

app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/projects", projectRoutes);

app.use(
    "/api/v1/bugs/:id/comments",
    commentRoutes
);

app.use(
    "/api/v1/bugs/:id/activities",
    activityRoutes
);

app.use("/api/v1/bugs", bugRoutes);

app.use(
    "/api/v1/notifications",
    notificationRoutes
);

app.use("/api/v1/users", userRoutes);

app.use("/api/v1/dashboard", dashboardRoutes);


// ==========================================
// ERROR HANDLING
// ==========================================

app.use(notFound);

app.use(errorHandler);

export default app;