import mongoose from "mongoose";

const bugSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Bug title is required"],
            trim: true,
            minlength: 5,
            maxlength: 150
        },

        description: {
            type: String,
            required: true,
            maxlength: 5000
        },

        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },

        reportedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        severity: {
            type: String,
            enum: ["critical", "high", "medium", "low"],
            default: "medium"
        },

        priority: {
            type: String,
            enum: ["P0", "P1", "P2", "P3"],
            default: "P2"
        },

        status: {
            type: String,
            enum: [
                "open",
                "in-progress",
                "resolved",
                "closed",
                "reopened"
            ],
            default: "open"
        },

        stepsToReproduce: {
            type: String,
            default: "",
            maxlength: 5000
        },

        expectedResult: {
            type: String,
            default: "",
            maxlength: 2000
        },

        actualResult: {
            type: String,
            default: "",
            maxlength: 2000
        },

        environment: {
            type: String,
            default: "",
            maxlength: 500
        },

        attachments: [
            {
                url: {
                    type: String,
                    required: true
                },
                publicId: {
                    type: String,
                    required: true
                },
                filename: {
                    type: String,
                    required: true
                }
            }
        ],

        dueDate: {
            type: Date,
            default: null
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

bugSchema.index({ project: 1, status: 1 });
bugSchema.index({ assignedTo: 1, status: 1 });
bugSchema.index({ title: "text", description: "text" });

const Bug = mongoose.model("Bug", bugSchema);

export default Bug;