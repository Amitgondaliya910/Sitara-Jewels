import * as yup from "yup";

export const loginSchema = yup.object({
    email: yup
        .string()
        .trim()
        .lowercase()
        .required("Email is required")
        .email("Please enter a valid email address"),

    password: yup
        .string()
        .required("Password is required"),
});

export const registerSchema = yup.object({
    name: yup
        .string()
        .trim()
        .required("Name is required")
        .min(2, "Name must contain at least 2 characters")
        .max(100, "Name cannot exceed 100 characters"),

    email: yup
        .string()
        .trim()
        .lowercase()
        .required("Email is required")
        .email("Please enter a valid email address"),

    password: yup
        .string()
        .required("Password is required")
        .min(6, "Password must be at least 6 characters")
        .max(128, "Password cannot exceed 128 characters"),

    confirmPassword: yup
        .string()
        .required("Confirm password is required")
        .oneOf([yup.ref("password")], "Password and Confirm Password do not match"),
});

export const otpSchema = yup.object({
    otp: yup
        .string()
        .trim()
        .required("OTP is required")
        .matches(/^\d{6}$/, "Please enter a valid 6-digit OTP"),
});
