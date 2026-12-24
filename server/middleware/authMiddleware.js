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

        // Naye tokens me role directly payload me hota hai.
        // Purane tokens ke liye (jisme role nahi tha) DB se role fetch karke fallback rakha hai.
        let role = decoded.role;
        if (!role) {
            const dbUser = await User.findById(decoded.id).select("role");
            if (!dbUser) {
                return res.status(401).json({ message: "User not found. Please login again." });
            }
            role = dbUser.role;
        }

        req.user = { id: decoded.id, role };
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
