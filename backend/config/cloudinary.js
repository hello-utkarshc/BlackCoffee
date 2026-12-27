import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";

const uploadOnCloudinary = async (filePath) => {
    if (!filePath) {
        throw new Error("File path is required for Cloudinary upload");
    }

    cloudinary.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.API_KEY,
        api_secret: process.env.API_SECRET
    });

    try {
        const uploadResult = await cloudinary.uploader.upload(filePath);

        if (!uploadResult?.secure_url) {
            throw new Error("Cloudinary did not return a secure URL");
        }

        return uploadResult.secure_url;

    } catch (error) {
        console.error("Cloudinary upload failed:", error.message);
        throw error;

    } finally {
        try {
            await fs.unlink(filePath);
        } catch (cleanupError) {
            if (cleanupError.code !== "ENOENT") {
                console.error(
                    "Temporary file cleanup failed:",
                    cleanupError.message
                );
            }
        }
    }
};

export default uploadOnCloudinary;