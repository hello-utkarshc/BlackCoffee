
import express from "express";
import dotenv from "dotenv";
import path from "path";
import groupRouter from "./routes/group.routes.js";
import { fileURLToPath } from "url";
import connectDb from "./config/db.js";
import authRouter from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import userRouter from "./routes/user.routes.js";
import messageRouter from "./routes/message.routes.js";
import { app, server } from "./socket/socket.js";

dotenv.config();

const port = process.env.PORT || 5000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, "../frontend/dist");

// Development CORS. Production frontend and backend share one origin.
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// API routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/group", groupRouter);
app.use("/api/message", messageRouter);

// Serve React production build
app.use(express.static(frontendDist));

// React Router fallback
app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) {
        return next();
    }

    res.sendFile(path.join(frontendDist, "index.html"), (error) => {
        if (error) next(error);
    });
});

server.listen(port, () => {
    connectDb();
    console.log(`BlackCoffee server running on port ${port}`);
});
