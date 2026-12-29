import Joi from "joi";

const ROLES = ["user", "admin"];

export const createUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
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
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "any.required": "Email is required",
        }),

    password: Joi.string()
        .min(6)
        .max(128)
        .required()
        .messages({
            "string.empty": "Password is required",
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password cannot exceed 128 characters",
            "any.required": "Password is required",
        }),

    role: Joi.string()
        .valid(...ROLES)
        .default("user")
        .messages({
            "any.only": "Invalid role",
        }),
});

export const updateUserSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .optional()
        .messages({
            "string.empty": "Name cannot be empty",
            "string.min": "Name must contain at least 2 characters",
            "string.max": "Name cannot exceed 100 characters",
        }),

    email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .optional()
        .messages({
            "string.empty": "Email cannot be empty",
            "string.email": "Please enter a valid email address",
        }),

    password: Joi.string()
        .allow("")
        .min(6)
        .max(128)
        .optional()
        .messages({
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password cannot exceed 128 characters",
        }),

    role: Joi.string()
        .valid(...ROLES)
        .optional()
        .messages({
            "any.only": "Invalid role",
        }),

    isActive: Joi.boolean()
        .optional()
        .messages({
            "boolean.base": "isActive must be a boolean",
        }),
});

export const toggleUserStatusSchema = Joi.object({
    isActive: Joi.boolean()
        .optional()
        .messages({
            "boolean.base": "isActive must be a boolean",
        }),
});
