import Joi from "joi";

const productSchema = Joi.object({
    name: Joi.string()
        .trim()
        .min(2)
        .max(100)
        .required()
        .messages({
            "string.base": "Product name must be text",
            "string.empty": "Product name is required",
            "string.min": "Name must contain at least 2 characters",
            "string.max": "Name cannot exceed 100 characters",
            "any.required": "Product name is required",
        }),

    description: Joi.string()
        .trim()
        .allow("")
        .max(1000)
        .default("")
        .messages({
            "string.base": "Description must be text",
            "string.max": "Description cannot exceed 1000 characters",
        }),

    price: Joi.number()
        .empty("")
        .positive()
        .required()
        .messages({
            "number.base": "Price must be a number",
            "number.positive": "Price must be greater than zero",
            "any.required": "Price is required",
        }),

    category: Joi.string()
        .trim()
        .min(2)
        .max(60)
        .required()
        .messages({
            "string.base": "Category must be text",
            "string.empty": "Category is required",
            "string.min": "Category must contain at least 2 characters",
            "string.max": "Category cannot exceed 60 characters",
            "any.required": "Category is required",
        }),

    stock: Joi.number()
        .empty("")
        .integer()
        .min(0)
        .default(0)
        .messages({
            "number.base": "Stock must be a number",
            "number.integer": "Stock must be a whole number",
            "number.min": "Stock cannot be negative",
        }),
});

export default productSchema;
