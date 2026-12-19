import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in .env");
        }

        if (process.env.JWT_SECRET.length < 32) {
            throw new Error(
                "JWT_SECRET must contain at least 32 characters"
            );
        }

        console.log("JWT configuration verified");

        await connectDB();

        app.listen(PORT, () => {
            console.log(
                `BugTrack server running on port ${PORT}`
            );
        });

    } catch (error) {
        const safeMessage =
            error.message.startsWith("JWT_SECRET")
                ? error.message
                : error.name;

        console.error("Server startup failed:", safeMessage);

        process.exit(1);
    }
};

startServer();