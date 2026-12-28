import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
    createOrder,
    getMyOrders,
    getAllOrders,
    getOrderById,
    updateOrderStatus,
    deleteOrder,
} from "../controllers/orderController.js";

const router = express.Router();

// Customer routes
router.post("/", protect, createOrder);
router.get("/my-orders", protect, getMyOrders);

// Admin routes
router.get("/", protect, authorizeRoles("admin"), getAllOrders);
router
    .route("/:id/status")
    .patch(protect, authorizeRoles("admin"), updateOrderStatus)
    .put(protect, authorizeRoles("admin"), updateOrderStatus);
router.delete("/:id", protect, authorizeRoles("admin"), deleteOrder);

// Shared route (Admin or order owner)
router.get("/:id", protect, getOrderById);

export default router;
