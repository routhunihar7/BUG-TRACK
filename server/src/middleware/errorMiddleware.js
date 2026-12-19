import { ZodError } from "zod";

export const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
};

export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    if (err instanceof ZodError) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: err.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    if (err.name === "ValidationError") {
        statusCode = 400;
        message = "Database validation failed";
    }

    if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource ID";
    }

    if (err.code === 11000) {
        statusCode = 409;
        message = "Duplicate record already exists";
    }

    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON body";
    }

    if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body too large";
    }

    if (statusCode >= 500) {
        console.error(err.name);
        message = "Internal server error";
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};