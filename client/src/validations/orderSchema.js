import * as yup from "yup";

export const checkoutSchema = yup.object({
    fullName: yup
        .string()
        .trim()
        .required("Full name is required")
        .min(2, "Full name must contain at least 2 characters")
        .max(100, "Full name cannot exceed 100 characters"),

    phone: yup
        .string()
        .trim()
        .required("Phone number is required")
        .matches(/^\d{10}$/, "Please enter a valid 10-digit phone number"),

    address: yup
        .string()
        .trim()
        .required("Delivery address is required")
        .min(5, "Address must contain at least 5 characters")
        .max(300, "Address cannot exceed 300 characters"),

    city: yup
        .string()
        .trim()
        .required("City is required")
        .min(2, "City must contain at least 2 characters")
        .max(100, "City cannot exceed 100 characters"),

    pincode: yup
        .string()
        .trim()
        .required("Pincode is required")
        .matches(/^\d{6}$/, "Please enter a valid 6-digit pincode"),

    paymentMethod: yup
        .string()
        .oneOf(["COD", "Online"], "Invalid payment method")
        .required("Payment method is required"),
});
