import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import uploadOnCloudinary from "../config/cloudinary.js";
import { io, getReceiverSocketId } from "../socket/socket.js";

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

const isMember = (group, userId) =>
    group.partcipants.some(id => String(id) === String(userId));

const isAdmin = (group, userId) =>
    group.admins.some(id => String(id) === String(userId));

const isCreator = (group, userId) =>
    String(group.createdBy) === String(userId);

const populatedGroup = (id) =>
    Conversation.findById(id)
        .populate("partcipants", "name userName image")
        .populate("createdBy", "name userName image")
        .populate("admins", "name userName image");

const notifyMembers = (group, event, payload, exclude = []) => {
    group.partcipants.forEach(memberId => {
        const id = String(memberId);

        if (exclude.includes(id)) return;

        const socketId = getReceiverSocketId(id);

        if (socketId) {
            io.to(socketId).emit(event, payload);
        }
    });
};

const findGroup = async (groupId, userId) => {
    if (!validId(groupId)) return null;

    return Conversation.findOne({
        _id: groupId,
        type: "group",
        partcipants: userId
    });
};

const parseMembers = (members) => {
    if (typeof members === "string") {
        try {
            return JSON.parse(members);
        } catch {
            return null;
        }
    }

    return members;
};

// Removes a member after checking that at least one admin remains.
const removeMemberFromGroup = async (group, memberId) => {
    if (!isMember(group, memberId)) {
        return { error: "Member not found", status: 404 };
    }

    const memberIsAdmin = isAdmin(group, memberId);

    if (memberIsAdmin && group.admins.length <= 1) {
        return {
            error: "Transfer or assign admin rights before removing the last admin",
            status: 400
        };
    }

    group.partcipants.pull(memberId);
    group.admins.pull(memberId);
    group.unreadCounts.delete(String(memberId));

    await group.save();

    const result = await populatedGroup(group._id);

    notifyMembers(group, "groupUpdated", result);

    const socketId = getReceiverSocketId(String(memberId));

    if (socketId) {
        io.to(socketId).emit("groupRemoved", {
            groupId: String(group._id)
        });
    }

    return { result };
};

// CREATE GROUP
export const createGroup = async (req, res) => {
    try {
        const creatorId = req.userId;
        const name = req.body.groupName?.trim();

        if (!name || name.length > 50) {
            return res.status(400).json({
                message: "Group name must be between 1 and 50 characters"
            });
        }

        const members = parseMembers(req.body.members);

        if (!Array.isArray(members)) {
            return res.status(400).json({
                message: "Members must be an array"
            });
        }

        const memberIds = [
            ...new Set([String(creatorId), ...members.map(String)])
        ];

        if (memberIds.length < 2 || memberIds.length > 100) {
            return res.status(400).json({
                message: "A group must contain 2 to 100 members"
            });
        }

        if (!memberIds.every(validId)) {
            return res.status(400).json({
                message: "Invalid member ID"
            });
        }

        const users = await User.find({
            _id: { $in: memberIds }
        }).select("_id");

        if (users.length !== memberIds.length) {
            return res.status(400).json({
                message: "One or more users do not exist"
            });
        }

        let groupImage = "";

        if (req.file) {
            groupImage = await uploadOnCloudinary(req.file.path);

            if (!groupImage) {
                return res.status(500).json({
                    message: "Group image upload failed"
                });
            }
        }

        const unreadCounts = {};
        memberIds.forEach(id => {
            unreadCounts[id] = 0;
        });

        const group = await Conversation.create({
            type: "group",
            groupName: name,
            groupImage,
            createdBy: creatorId,
            admins: [creatorId],
            partcipants: memberIds,
            messages: [],
            unreadCounts
        });

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupCreated", result);

        return res.status(201).json(result);

    } catch (error) {
        console.error("Create group error:", error);
        return res.status(500).json({
            message: "Failed to create group"
        });
    }
};

// GET USER GROUPS
export const getUserGroups = async (req, res) => {
    try {
        const groups = await Conversation.find({
            type: "group",
            partcipants: req.userId
        })
            .populate("partcipants", "name userName image")
            .populate("createdBy", "name userName image")
            .populate("admins", "name userName image")
            .sort({ updatedAt: -1 });

        return res.status(200).json(groups);

    } catch (error) {
        console.error("Get groups error:", error);
        return res.status(500).json({
            message: "Failed to fetch groups"
        });
    }
};

// GET GROUP MESSAGES
export const getGroupMessages = async (req, res) => {
    try {
        const userId = req.userId;
        const group = await findGroup(req.params.groupId, userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        // Update receipts before fetching messages so the response
        // contains the latest readBy and deliveredTo values.
        await Message.updateMany(
            {
                _id: { $in: group.messages },
                conversation: group._id,
                sender: { $ne: userId },
                readBy: { $ne: userId }
            },
            {
                $addToSet: {
                    deliveredTo: userId,
                    readBy: userId
                }
            }
        );

        group.unreadCounts.set(String(userId), 0);
        await group.save();

        const messages = await Message.find({
            _id: { $in: group.messages },
            conversation: group._id,
            deletedFor: { $ne: userId }
        })
            .populate("sender", "name userName image")
            .sort({ createdAt: 1 });

        notifyMembers(group, "groupMessagesRead", {
            groupId: String(group._id),
            readerId: String(userId)
        }, [String(userId)]);

        return res.status(200).json(messages);

    } catch (error) {
        console.error("Get group messages error:", error);
        return res.status(500).json({
            message: "Failed to fetch messages"
        });
    }
};

// SEND GROUP MESSAGE
export const sendGroupMessage = async (req, res) => {
    try {
        const sender = req.userId;
        const group = await findGroup(req.params.groupId, sender);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        const messageText =
            typeof req.body.message === "string"
                ? req.body.message.trim()
                : "";

        if (!messageText && !req.file) {
            return res.status(400).json({
                message: "Message or image is required"
            });
        }

        if (messageText.length > 5000) {
            return res.status(400).json({
                message: "Message cannot exceed 5000 characters"
            });
        }

        let image = "";

        if (req.file) {
            image = await uploadOnCloudinary(req.file.path);

            if (!image) {
                return res.status(500).json({
                    message: "Image upload failed"
                });
            }
        }

        const onlineMembers = group.partcipants.filter(id =>
            String(id) !== String(sender) &&
            getReceiverSocketId(String(id))
        );

        const newMessage = await Message.create({
            sender,
            conversation: group._id,
            message: messageText,
            image,
            deliveredTo: onlineMembers,
            readBy: [sender]
        });

        group.messages.push(newMessage._id);

        for (const memberId of group.partcipants) {
            if (String(memberId) === String(sender)) continue;

            const key = String(memberId);

            group.unreadCounts.set(
                key,
                (group.unreadCounts.get(key) || 0) + 1
            );
        }

        await group.save();

        const result = await Message.findById(newMessage._id)
            .populate("sender", "name userName image");

        const payload = {
            ...result.toObject(),
            groupId: String(group._id)
        };

        notifyMembers(
            group,
            "newGroupMessage",
            payload,
            [String(sender)]
        );

        return res.status(201).json(payload);

    } catch (error) {
        console.error("Send group message error:", error);
        return res.status(500).json({
            message: "Failed to send message"
        });
    }
};

// ADD GROUP MEMBERS
export const addGroupMembers = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isAdmin(group, req.userId)) {
            return res.status(403).json({
                message: "Only admins can add members"
            });
        }

        const members = parseMembers(req.body.members);

        if (!Array.isArray(members) || members.length === 0) {
            return res.status(400).json({
                message: "Select members to add"
            });
        }

        const requestedIds = [...new Set(members.map(String))];

        if (!requestedIds.every(validId)) {
            return res.status(400).json({
                message: "Invalid member ID"
            });
        }

        const newIds = requestedIds.filter(
            id => !isMember(group, id)
        );

        if (newIds.length === 0) {
            return res.status(400).json({
                message: "All selected users are already group members"
            });
        }

        if (group.partcipants.length + newIds.length > 100) {
            return res.status(400).json({
                message: "Group limit is 100 members"
            });
        }

        const users = await User.find({
            _id: { $in: newIds }
        }).select("_id");

        if (users.length !== newIds.length) {
            return res.status(400).json({
                message: "One or more users do not exist"
            });
        }

        newIds.forEach(id => {
            group.partcipants.push(id);
            group.unreadCounts.set(id, 0);
        });

        await group.save();

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        newIds.forEach(id => {
            const socketId = getReceiverSocketId(id);

            if (socketId) {
                io.to(socketId).emit("groupCreated", result);
            }
        });

        return res.status(200).json(result);

    } catch (error) {
        console.error("Add group members error:", error);
        return res.status(500).json({
            message: "Failed to add members"
        });
    }
};

// REMOVE GROUP MEMBER
export const removeGroupMember = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);
        const { memberId } = req.params;

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!validId(memberId) || !isMember(group, memberId)) {
            return res.status(404).json({
                message: "Member not found"
            });
        }

        const removingSelf =
            String(memberId) === String(req.userId);

        if (!isAdmin(group, req.userId) && !removingSelf) {
            return res.status(403).json({
                message: "Only admins can remove members"
            });
        }

        if (isCreator(group, memberId)) {
            return res.status(400).json({
                message: "Transfer ownership before leaving or removing the creator"
            });
        }

        if (
            isAdmin(group, memberId) &&
            !isCreator(group, req.userId) &&
            !removingSelf
        ) {
            return res.status(403).json({
                message: "Only the group creator can remove another admin"
            });
        }

        const removal = await removeMemberFromGroup(group, memberId);

        if (removal.error) {
            return res.status(removal.status).json({
                message: removal.error
            });
        }

        return res.status(200).json(removal.result);

    } catch (error) {
        console.error("Remove group member error:", error);
        return res.status(500).json({
            message: "Failed to remove member"
        });
    }
};

// LEAVE GROUP
export const leaveGroup = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (isCreator(group, req.userId)) {
            return res.status(400).json({
                message: "Transfer group ownership before leaving"
            });
        }

        const removal = await removeMemberFromGroup(
            group,
            req.userId
        );

        if (removal.error) {
            return res.status(removal.status).json({
                message: removal.error
            });
        }

        return res.status(200).json({
            message: "You left the group"
        });

    } catch (error) {
        console.error("Leave group error:", error);
        return res.status(500).json({
            message: "Failed to leave group"
        });
    }
};

// TRANSFER GROUP OWNERSHIP
export const transferGroupOwnership = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);
        const { memberId } = req.params;

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isCreator(group, req.userId)) {
            return res.status(403).json({
                message: "Only the current creator can transfer ownership"
            });
        }

        if (!validId(memberId) || !isMember(group, memberId)) {
            return res.status(404).json({
                message: "New owner must be an existing group member"
            });
        }

        if (String(memberId) === String(req.userId)) {
            return res.status(400).json({
                message: "You are already the group owner"
            });
        }

        group.createdBy = memberId;

        if (!isAdmin(group, memberId)) {
            group.admins.push(memberId);
        }

        await group.save();

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Transfer ownership error:", error);
        return res.status(500).json({
            message: "Failed to transfer ownership"
        });
    }
};

// RENAME GROUP
export const renameGroup = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);
        const name =
            typeof req.body.groupName === "string"
                ? req.body.groupName.trim()
                : "";

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isAdmin(group, req.userId)) {
            return res.status(403).json({
                message: "Only admins can rename the group"
            });
        }

        if (!name || name.length > 50) {
            return res.status(400).json({
                message: "Group name must be between 1 and 50 characters"
            });
        }

        group.groupName = name;
        await group.save();

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Rename group error:", error);
        return res.status(500).json({
            message: "Failed to rename group"
        });
    }
};

// UPDATE GROUP IMAGE
export const updateGroupImage = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isAdmin(group, req.userId)) {
            return res.status(403).json({
                message: "Only admins can update the group image"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Select an image"
            });
        }

        const image = await uploadOnCloudinary(req.file.path);

        if (!image) {
            return res.status(500).json({
                message: "Image upload failed"
            });
        }

        group.groupImage = image;
        await group.save();

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Update group image error:", error);
        return res.status(500).json({
            message: "Failed to update group image"
        });
    }
};

// PROMOTE MEMBER TO ADMIN
export const promoteGroupAdmin = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);
        const { memberId } = req.params;

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isCreator(group, req.userId)) {
            return res.status(403).json({
                message: "Only the group creator can manage admins"
            });
        }

        if (!validId(memberId) || !isMember(group, memberId)) {
            return res.status(404).json({
                message: "Member not found"
            });
        }

        if (!isAdmin(group, memberId)) {
            group.admins.push(memberId);
            await group.save();
        }

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Promote admin error:", error);
        return res.status(500).json({
            message: "Failed to promote admin"
        });
    }
};

// DEMOTE ADMIN
export const demoteGroupAdmin = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);
        const { memberId } = req.params;

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!isCreator(group, req.userId)) {
            return res.status(403).json({
                message: "Only the group creator can manage admins"
            });
        }

        if (!validId(memberId) || !isMember(group, memberId)) {
            return res.status(404).json({
                message: "Member not found"
            });
        }

        if (isCreator(group, memberId)) {
            return res.status(400).json({
                message: "The group creator cannot be demoted"
            });
        }

        if (!isAdmin(group, memberId)) {
            return res.status(400).json({
                message: "This member is not an admin"
            });
        }

        if (group.admins.length <= 1) {
            return res.status(400).json({
                message: "A group must have at least one admin"
            });
        }

        group.admins.pull(memberId);
        await group.save();

        const result = await populatedGroup(group._id);

        notifyMembers(group, "groupUpdated", result);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Demote admin error:", error);
        return res.status(500).json({
            message: "Failed to demote admin"
        });
    }
};

// DELETE MESSAGE FOR ME
export const deleteGroupMessageForMe = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!validId(req.params.messageId)) {
            return res.status(400).json({
                message: "Invalid message ID"
            });
        }

        const message = await Message.findOne({
    _id: req.params.messageId,
    conversation: group._id
});

        if (!message) {
            return res.status(404).json({
                message: "Message not found"
            });
        }

        if (message.deletedForEveryone) {
            return res.status(400).json({
                message: "Message already deleted for everyone"
            });
        }

        await Message.updateOne(
            { _id: message._id },
            { $addToSet: { deletedFor: req.userId } }
        );

        const socketId = getReceiverSocketId(String(req.userId));

        if (socketId) {
            io.to(socketId).emit("messageDeletedForMe", {
                messageId: String(message._id)
            });
        }

        return res.status(200).json({
            message: "Message deleted for you"
        });

    } catch (error) {
        console.error("Delete group message for me error:", error);
        return res.status(500).json({
            message: "Failed to delete message"
        });
    }
};

// DELETE MESSAGE FOR EVERYONE
export const deleteGroupMessageForEveryone = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        if (!validId(req.params.messageId)) {
            return res.status(400).json({
                message: "Invalid message ID"
            });
        }

        const message = await Message.findOne({
            _id: req.params.messageId,
            conversation: group._id
        });

        if (!message) {
            return res.status(404).json({
                message: "Message not found"
            });
        }

        if (String(message.sender) !== String(req.userId)) {
            return res.status(403).json({
                message: "Only the sender can delete this message"
            });
        }

        if (message.deletedForEveryone) {
            return res.status(400).json({
                message: "Message already deleted"
            });
        }

        message.message = "";
        message.image = "";
        message.deletedForEveryone = true;

        await message.save();

        notifyMembers(group, "messageDeletedForEveryone", {
            messageId: String(message._id)
        });

        return res.status(200).json({
            message: "Message deleted for everyone"
        });

    } catch (error) {
        console.error("Delete group message for everyone error:", error);
        return res.status(500).json({
            message: "Failed to delete message"
        });
    }
};

// GET GROUP DETAILS
export const getGroupDetails = async (req, res) => {
    try {
        const group = await findGroup(req.params.groupId, req.userId);

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        const result = await populatedGroup(group._id);

        return res.status(200).json(result);

    } catch (error) {
        console.error("Get group details error:", error);
        return res.status(500).json({
            message: "Failed to fetch group details"
        });
    }
};

// PERMANENTLY DELETE GROUP — CREATOR ONLY

export const deleteGroup = async (req, res) => {
    let session;

    try {
        const { groupId } = req.params;

        if (!validId(groupId)) {
            return res.status(400).json({
                message: "Invalid group ID"
            });
        }

        const group = await Conversation.findOne({
            _id: groupId,
            type: "group"
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found"
            });
        }

        // Only the original group creator can permanently delete it.
        if (String(group.createdBy) !== String(req.userId)) {
            return res.status(403).json({
                message: "Only the group creator can delete this group"
            });
        }

        // Preserve participants for socket notifications.
        const groupIdString = String(group._id);

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            await Message.deleteMany({
                conversation: group._id
            }).session(session);

            await Conversation.deleteOne({
                _id: group._id,
                type: "group",
                createdBy: req.userId
            }).session(session);
        });

        // Notify all group members after successful deletion.
        notifyMembers(group, "groupRemoved", {
            groupId: groupIdString
        });

        return res.status(200).json({
            message: "Group permanently deleted",
            groupId: groupIdString
        });

    } catch (error) {
        console.error("Permanent group deletion error:", error);

        return res.status(500).json({
            message: "Failed to delete group"
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};