import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import OtpVerification from "../models/OtpVerification.js";
import jwt from "jsonwebtoken";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { sendOtpEmail } from "../utils/sendEmail.js";
import {
    registerSchema,
    loginSchema,
    verifyOtpSchema,
    resendOtpSchema,
} from "../validators/authValidation.js";

const router = express.Router();

const OTP_EXPIRY_MINUTES = 5;
const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;
const RESEND_COOLDOWN_SECONDS = 30;
const RESEND_COOLDOWN_MS = RESEND_COOLDOWN_SECONDS * 1000;
const MAX_OTP_ATTEMPTS = 5;

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (otp) =>
    crypto.createHash("sha256").update(String(otp)).digest("hex");

const isOtpMatch = (plainOtp, storedHash) => {
    const incomingHash = Buffer.from(hashOtp(plainOtp), "hex");
    const savedHash = Buffer.from(storedHash, "hex");
    return (
        incomingHash.length === savedHash.length &&
        crypto.timingSafeEqual(incomingHash, savedHash)
    );
};

// Step 1: Send OTP to email for registration
router.post("/register/send-otp", validate(registerSchema), async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered",
                fieldErrors: { email: "Email already registered" },
            });
        }

        const existingPending = await OtpVerification.findOne({
            email: normalizedEmail,
        });
        if (existingPending?.lastSentAt) {
            const elapsed = Date.now() - existingPending.lastSentAt.getTime();
            if (elapsed < RESEND_COOLDOWN_MS) {
                const retryAfterSeconds = Math.ceil(
                    (RESEND_COOLDOWN_MS - elapsed) / 1000
                );
                return res.status(429).json({
                    message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
                    retryAfterSeconds,
                });
            }
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const otp = generateOtp();
        const otpHash = hashOtp(otp);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

        await OtpVerification.findOneAndUpdate(
            { email: normalizedEmail },
            {
                name: name.trim(),
                email: normalizedEmail,
                passwordHash,
                otpHash,
                attempts: 0,
                lastSentAt: now,
                expiresAt,
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        let emailResult;
        try {
            emailResult = await sendOtpEmail({
                to: normalizedEmail,
                name: name.trim(),
                otp,
                expiryMinutes: OTP_EXPIRY_MINUTES,
            });
        } catch (emailErr) {
            await OtpVerification.deleteOne({ email: normalizedEmail });
            return res.status(500).json({
                message:
                    emailErr.message ||
                    "Failed to send verification email. Please try again.",
            });
        }

        return res.status(200).json({
            success: true,
            message: emailResult.devMode
                ? "OTP generated (SMTP not configured — dev mode preview active)."
                : `A 6-digit verification OTP has been sent to ${normalizedEmail}.`,
            email: normalizedEmail,
            expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
            resendCooldownSeconds: RESEND_COOLDOWN_SECONDS,
            ...(emailResult.devMode ? { devMode: true, devOtp: otp } : {}),
        });
    } catch (err) {
        return res
            .status(500)
            .json({ message: "Server error", error: err.message });
    }
});

// Step 2: Verify OTP and create Customer account
router.post("/register/verify-otp", validate(verifyOtpSchema), async (req, res) => {
    try {
        const normalizedEmail = req.body.email.toLowerCase().trim();
        const otp = String(req.body.otp).trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            await OtpVerification.deleteOne({ email: normalizedEmail });
            return res.status(400).json({ message: "Email already registered" });
        }

        const record = await OtpVerification.findOne({ email: normalizedEmail });
        if (!record) {
            return res.status(400).json({
                message: "No pending verification found. Please register again.",
            });
        }

        if (record.expiresAt.getTime() < Date.now()) {
            await OtpVerification.deleteOne({ email: normalizedEmail });
            return res.status(400).json({
                message: "OTP has expired. Please request a new OTP.",
                fieldErrors: { otp: "OTP has expired" },
            });
        }

        if (record.attempts >= MAX_OTP_ATTEMPTS) {
            await OtpVerification.deleteOne({ email: normalizedEmail });
            return res.status(429).json({
                message:
                    "Too many invalid attempts. Please register again to get a new OTP.",
            });
        }

        if (!isOtpMatch(otp, record.otpHash)) {
            record.attempts += 1;
            const remaining = Math.max(0, MAX_OTP_ATTEMPTS - record.attempts);

            if (remaining === 0) {
                await OtpVerification.deleteOne({ email: normalizedEmail });
                return res.status(429).json({
                    message:
                        "Too many invalid attempts. Please register again to get a new OTP.",
                });
            }

            await record.save();
            return res.status(400).json({
                message: `Invalid OTP. ${remaining} attempt${
                    remaining === 1 ? "" : "s"
                } remaining.`,
                fieldErrors: { otp: "Incorrect OTP code" },
            });
        }

        // Security: role ko hamesha server par "user" (Customer) force karte hain.
        const user = await User.create({
            name: record.name,
            email: record.email,
            password: record.passwordHash,
            role: "user",
            isEmailVerified: true,
        });

        await OtpVerification.deleteOne({ email: normalizedEmail });

        return res.status(201).json({
            success: true,
            message: "Email verified & registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive !== false,
                isEmailVerified: true,
            },
        });
    } catch (err) {
        return res
            .status(500)
            .json({ message: "Server error", error: err.message });
    }
});

// Resend OTP for pending registration
router.post("/register/resend-otp", validate(resendOtpSchema), async (req, res) => {
    try {
        const normalizedEmail = req.body.email.toLowerCase().trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            await OtpVerification.deleteOne({ email: normalizedEmail });
            return res.status(400).json({ message: "Email already registered" });
        }

        const record = await OtpVerification.findOne({ email: normalizedEmail });
        if (!record) {
            return res.status(400).json({
                message:
                    "Verification session expired. Please fill the registration form again.",
            });
        }

        const elapsed = Date.now() - record.lastSentAt.getTime();
        if (elapsed < RESEND_COOLDOWN_MS) {
            const retryAfterSeconds = Math.ceil(
                (RESEND_COOLDOWN_MS - elapsed) / 1000
            );
            return res.status(429).json({
                message: `Please wait ${retryAfterSeconds}s before resending OTP.`,
                retryAfterSeconds,
            });
        }

        const otp = generateOtp();
        const now = new Date();
        record.otpHash = hashOtp(otp);
        record.attempts = 0;
        record.lastSentAt = now;
        record.expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
        await record.save();

        let emailResult;
        try {
            emailResult = await sendOtpEmail({
                to: normalizedEmail,
                name: record.name,
                otp,
                expiryMinutes: OTP_EXPIRY_MINUTES,
            });
        } catch (emailErr) {
            return res.status(500).json({
                message:
                    emailErr.message ||
                    "Failed to resend verification email. Please try again.",
            });
        }

        return res.status(200).json({
            success: true,
            message: emailResult.devMode
                ? "New OTP generated (SMTP not configured — dev mode preview active)."
                : `A new 6-digit OTP has been sent to ${normalizedEmail}.`,
            email: normalizedEmail,
            expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
            resendCooldownSeconds: RESEND_COOLDOWN_SECONDS,
            ...(emailResult.devMode ? { devMode: true, devOtp: otp } : {}),
        });
    } catch (err) {
        return res
            .status(500)
            .json({ message: "Server error", error: err.message });
    }
});

// Legacy direct register endpoint disabled to enforce OTP verification
router.post("/register", (req, res) => {
    return res.status(400).json({
        message:
            "Email OTP verification is required to complete registration. Please verify your email with OTP.",
    });
});

// Login route (Public -> returns JWT token + user details including role)
router.post("/login", validate(loginSchema), async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password both required" });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });

        if (!user) {
            return res.status(401).json({ message: "Email or Password is wrong" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Password is Wrong" });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been deactivated by admin. Please contact support.",
            });
        }

        // JWT payload me id ke saath role bhi store karte hain taaki fast RBAC checks ho sakein
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login Successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive !== false,
            },
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// Profile route (Protected -> both Customer and Admin can read their own profile)
router.get("/profile", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User Not found" });
        }

        res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt,
                role: user.role,
                isActive: user.isActive !== false,
            },
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// Admin-only stats route (RBAC protected: pehle protect, phir authorizeRoles("admin"))
router.get("/admin/stats", protect, authorizeRoles("admin"), async (req, res) => {
    try {
        const [totalCustomers, activeCustomers, inactiveCustomers, totalAdmins] = await Promise.all([
            User.countDocuments({ role: "user" }),
            User.countDocuments({ role: "user", isActive: { $ne: false } }),
            User.countDocuments({ role: "user", isActive: false }),
            User.countDocuments({ role: "admin" }),
        ]);

        res.status(200).json({
            totalCustomers,
            activeCustomers,
            inactiveCustomers,
            totalAdmins,
            totalUsers: totalCustomers + totalAdmins,
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// Logout route
router.post("/logout", (req, res) => {
    res.status(200).json({ message: "Logout successful" });
});

export default router;