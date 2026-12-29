import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

const ORDER_STATUSES = [
    "Pending",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const PAYMENT_METHODS = ["COD", "Online"];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const escapeRegex = (value) =>
    String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. Customer places a new order
// POST /api/orders
export const createOrder = async (req, res) => {
    try {
        const { items, shippingAddress, paymentMethod = "COD" } = req.body || {};

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: "Your cart is empty." });
        }

        const fullName = String(shippingAddress?.fullName || "").trim();
        const phone = String(shippingAddress?.phone || "").trim();
        const address = String(shippingAddress?.address || "").trim();
        const city = String(shippingAddress?.city || "").trim();
        const pincode = String(shippingAddress?.pincode || "").trim();

        if (!fullName || !phone || !address || !city || !pincode) {
            return res.status(400).json({
                message: "Please fill in all shipping address fields.",
            });
        }

        if (!PAYMENT_METHODS.includes(paymentMethod)) {
            return res.status(400).json({ message: "Invalid payment method." });
        }

        // Validate every product first and calculate the total securely from DB prices
        const orderItems = [];
        const stockUpdates = [];
        let totalAmount = 0;

        for (const item of items) {
            const productId = item.product || item.id || item._id;
            const quantity = Number(item.quantity);

            if (!isValidId(productId)) {
                return res.status(400).json({ message: "Invalid product ID in cart." });
            }
            if (!Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({
                    message: "Quantity must be a whole number of at least 1.",
                });
            }

            const dbProduct = await Product.findById(productId);
            if (!dbProduct) {
                return res.status(404).json({
                    message: "One of the products in your cart no longer exists.",
                });
            }

            // Only enforce & reduce stock when stock tracking is set (> 0)
            if (typeof dbProduct.stock === "number" && dbProduct.stock > 0) {
                if (dbProduct.stock < quantity) {
                    return res.status(400).json({
                        message: `Only ${dbProduct.stock} unit(s) available for ${dbProduct.name}.`,
                    });
                }
                stockUpdates.push({ dbProduct, quantity });
            }

            orderItems.push({
                product: dbProduct._id,
                name: dbProduct.name,
                image: dbProduct.image || "",
                price: Number(dbProduct.price),
                quantity,
            });

            totalAmount += Number(dbProduct.price) * quantity;
        }

        // Deduct stock after all validations succeed
        for (const { dbProduct, quantity } of stockUpdates) {
            dbProduct.stock -= quantity;
            await dbProduct.save();
        }

        const order = await Order.create({
            user: req.user.id,
            items: orderItems,
            shippingAddress: { fullName, phone, address, city, pincode },
            paymentMethod,
            totalAmount,
            status: "Pending",
            statusHistory: [{ status: "Pending", updatedAt: new Date() }],
        });

        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order,
        });
    } catch (err) {
        console.error("Create order error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

// 2. Logged-in customer gets their own orders
// GET /api/orders/my-orders
export const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id }).sort({
            createdAt: -1,
        });
        return res.status(200).json({ success: true, orders });
    } catch (err) {
        console.error("Get my orders error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

// 3. Admin gets all orders (with search, status filter, pagination & summary)
// GET /api/orders?page=1&limit=10&status=Pending&search=amit
export const getAllOrders = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
        const status = String(req.query.status || "").trim();
        const search = String(req.query.search || "").trim();

        const filter = {};

        if (ORDER_STATUSES.includes(status)) {
            filter.status = status;
        }

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            const matchingUsers = await User.find({
                $or: [{ name: regex }, { email: regex }],
            }).select("_id");
            const userIds = matchingUsers.map((u) => u._id);

            const searchConditions = [
                { "shippingAddress.fullName": regex },
                { "shippingAddress.phone": regex },
                { user: { $in: userIds } },
            ];

            if (isValidId(search)) {
                searchConditions.push({ _id: search });
            }

            filter.$or = searchConditions;
        }

        const totalOrders = await Order.countDocuments(filter);
        const totalPages = Math.max(1, Math.ceil(totalOrders / limit));
        const safePage = Math.min(page, totalPages);

        const [orders, totalAll, pending, shipped, delivered, cancelled] =
            await Promise.all([
                Order.find(filter)
                    .populate("user", "name email")
                    .sort({ createdAt: -1 })
                    .skip((safePage - 1) * limit)
                    .limit(limit),
                Order.countDocuments(),
                Order.countDocuments({ status: "Pending" }),
                Order.countDocuments({ status: "Shipped" }),
                Order.countDocuments({ status: "Delivered" }),
                Order.countDocuments({ status: "Cancelled" }),
            ]);

        return res.status(200).json({
            success: true,
            orders,
            totalOrders,
            currentPage: safePage,
            totalPages,
            summary: {
                total: totalAll,
                pending,
                shipped,
                delivered,
                cancelled,
            },
        });
    } catch (err) {
        console.error("Get all orders error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

// 4. Get single order details (Admin or the customer who placed it)
// GET /api/orders/:id
export const getOrderById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID." });
        }

        const order = await Order.findById(req.params.id).populate(
            "user",
            "name email"
        );
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        const ownerId = String(order.user?._id || order.user);
        const isOwner = ownerId === String(req.user.id);
        const isAdminUser = req.user.role === "admin";

        if (!isAdminUser && !isOwner) {
            return res.status(403).json({
                message: "You are not allowed to view this order.",
            });
        }

        return res.status(200).json({ success: true, order });
    } catch (err) {
        console.error("Get order by ID error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

// 5. Admin updates order status
// PATCH /api/orders/:id/status  (also supports PUT)
export const updateOrderStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID." });
        }

        const { status } = req.body || {};
        if (!ORDER_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(", ")}`,
            });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (order.status !== status) {
            if (!Array.isArray(order.statusHistory)) {
                order.statusHistory = [];
            }
            if (order.statusHistory.length === 0 && status !== "Pending") {
                order.statusHistory.push({
                    status: "Pending",
                    updatedAt: order.createdAt || new Date(),
                });
            }
            order.statusHistory.push({
                status,
                updatedAt: new Date(),
            });
        }

        order.status = status;
        await order.save();
        await order.populate("user", "name email");

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            order,
        });
    } catch (err) {
        console.error("Update order status error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};

// 6. Admin deletes an order
// DELETE /api/orders/:id
export const deleteOrder = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID." });
        }

        const order = await Order.findByIdAndDelete(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        return res.status(200).json({
            success: true,
            message: "Order deleted successfully.",
        });
    } catch (err) {
        console.error("Delete order error:", err);
        return res.status(500).json({ message: "Server error", error: err.message });
    }
};
