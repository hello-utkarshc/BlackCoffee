import "dotenv/config";
import http from "http";
import express from "express";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true
    }
});

const userSocketMap = Object.create(null);

// Read a named cookie from the handshake headers.
const getCookie = (cookieHeader, name) => {
    if (!cookieHeader) return null;

    const cookies = cookieHeader.split(";");

    for (const item of cookies) {
        const separatorIndex = item.indexOf("=");

        if (separatorIndex === -1) continue;

        const key = item.slice(0, separatorIndex).trim();
        const value = item.slice(separatorIndex + 1).trim();

        if (key === name) {
            return decodeURIComponent(value);
        }
    }

    return null;
};

// Authenticate every Socket.IO connection using the JWT cookie.
io.use((socket, next) => {
    try {
        const token = getCookie(
            socket.handshake.headers.cookie,
            "token"
        );

        if (!token) {
            return next(new Error("Authentication required"));
        }

        const verifiedToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (!verifiedToken.userId) {
            return next(new Error("Invalid authentication token"));
        }

        socket.data.userId = String(verifiedToken.userId);

        next();

    } catch (error) {
        next(new Error("Invalid or expired authentication token"));
    }
});

export const getReceiverSocketId = (receiver) => {
    return userSocketMap[String(receiver)];
};

io.on("connection", (socket) => {
    const userId = socket.data.userId;

    userSocketMap[userId] = socket.id;

    io.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("typing", ({ receiverId } = {}) => {
        if (!receiverId) return;

        const receiverSocketId = getReceiverSocketId(receiverId);

        if (receiverSocketId) {
            io.to(receiverSocketId).emit("typing", {
                senderId: userId
            });
        }
    });

    socket.on("stopTyping", ({ receiverId } = {}) => {
        if (!receiverId) return;

        const receiverSocketId = getReceiverSocketId(receiverId);

        if (receiverSocketId) {
            io.to(receiverSocketId).emit("stopTyping", {
                senderId: userId
            });
        }
    });

    socket.on("disconnect", () => {
        if (userSocketMap[userId] === socket.id) {
            delete userSocketMap[userId];
        }

        io.emit("getOnlineUsers", Object.keys(userSocketMap));
    });
});

export { app, server, io };
