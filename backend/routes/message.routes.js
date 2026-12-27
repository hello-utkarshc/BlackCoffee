
import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";

import {
    getMessages,
    sendMessage,
    markMessagesDelivered,
    markMessagesRead,
    deleteMessageForMe,
    deleteMessageForEveryone
} from "../controllers/message.controllers.js";

const messageRouter = express.Router();

messageRouter.post(
    "/send/:receiver",
    isAuth,
    upload.single("image"),
    sendMessage
);

messageRouter.get(
    "/get/:receiver",
    isAuth,
    getMessages
);

messageRouter.patch(
    "/delivered/:sender",
    isAuth,
    markMessagesDelivered
);

messageRouter.patch(
    "/read/:sender",
    isAuth,
    markMessagesRead
);

messageRouter.delete(
    "/delete/me/:messageId",
    isAuth,
    deleteMessageForMe
);

messageRouter.delete(
    "/delete/everyone/:messageId",
    isAuth,
    deleteMessageForEveryone
);

export default messageRouter;
