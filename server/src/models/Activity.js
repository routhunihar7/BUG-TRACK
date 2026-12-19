import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
    {
        bug: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bug",
            required: true
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        action: {
            type: String,
            required: true,
            enum: [
                "bug_created",
                "bug_updated",
                "bug_assigned",
                "status_changed",
                "comment_added",
                "comment_updated",
                "comment_deleted",
                "attachment_added",
                "attachment_removed"
            ]
        },

        description: {
            type: String,
            required: true,
            maxlength: 1000
        },

        oldValue: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },

        newValue: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        }
    },
    {
        timestamps: true
    }
);

activitySchema.index({ bug: 1, createdAt: -1 });

const Activity = mongoose.model(
    "Activity",
    activitySchema
);

export default Activity;