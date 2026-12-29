import * as yup from "yup";

const getProductSchema = (isEditing = false) => {
    return yup.object({
        name: yup
            .string()
            .trim()
            .required("Product name is required")
            .min(2, "Name must contain at least 2 characters")
            .max(100, "Name cannot exceed 100 characters"),

        description: yup
            .string()
            .trim()
            .max(1000, "Description cannot exceed 1000 characters"),

        price: yup
            .number()
            .transform((value, originalValue) =>
                String(originalValue ?? "").trim() === "" ? undefined : value
            )
            .typeError("Price must be a number")
            .required("Price is required")
            .positive("Price must be greater than zero"),

        category: yup
            .string()
            .trim()
            .required("Category is required")
            .min(2, "Category must contain at least 2 characters")
            .max(60, "Category cannot exceed 60 characters"),

        stock: yup
            .number()
            .transform((value, originalValue) =>
                String(originalValue ?? "").trim() === "" ? 0 : value
            )
            .typeError("Stock must be a number")
            .integer("Stock must be a whole number")
            .min(0, "Stock cannot be negative"),

        image: yup
            .mixed()
            .nullable()
            .test(
                "image-required",
                "Product image is required",
                (value) => isEditing || Boolean(value)
            )
            .test(
                "image-type",
                "Only image files are allowed",
                (value) => !value || value.type?.startsWith("image/")
            )
            .test(
                "image-size",
                "Image size must be less than 5 MB",
                (value) => !value || value.size <= 5 * 1024 * 1024
            ),
    });
};

export default getProductSchema;
