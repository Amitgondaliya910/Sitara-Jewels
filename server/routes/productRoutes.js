//Now controller ke functions(productController.js) ko API endpoints se connect karna hai.

import express from "express";
import upload  from "../middleware/upload.js";

import {
    createProduct,
    getProducts,
    getSingleProducts,
    updateProduct,
    deleteProduct
} from "../controllers/productController.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getSingleProducts);  //when customer see specifically products

router.post("/", upload.single("image"), createProduct);    
router.put("/:id", upload.single("image"), updateProduct);

router.delete("/:id", deleteProduct);

export default router;
