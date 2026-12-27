import uploadOnCloudinary from "../config/cloudinary.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketId, io } from "../socket/socket.js";

// SEND PRIVATE MESSAGE
export const sendMessage = async (req, res) => {
    try {
        const sender = req.userId;
        const { receiver } = req.params;
        const { message } = req.body;

        let image;

        if (req.file) {
            image = await uploadOnCloudinary(req.file.path);
        }

        let conversation = await Conversation.findOne({
            type: { $ne: "group" },
            partcipants: {
                $all: [sender, receiver],
                $size: 2
            }
        });

        const newMessage = await Message.create({
            sender,
            receiver,
            message,
            image,
            delivered: false,
            read: false
        });

        if (!conversation) {
            conversation = await Conversation.create({
                partcipants: [sender, receiver],
                messages: [newMessage._id],
                unreadCounts: {
                    [String(sender)]: 0,
                    [String(receiver)]: 1
                }
            });
        } else {
            conversation.messages.push(newMessage._id);

            const currentCount =
                conversation.unreadCounts.get(String(receiver)) || 0;

            conversation.unreadCounts.set(
                String(receiver),
                currentCount + 1
            );

            await conversation.save();
        }

        const receiverSocketId = getReceiverSocketId(receiver);

        if (receiverSocketId) {
            io.to(receiverSocketId).emit("newMessage", newMessage);
        }

        return res.status(201).json(newMessage);

    } catch (error) {
        return res.status(500).json({
            message: `send Message error ${error}`
        });
    }
};


// GET PRIVATE MESSAGES
export const getMessages = async (req, res) => {
    try {
        const sender = req.userId;
        const { receiver } = req.params;

        const conversation = await Conversation.findOne({
            type: { $ne: "group" },
            partcipants: {
                $all: [sender, receiver],
                $size: 2
            }
        }).populate("messages");

        if (conversation) {
            await Message.updateMany(
                {
                    sender: receiver,
                    receiver: sender,
                    read: false
                },
                {
                    $set: {
                        read: true,
                        delivered: true
                    }
                }
            );

            conversation.unreadCounts.set(String(sender), 0);
            await conversation.save();

            const updatedMessages = await Message.find({
                _id: {
                    $in: conversation.messages.map(msg => msg._id)
                },
                deletedFor: { $ne: sender }
            });

            const senderSocketId = getReceiverSocketId(receiver);

            if (senderSocketId) {
                io.to(senderSocketId).emit("messagesRead", {
                    readerId: sender
                });
            }

            return res.status(200).json(updatedMessages);
        }

        return res.status(200).json([]);

    } catch (error) {
        return res.status(500).json({
            message: `get Message error ${error}`
        });
    }
};


// MARK PRIVATE MESSAGES DELIVERED
export const markMessagesDelivered = async (req, res) => {
    try {
        const receiver = req.userId;
        const { sender } = req.params;

        const result = await Message.updateMany(
            {
                sender,
                receiver,
                conversation: { $exists: false },
                delivered: false
            },
            {
                $set: { delivered: true }
            }
        );

        const senderSocketId = getReceiverSocketId(sender);

        if (senderSocketId) {
            io.to(senderSocketId).emit("messagesDelivered", {
                receiverId: receiver
            });
        }

        return res.status(200).json({
            message: "Messages marked as delivered",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        return res.status(500).json({
            message: `delivery receipt error ${error}`
        });
    }
};


// MARK PRIVATE MESSAGES READ
export const markMessagesRead = async (req, res) => {
    try {
        const receiver = req.userId;
        const { sender } = req.params;

        const result = await Message.updateMany(
            {
                sender,
                receiver,
                conversation: { $exists: false },
                read: false
            },
            {
                $set: {
                    delivered: true,
                    read: true
                }
            }
        );

        const conversation = await Conversation.findOne({
            type: { $ne: "group" },
            partcipants: {
                $all: [sender, receiver],
                $size: 2
            }
        });

        if (conversation) {
            conversation.unreadCounts.set(String(receiver), 0);
            await conversation.save();
        }

        const senderSocketId = getReceiverSocketId(sender);

        if (senderSocketId) {
            io.to(senderSocketId).emit("messagesRead", {
                readerId: receiver
            });
        }

        return res.status(200).json({
            message: "Messages marked as read",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        return res.status(500).json({
            message: `read receipt error ${error}`
        });
    }
};


// DELETE PRIVATE MESSAGE FOR ME
export const deleteMessageForMe = async (req, res) => {
    try {
        const userId = req.userId;
        const { messageId } = req.params;

        const message = await Message.findOne({
            _id: messageId,
            conversation: { $exists: false }
        });

        if (!message) {
            return res.status(404).json({
                message: "Private message not found"
            });
        }

        const isParticipant =
            String(message.sender) === String(userId) ||
            String(message.receiver) === String(userId);

        if (!isParticipant) {
            return res.status(403).json({
                message: "You cannot delete this message"
            });
        }

        if (message.deletedForEveryone) {
            return res.status(400).json({
                message: "Message has already been deleted for everyone"
            });
        }

        await Message.updateOne(
            { _id: messageId },
            { $addToSet: { deletedFor: userId } }
        );

        const userSocketId = getReceiverSocketId(userId);

        if (userSocketId) {
            io.to(userSocketId).emit("messageDeletedForMe", {
                messageId: String(messageId)
            });
        }

        return res.status(200).json({
            message: "Message deleted for you"
        });

    } catch (error) {
        return res.status(500).json({
            message: `delete for me error ${error}`
        });
    }
};


// DELETE PRIVATE MESSAGE FOR EVERYONE
export const deleteMessageForEveryone = async (req, res) => {
    try {
        const userId = req.userId;
        const { messageId } = req.params;

        const message = await Message.findOne({
            _id: messageId,
            conversation: { $exists: false }
        });

        if (!message) {
            return res.status(404).json({
                message: "Private message not found"
            });
        }

        if (String(message.sender) !== String(userId)) {
            return res.status(403).json({
                message: "Only the sender can delete this message for everyone"
            });
        }

        if (message.deletedForEveryone) {
            return res.status(400).json({
                message: "Message is already deleted"
            });
        }

        message.message = "";
        message.image = "";
        message.deletedForEveryone = true;

        await message.save();

        const payload = {
            messageId: String(messageId)
        };

        const senderSocketId = getReceiverSocketId(message.sender);
        const receiverSocketId = getReceiverSocketId(message.receiver);

        if (senderSocketId) {
            io.to(senderSocketId).emit(
                "messageDeletedForEveryone",
                payload
            );
        }

        if (receiverSocketId) {
            io.to(receiverSocketId).emit(
                "messageDeletedForEveryone",
                payload
            );
        }

        return res.status(200).json({
            message: "Message deleted for everyone"
        });

    } catch (error) {
        return res.status(500).json({
            message: `delete for everyone error ${error}`
        });
    }
};