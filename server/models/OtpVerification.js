import mongoose from "mongoose";

const otpVerificationSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        passwordHash: { type: String, required: true },
        otpHash: { type: String, required: true },
        attempts: { type: Number, default: 0 },
        lastSentAt: { type: Date, default: Date.now },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

// Automatically delete expired OTP records from MongoDB
otpVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("OtpVerification", otpVerificationSchema);
