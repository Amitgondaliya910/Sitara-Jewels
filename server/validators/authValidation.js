import Joi from "joi";

export const registerSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.base": "Name must be text",
            "string.empty": "Name is required",
            "string.min": "Name must contain at least 2 characters",
            "string.max": "Name cannot exceed 100 characters",
            "any.required": "Name is required",
        }),

    email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be text",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "any.required": "Email is required",
        }),

    password: Joi.string()
        .min(6)
        .max(128)
        .required()
        .messages({
            "string.base": "Password must be text",
            "string.empty": "Password is required",
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password cannot exceed 128 characters",
            "any.required": "Password is required",
        }),

    confirmPassword: Joi.string()
        .valid(Joi.ref("password"))
        .optional()
        .messages({
            "any.only": "Password and Confirm Password do not match",
        }),
});

export const loginSchema = Joi.object({
    email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be text",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "any.required": "Email is required",
        }),

    password: Joi.string()
        .min(1)
        .required()
        .messages({
            "string.base": "Password must be text",
            "string.empty": "Password is required",
            "any.required": "Password is required",
        }),
});

export const verifyOtpSchema = Joi.object({
    email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be text",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "any.required": "Email is required",
        }),

    otp: Joi.string()
        .trim()
        .pattern(/^\d{6}$/)
        .required()
        .messages({
            "string.base": "OTP must be text",
            "string.empty": "OTP is required",
            "string.pattern.base": "Please enter a valid 6-digit OTP",
            "any.required": "OTP is required",
        }),
});

export const resendOtpSchema = Joi.object({
    email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
            "string.base": "Email must be text",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "any.required": "Email is required",
        }),
});
