import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        // Role-Based Access Control (RBAC):
        // "user" = Customer account (existing DB records keep working without migration)
        // "admin" = Administrator account (separate dashboard access)
        role: { type: String, enum: ["user", "admin"], default: "user" },
        isActive: { type: Boolean, default: true },
        isEmailVerified: { type: Boolean, default: true }
    },
    { timestamps: true }
);

export default mongoose.model("User", userSchema);