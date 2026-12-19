import AppError from "../utils/AppError.js";

const csrfProtection = (req, res, next) => {
    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const allowedOrigin =
        process.env.CLIENT_URL || "http://localhost:5173";

    const origin = req.get("Origin");

    if (origin !== allowedOrigin) {
        return next(
            new AppError("Invalid request origin", 403)
        );
    }

    next();
};

export default csrfProtection;