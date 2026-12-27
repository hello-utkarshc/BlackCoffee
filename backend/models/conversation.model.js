import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["private", "group"],
        default: "private"
    },

    // Keeping the original spelling preserves existing MongoDB data.
    partcipants: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    ],

    messages: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message"
        }
    ],

    unreadCounts: {
        type: Map,
        of: Number,
        default: {}
    },

    // Group-specific fields
    groupName: {
        type: String,
        trim: true,
        default: ""
    },

    groupImage: {
        type: String,
        default: ""
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },

    admins: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    ]

}, { timestamps: true });

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;