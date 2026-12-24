import Product from "../models/Product.js"


//add products
export const createProduct = async (req, res) => {

    try {
        const product = await Product.create(req.body); //Admin form ya Postman se aaya product data.

        return res.status(201).json({
            success: true,
            message: "Product added successfully",
            product
        });

    } catch(err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
};


//read all products(get)
export const getProducts = async (req, res) => {
    try {
        const products = await Product.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            products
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
        const product = await Product.findByIdAndUpdate(    //specific product update kareg
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if(!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });

        }

        return res.status(404).json({
                success: true,
                message: "Product updated successfully",
                product
        });
        
    } catch(err) {
        return res.status(400).json({
            success: false,
            message: err.message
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

