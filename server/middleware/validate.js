const validate = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body || {}, {
            abortEarly: false,
        });

        if (error) {
            const errors = error.details.map((item) => item.message);
            const fieldErrors = {};

            for (const detail of error.details) {
                const key = detail.path.join(".");
                if (key && !fieldErrors[key]) {
                    fieldErrors[key] = detail.message;
                }
            }

            return res.status(400).json({
                success: false,
                message: errors[0] || "Validation failed",
                errors,
                fieldErrors,
            });
        }

        req.body = value;
        next();
    };
};

export default validate;
