import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
    {
        bug: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bug",
            required: true
        },

        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            required: [true, "Comment is required"],
            trim: true,
            minlength: 1,
            maxlength: 2000
        },

        isEdited: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

commentSchema.index({ bug: 1, createdAt: 1 });

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;