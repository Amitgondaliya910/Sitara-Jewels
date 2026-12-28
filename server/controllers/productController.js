import Product from "../models/Product.js"

const resolveCanonicalCategory = async (rawCategory, excludeProductId = null) => {
    const cleaned = String(rawCategory ?? "").trim().replace(/\s+/g, " ");
    if (!cleaned) return "";

    const filter = excludeProductId ? { _id: { $ne: excludeProductId } } : {};
    const existingCategories = await Product.distinct("category", filter);
    const cleanedKey = cleaned.toLowerCase();

    const match = existingCategories.find(
        (cat) =>
            typeof cat === "string" &&
            cat.trim().replace(/\s+/g, " ").toLowerCase() === cleanedKey
    );

    return match ? match.trim().replace(/\s+/g, " ") : cleaned;
};

//add products
export const createProduct = async (req, res) => {

    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Please select an image"
            });
        }

        const imagePath = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;
        const product = await Product.create({

            name: req.body.name,
            description: req.body.description,
            price: Number(req.body.price),
            category: req.body.category,
            stock: Number(req.body.stock || 0),
            image: imagePath

        });

        res.status(201).json({
            success: true,
            message: "Product added successfully",
            product
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};

const escapeRegex = (value) =>
    String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//read all products(get)
export const getProducts = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const category = String(req.query.category || "").trim();
        const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;

        const filter = {};

        if (search) {
            const regex = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { name: regex },
                { category: regex },
                { description: regex },
            ];
        }

        if (category && category.toLowerCase() !== "all") {
            filter.category = new RegExp(`^\\s*${escapeRegex(category)}\\s*$`, "i");
        }

        const totalProducts = await Product.countDocuments(filter);
        const rawCategories = await Product.distinct("category");
        const categories = rawCategories
            .filter((cat) => typeof cat === "string" && cat.trim())
            .map((cat) => cat.trim())
            .sort((a, b) => a.localeCompare(b));

        let query = Product.find(filter).sort({ createdAt: -1 });

        let page = 1;
        let totalPages = 1;

        if (hasPagination) {
            const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
            page = Math.max(1, Number(req.query.page) || 1);
            totalPages = Math.max(1, Math.ceil(totalProducts / limit));
            const safePage = Math.min(page, totalPages);
            query = query.skip((safePage - 1) * limit).limit(limit);
            page = safePage;
        }

        const products = await query;

        return res.status(200).json({
            success: true,
            products,
            totalProducts,
            totalPages,
            currentPage: page,
            categories,
        });

    } catch(error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//read single products
export const getSingleProducts = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            product
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

//update products
export const updateProduct = async (req, res) => {

    try {

        const updateData = {
            name: req.body.name,
            description: req.body.description,
            price: Number(req.body.price),
            category: req.body.category,
            stock: Number(req.body.stock || 0)
        };

        // New image selected?
        if (req.file) {

            updateData.image =
                `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};

//delete products
export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(
            req.params.id
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

