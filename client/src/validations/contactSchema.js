import * as yup from "yup";

export const contactSchema = yup.object({
    email: yup
        .string()
        .trim()
        .required("Email is required")
        .email("Please enter a valid email address"),

    phone: yup
        .string()
        .trim()
        .required("Phone number is required")
        .matches(/^\d{10}$/, "Please enter a valid 10-digit phone number"),

    message: yup
        .string()
        .trim()
        .required("Message is required")
        .min(10, "Message must contain at least 10 characters")
        .max(1000, "Message cannot exceed 1000 characters"),
});
