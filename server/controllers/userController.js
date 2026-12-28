import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const ROLES = ["user", "admin"];

// Wraps async handlers so errors are caught in one place
const handle = (fn) => async (req, res) => {
    try {
        await fn(req, res);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: "Email already in use" });
        }
        if (err.name === "ValidationError" || err.name === "CastError") {
            return res.status(400).json({ message: err.message });
        }
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const isSelf = (req) =>
    String(req.user?.id || req.user?._id) === String(req.params.id);

const toSafeUser = (user) => {
    const obj = user.toObject();
    delete obj.password;
    return obj;
};

// GET /api/admin/users?page=1&limit=10&search=john&role=user&status=active
export const getUsers = handle(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const { search, role, status } = req.query;
    const filter = {};

    if (typeof search === "string" && search.trim()) {
        const safe = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(safe, "i");
        filter.$or = [{ name: regex }, { email: regex }];
    }

    if (role === "all") {
        // Return both customers and admins when explicitly requested
    } else if (ROLES.includes(role)) {
        filter.role = role;
    } else {
        // Default to registered customers for the Manage Users list
        filter.role = "user";
    }

    if (status === "active") {
        filter.isActive = { $ne: false };
    } else if (status === "inactive") {
        filter.isActive = false;
    }

    const total = await User.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const [users, overallCustomers, activeCustomers, inactiveCustomers] =
        await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((safePage - 1) * limit)
                .limit(limit),
            User.countDocuments({ role: "user" }),
            User.countDocuments({ role: "user", isActive: { $ne: false } }),
            User.countDocuments({ role: "user", isActive: false }),
        ]);

    return res.status(200).json({
        success: true,
        users,
        total,
        totalUsers: total,
        totalCustomers: overallCustomers,
        activeCustomers,
        inactiveCustomers,
        page: safePage,
        currentPage: safePage,
        pages: totalPages,
        totalPages,
    });
});

// GET /api/admin/users/:id
export const getUserById = handle(async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
});

// POST /api/admin/users
export const createUser = handle(async (req, res) => {
    const { name, email, password, role = "user" } = req.body || {};

    if (![name, email, password].every((v) => typeof v === "string" && v.trim())) {
        return res
            .status(400)
            .json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
        return res
            .status(400)
            .json({ message: "Password must be at least 6 characters" });
    }
    if (!ROLES.includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
        return res.status(409).json({ message: "Email already in use" });
    }

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
        role,
    });

    return res.status(201).json({
        success: true,
        message: "User created successfully",
        user: toSafeUser(user),
    });
});

// PUT /api/admin/users/:id
export const updateUser = handle(async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    const { name, email, password, role, isActive } = req.body || {};

    if (role !== undefined) {
        if (!ROLES.includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }
        if (isSelf(req) && role !== user.role) {
            return res
                .status(400)
                .json({ message: "You cannot change your own role" });
        }
        user.role = role;
    }

    if (isActive !== undefined) {
        if (typeof isActive !== "boolean") {
            return res.status(400).json({ message: "isActive must be a boolean" });
        }
        if (isSelf(req)) {
            return res
                .status(400)
                .json({ message: "You cannot change your own account status" });
        }
        if (user.role === "admin" && isActive === false) {
            return res
                .status(403)
                .json({ message: "Administrator accounts cannot be deactivated" });
        }
        user.isActive = isActive;
    }

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Name cannot be empty" });
        }
        user.name = name.trim();
    }

    if (email !== undefined) {
        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({ message: "Email cannot be empty" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.exists({
            email: normalizedEmail,
            _id: { $ne: user._id },
        });
        if (existing) {
            return res.status(409).json({ message: "Email already in use" });
        }
        user.email = normalizedEmail;
    }

    if (password !== undefined && password !== "") {
        if (typeof password !== "string" || password.length < 6) {
            return res
                .status(400)
                .json({ message: "Password must be at least 6 characters" });
        }
        user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    return res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: toSafeUser(user),
    });
});

// PATCH /api/admin/users/:id/status
export const toggleUserStatus = handle(async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }
    if (isSelf(req)) {
        return res
            .status(400)
            .json({ message: "You cannot change your own account status" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "Customer not found" });
    }
    if (user.role === "admin") {
        return res
            .status(403)
            .json({ message: "Administrator accounts cannot be deactivated" });
    }

    if (req.body?.isActive !== undefined && typeof req.body.isActive !== "boolean") {
        return res.status(400).json({ message: "isActive must be a boolean" });
    }

    const nextStatus =
        typeof req.body?.isActive === "boolean"
            ? req.body.isActive
            : user.isActive === false;

    user.isActive = nextStatus;
    await user.save();

    return res.status(200).json({
        success: true,
        message: nextStatus
            ? "Customer reactivated successfully."
            : "Customer deactivated successfully.",
        user: toSafeUser(user),
    });
});

// DELETE /api/admin/users/:id
export const deleteUser = handle(async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user id" });
    }
    if (isSelf(req)) {
        return res
            .status(400)
            .json({ message: "You cannot delete your own account" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
        return res.status(404).json({ message: "Customer not found" });
    }
    if (user.role === "admin") {
        return res
            .status(403)
            .json({ message: "Administrator accounts cannot be deleted" });
    }

    await user.deleteOne();

    return res.status(200).json({
        success: true,
        message: "Customer deleted successfully.",
    });
});
