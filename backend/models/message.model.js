import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // Used by private messages. Group messages use conversation.
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: false
    },

    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation"
    },

    message: {
        type: String,
        default: ""
    },

    image: {
        type: String,
        default: ""
    },

    // Existing private-message receipts
    delivered: {
        type: Boolean,
        default: false
    },

    read: {
        type: Boolean,
        default: false
    },

    // Group-message receipts
    deliveredTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    readBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    deletedFor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    deletedForEveryone: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

const Message = mongoose.model("Message", messageSchema);

export default Message;