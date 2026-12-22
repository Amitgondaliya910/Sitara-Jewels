import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";

dotenv.config();

const app = express();

app.use(cors({
    origin: "https://sitara-jewels-frontend-1.vercel.app",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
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

app.get("/", (req, res) => {
    res.send("Server is Running");
});

export default app;