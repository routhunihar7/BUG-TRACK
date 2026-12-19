import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";

import User from "../src/models/User.js";
import connectDB from "../src/config/db.js";

const testUser = async () => {
    let user;

    try {
        await connectDB();
        await User.init();

        user = await User.create({
            name: "Test Developer",
            email: `test-${Date.now()}@example.com`,
            password: "Test@12345",
            role: "developer"
        });

        console.log("User created successfully");

        assert.notEqual(user.password, "Test@12345");
        console.log("Password hashing: PASSED");

        assert.equal(
            await user.comparePassword("Test@12345"),
            true
        );
        console.log("Correct password test: PASSED");

        assert.equal(
            await user.comparePassword("WrongPassword"),
            false
        );
        console.log("Wrong password test: PASSED");

        const savedUser = await User.findById(user._id);

        assert.equal(savedUser.password, undefined);
        console.log("Password privacy test: PASSED");

        console.log("All User model tests passed");

    } catch (error) {
        console.error("Test failed:", error.name);
        process.exitCode = 1;

    } finally {
        try {
            if (user) {
                await User.deleteOne({ _id: user._id });
                console.log("Test user cleaned up");
            }
        } finally {
            await mongoose.disconnect();
        }
    }
};

testUser();