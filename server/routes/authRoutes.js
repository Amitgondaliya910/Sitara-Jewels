import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import { registerSchema, loginSchema } from "../validators/authValidation.js";

const router = express.Router();

// Register route (Public -> creates Customer account)
router.post("/register", validate(registerSchema), async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(400).json({ message: "Email already registered" });
        }

        const hashpassword = await bcrypt.hash(password, 10);

        // Security: role ko hamesha server par "user" (Customer) force karte hain.
        // Client request body se role bhej kar admin nahi ban sakta (prevents privilege escalation).
        const user = await User.create({
            name,
            email,
            password: hashpassword,
            role: "user",
        });

        res.status(201).json({
            message: "Registration Successful",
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