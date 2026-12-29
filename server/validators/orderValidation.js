import Joi from "joi";

const ORDER_STATUSES = [
    "Pending",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const PAYMENT_METHODS = ["COD", "Online"];

const orderItemSchema = Joi.object({
    product: Joi.string()
        .trim()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .required()
        .messages({
            "string.empty": "Invalid product ID in cart.",
            "string.pattern.base": "Invalid product ID in cart.",
            "any.required": "Invalid product ID in cart.",
        }),
    quantity: Joi.number()
        .integer()
        .min(1)
        .required()
        .messages({
            "number.base": "Quantity must be a number.",
            "number.integer": "Quantity must be a whole number of at least 1.",
            "number.min": "Quantity must be at least 1.",
            "any.required": "Quantity is required.",
        }),
});

export const createOrderSchema = Joi.object({
    items: Joi.array()
        .items(orderItemSchema)
        .min(1)
        .required()
        .messages({
            "array.base": "Your cart is empty.",
            "array.min": "Your cart is empty.",
            "any.required": "Your cart is empty.",
        }),

    shippingAddress: Joi.object({
        fullName: Joi.string()
            .trim()
            .min(2)
            .max(100)
            .required()
            .messages({
                "string.empty": "Full name is required",
                "string.min": "Full name must contain at least 2 characters",
                "string.max": "Full name cannot exceed 100 characters",
                "any.required": "Full name is required",
            }),

        phone: Joi.string()
            .trim()
            .pattern(/^\d{10}$/)
            .required()
            .messages({
                "string.empty": "Phone number is required",
                "string.pattern.base": "Please enter a valid 10-digit phone number",
                "any.required": "Phone number is required",
            }),

        address: Joi.string()
            .trim()
            .min(5)
            .max(300)
            .required()
            .messages({
                "string.empty": "Delivery address is required",
                "string.min": "Address must contain at least 5 characters",
                "string.max": "Address cannot exceed 300 characters",
                "any.required": "Delivery address is required",
            }),

        city: Joi.string()
            .trim()
            .min(2)
            .max(100)
            .required()
            .messages({
                "string.empty": "City is required",
                "string.min": "City must contain at least 2 characters",
                "string.max": "City cannot exceed 100 characters",
                "any.required": "City is required",
            }),

        pincode: Joi.string()
            .trim()
            .pattern(/^\d{6}$/)
            .required()
            .messages({
                "string.empty": "Pincode is required",
                "string.pattern.base": "Please enter a valid 6-digit pincode",
                "any.required": "Pincode is required",
            }),
    })
        .required()
        .messages({
            "any.required": "Shipping address is required",
            "object.base": "Shipping address is required",
        }),

    paymentMethod: Joi.string()
        .valid(...PAYMENT_METHODS)
        .default("COD")
        .messages({
            "any.only": "Invalid payment method.",
        }),
});

export const updateOrderStatusSchema = Joi.object({
    status: Joi.string()
        .valid(...ORDER_STATUSES)
        .required()
        .messages({
            "any.only": `Invalid status. Allowed values: ${ORDER_STATUSES.join(", ")}`,
            "string.empty": "Order status is required",
            "any.required": "Order status is required",
        }),
});
