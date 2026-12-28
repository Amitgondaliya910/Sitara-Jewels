import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import adminUserRoutes from "./routes/adminUserRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

dotenv.config();

const app = express();

const allowedOrigins = [
    "https://sitara-jewels-f.vercel.app",
    "http://localhost:5173",
    "http://localhost:5174",
];

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true
}));

app.use(express.json());

// Database Connection FIRST
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database Error:", error.message);
        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// Routes AFTER Database Connection
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);    //routes can connect to server
app.use("/uploads", express.static("uploads")); //browser can access uploaded img
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/orders", orderRoutes);

app.get("/", (req, res) => {
    res.send("Server is Running");
});

if (!process.env.VERCEL) {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

export default app;