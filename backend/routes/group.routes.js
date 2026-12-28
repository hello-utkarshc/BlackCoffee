import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";

import {
    createGroup,
    getUserGroups,
    getGroupMessages,
    sendGroupMessage,
    addGroupMembers,
    removeGroupMember,
    leaveGroup,
    transferGroupOwnership,
    renameGroup,
    updateGroupImage,
    promoteGroupAdmin,
    demoteGroupAdmin,
    deleteGroupMessageForMe,
    deleteGroupMessageForEveryone,
    getGroupDetails,
    deleteGroup
} from "../controllers/group.controllers.js";

const groupRouter = express.Router();

// Create and list groups
groupRouter.post(
    "/create",
    isAuth,
    upload.single("image"),
    createGroup
);

groupRouter.get(
    "/",
    isAuth,
    getUserGroups
);

// Group details and messages
groupRouter.get(
    "/:groupId",
    isAuth,
    getGroupDetails
);

groupRouter.get(
    "/:groupId/messages",
    isAuth,
    getGroupMessages
);

groupRouter.post(
    "/:groupId/send",
    isAuth,
    upload.single("image"),
    sendGroupMessage
);

// Member management
groupRouter.post(
    "/:groupId/members",
    isAuth,
    addGroupMembers
);

groupRouter.delete(
    "/:groupId/members/:memberId",
    isAuth,
    removeGroupMember
);

groupRouter.delete(
    "/:groupId/leave",
    isAuth,
    leaveGroup
);

// Ownership management
groupRouter.patch(
    "/:groupId/ownership/:memberId",
    isAuth,
    transferGroupOwnership
);

// Group settings
groupRouter.patch(
    "/:groupId/name",
    isAuth,
    renameGroup
);

groupRouter.patch(
    "/:groupId/image",
    isAuth,
    upload.single("image"),
    updateGroupImage
);

// Admin management
groupRouter.post(
    "/:groupId/admins/:memberId",
    isAuth,
    promoteGroupAdmin
);

groupRouter.delete(
    "/:groupId/admins/:memberId",
    isAuth,
    demoteGroupAdmin
);

// Group message deletion
groupRouter.delete(
    "/:groupId/messages/:messageId/me",
    isAuth,
    deleteGroupMessageForMe
);

groupRouter.delete(
    "/:groupId/messages/:messageId/everyone",
    isAuth,
    deleteGroupMessageForEveryone
);
// Permanent group deletion — creator only

groupRouter.delete(
    "/:groupId",
    isAuth,
    deleteGroup
);

export default groupRouter;