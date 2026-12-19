import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        bug: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bug",
            default: null
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            default: null
        },

        type: {
            type: String,
            required: true,
            enum: [
                "project_added",
                "bug_assigned",
                "status_changed",
                "comment_added",
                "critical_bug"
            ]
        },

        title: {
            type: String,
            required: true,
            maxlength: 150
        },

        message: {
            type: String,
            required: true,
            maxlength: 1000
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

notificationSchema.index({
    recipient: 1,
    isRead: 1,
    createdAt: -1
});

const Notification = mongoose.model(
    "Notification",
    notificationSchema
);

export default Notification;