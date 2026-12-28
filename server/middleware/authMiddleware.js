//it is a brain of backend

import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Authentication Middleware:
// Ye check karta hai ki request ke saath valid JWT token aaya hai ya nahi.
// Agar token valid hai, to req.user me user ki id aur role attach kar deta hai.
const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Please login first." });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const dbUser = await User.findById(decoded.id).select("role isActive");
        if (!dbUser) {
            return res.status(401).json({ message: "Account no longer exists. Please login again." });
        }
        if (dbUser.isActive === false) {
            return res.status(401).json({
                message: "Your account has been deactivated by admin. Please contact support."
            });
        }

        req.user = { id: String(dbUser._id), role: dbUser.role };
        next();
    } catch {
        return res.status(401).json({ message: "Session is expired, Login again!" });
    }
};

// Higher-Order Middleware for Role-Based Access Control (RBAC):
// Ye ek function return karta hai jo middleware ki tarah kaam karta hai.
// Usage: router.get("/admin/stats", protect, authorizeRoles("admin"), handler)
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied. Insufficient permissions."
            });
        }
        next();
    };
};

export { protect, authorizeRoles };
export default protect;
