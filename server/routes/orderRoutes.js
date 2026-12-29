import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import {
    createOrderSchema,
    updateOrderStatusSchema,
} from "../validators/orderValidation.js";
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
router.post("/", protect, validate(createOrderSchema), createOrder);
router.get("/my-orders", protect, getMyOrders);

// Admin routes
router.get("/", protect, authorizeRoles("admin"), getAllOrders);
router
    .route("/:id/status")
    .patch(protect, authorizeRoles("admin"), validate(updateOrderStatusSchema), updateOrderStatus)
    .put(protect, authorizeRoles("admin"), validate(updateOrderStatusSchema), updateOrderStatus);
router.delete("/:id", protect, authorizeRoles("admin"), deleteOrder);

// Shared route (Admin or order owner)
router.get("/:id", protect, getOrderById);

export default router;
