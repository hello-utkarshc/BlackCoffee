
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    message: {
        type: String,
        default: ""
    },

    image: {
        type: String,
        default: ""
    },

    delivered: {
        type: Boolean,
        default: false
    },

    read: {
        type: Boolean,
        default: false
    },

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
