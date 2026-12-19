import "dotenv/config";
import mongoose from "mongoose";
import assert from "node:assert/strict";

import connectDB from "../src/config/db.js";
import User from "../src/models/User.js";
import Project from "../src/models/Project.js";
import Bug from "../src/models/Bug.js";
import Comment from "../src/models/Comment.js";
import Activity from "../src/models/Activity.js";
import Notification from "../src/models/Notification.js";

const testModels = async () => {
    let user, project, bug;
    let comment, activity, notification;

    try {
        await connectDB();

        await Promise.all([
            User.init(),
            Project.init(),
            Bug.init(),
            Comment.init(),
            Activity.init(),
            Notification.init()
        ]);

        const id = Date.now().toString(36);

        user = await User.create({
            name: "Test Developer",
            email: `remaining-${id}@example.com`,
            password: "Test@12345",
            role: "developer"
        });

        project = await Project.create({
            name: "Test Project",
            description: "Testing remaining models",
            key: `RM${id}`,
            owner: user._id,
            members: [user._id]
        });

        bug = await Bug.create({
            title: "Testing database models",
            description: "Test bug for remaining models",
            project: project._id,
            reportedBy: user._id,
            assignedTo: user._id
        });

        console.log("Test data created successfully");

        // Test Comment model
        comment = await Comment.create({
            bug: bug._id,
            author: user._id,
            content: "Working on this issue"
        });

        assert.equal(comment.isEdited, false);

        const savedComment = await Comment
            .findById(comment._id)
            .populate("author", "name");

        assert.equal(savedComment.author.name, user.name);

        console.log("Comment creation: PASSED");
        console.log("Comment relationship: PASSED");

        await assert.rejects(
            Comment.create({
                bug: bug._id,
                author: user._id,
                content: "   "
            }),
            { name: "ValidationError" }
        );

        console.log("Empty comment validation: PASSED");

        // Test Activity model
        activity = await Activity.create({
            bug: bug._id,
            project: project._id,
            performedBy: user._id,
            action: "status_changed",
            description: "Bug status updated",
            oldValue: "open",
            newValue: "in-progress"
        });

        const savedActivity = await Activity
            .findById(activity._id);

        assert.equal(savedActivity.oldValue, "open");
        assert.equal(savedActivity.newValue, "in-progress");

        console.log("Activity creation: PASSED");
        console.log("Activity history: PASSED");

        // Test Notification model
        notification = await Notification.create({
            recipient: user._id,
            sender: user._id,
            bug: bug._id,
            project: project._id,
            type: "bug_assigned",
            title: "New bug assigned",
            message: "A bug has been assigned to you"
        });

        assert.equal(notification.isRead, false);

        console.log("Notification creation: PASSED");

        notification.isRead = true;
        notification.readAt = new Date();

        await notification.save();

        const savedNotification = await Notification
            .findById(notification._id);

        assert.equal(savedNotification.isRead, true);
        assert.ok(savedNotification.readAt);

        console.log("Mark notification as read: PASSED");

        console.log("All remaining model tests passed");

    } catch (error) {
        console.error("Test failed:", error.name);
        process.exitCode = 1;

    } finally {
        try {
            if (notification)
                await Notification.deleteOne({
                    _id: notification._id
                });

            if (activity)
                await Activity.deleteOne({
                    _id: activity._id
                });

            if (comment)
                await Comment.deleteOne({
                    _id: comment._id
                });

            if (bug)
                await Bug.deleteOne({ _id: bug._id });

            if (project)
                await Project.deleteOne({
                    _id: project._id
                });

            if (user)
                await User.deleteOne({ _id: user._id });

            console.log("Test data cleaned up");

        } finally {
            await mongoose.disconnect();
        }
    }
};

testModels();