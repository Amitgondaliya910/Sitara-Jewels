import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const createAdmin = async () => {
    try {
        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("Admin credentials missing in .env");
        }

        await connectDB();

        const email = ADMIN_EMAIL.toLowerCase().trim();

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            existingUser.role = "admin";
            await existingUser.save();

            console.log("Existing account promoted to Admin.");
        } else {
            const hashedPassword = await bcrypt.hash(
                ADMIN_PASSWORD,
                10
            );

            await User.create({
                name: ADMIN_NAME,
                email,
                password: hashedPassword,
                role: "admin"
            });

            console.log("Admin account created successfully.");
        }

    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();