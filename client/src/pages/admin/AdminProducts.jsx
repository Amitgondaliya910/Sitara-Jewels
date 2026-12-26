import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import {
    FiPlus,
    FiEdit2,
    FiTrash2,
    FiX,
    FiRefreshCw
} from "react-icons/fi";
import {
    getUniqueCategories,
    normalizeCategoryKey,
    resolveExistingCategory
} from "../../utils/category";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/products`;

const initialForm = {
    name: "",
    description: "",
    price: "",
    category: "",
    image: null,
    stock: ""
};

function AdminProducts() {

    const [products, setProducts] = useState([]);

    const [formData, setFormData] = useState(initialForm);

    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);

    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState("");

    const [error, setError] = useState("");


    // 1. READ - FETCH ALL PRODUCTS

    const fetchProducts = useCallback(async () => {

        try {
            setLoading(true);
            setError("");

            const response = await fetch(API_URL);

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to fetch products"
                );
            }

            setProducts(data.products);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }

    }, []);


    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);


    // 2. HANDLE FORM INPUT

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    const existingCategories = getUniqueCategories(products);

    // 3. CREATE + UPDATE PRODUCT

    const handleSubmit = async (e) => {
    e.preventDefault();

    try {
        const payload = new FormData();

        payload.append("name", formData.name);
        payload.append("description", formData.description);
        payload.append("price", formData.price);
        payload.append("category", formData.category);
        payload.append("stock", formData.stock || 0);

        if (formData.image) {
            payload.append("image", formData.image);
        }

        const url = editingId
            ? `${API_URL}/${editingId}`
            : API_URL;

        const method = editingId ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            body: payload
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        setMessage(data.message);
        setFormData(initialForm);
        setEditingId(null);

        await fetchProducts();

    } catch (error) {
        setError(error.message);
    }
};

    // 4. EDIT PRODUCT

    const handleEdit = (product) => {

        setEditingId(product._id);

        setFormData({

            name: product.name || "",

            description: product.description || "",

            price: product.price,

            category: product.category || "",

            image: null,

            stock: product.stock ?? 0

        });

        setMessage("");
        setError("");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };


    // CANCEL EDIT

    const handleCancel = () => {

        setEditingId(null);

        setFormData(initialForm);

        setMessage("");
        setError("");
    };


    // 5. DELETE PRODUCT

    const handleDelete = async (id) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmDelete) return;

        try {

            setMessage("");
            setError("");

            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to delete product"
                );
            }

            setMessage(data.message);

            // Refresh Products
            await fetchProducts();

        } catch (error) {

            setError(error.message);
        }
    };


    return (

        <div className="text-white">

            <Helmet>
                <title>Manage Products | Sitara Jewels</title>
            </Helmet>


            {/* PAGE HEADING */}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

                <div>

                    <h1 className="text-2xl md:text-3xl font-bold">
                        Manage Products
                    </h1>

                    <p className="text-neutral-400 mt-2">
                        Add, edit and manage your jewellery collection.
                    </p>

                </div>

                <button
                    type="button"
                    onClick={fetchProducts}
                    className="flex items-center justify-center gap-2 bg-neutral-800 hover:bg-neutral-700 px-4 py-2.5 rounded-lg transition"
                >
                    <FiRefreshCw />
                    Refresh
                </button>

            </div>


            {/* SUCCESS MESSAGE */}

            {message && (

                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-lg mb-5">
                    {message}
                </div>

            )}


            {/* ERROR MESSAGE */}

            {error && (

                <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-lg mb-5">
                    {error}
                </div>

            )}


            {/* PRODUCT FORM */}

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 sm:p-7 mb-10">

                <div className="flex items-center justify-between mb-6">

                    <h2 className="text-xl font-semibold">

                        {editingId ? "Edit Product" : "Add New Product"}

                    </h2>

                    {editingId && (

                        <button
                            type="button"
                            onClick={handleCancel}
                            className="text-neutral-400 hover:text-white flex items-center gap-2"
                        >
                            <FiX />
                            Cancel Edit
                        </button>

                    )}

                </div>


                <form onSubmit={handleSubmit}>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">


                        {/* PRODUCT NAME */}

                        <div>

                            <label className="block text-sm text-neutral-300 mb-2">
                                Product Name *
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter product name"
                                required
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
                            />

                        </div>


                        {/* PRICE */}

                        <div>

                            <label className="block text-sm text-neutral-300 mb-2">
                                Price (₹) *
                            </label>

                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleChange}
                                placeholder="Enter price"
                                min="0"
                                required
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
                            />

                        </div>


                        {/* CATEGORY */}

                        <div>

                            <label className="block text-sm text-neutral-300 mb-2">
                                Category *
                            </label>

                            <input
                                type="text"
                                name="category"
                                list="existing-categories"
                                value={formData.category}
                                onChange={handleChange}
                                placeholder="e.g. Rings, Necklaces"
                                required
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
                            />

                            <datalist id="existing-categories">
                                {existingCategories.map((cat) => (
                                    <option key={cat} value={cat} />
                                ))}
                            </datalist>

                            {existingCategories.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2.5">
                                    {existingCategories.map((cat) => {
                                        const isSelected =
                                            normalizeCategoryKey(formData.category) ===
                                            normalizeCategoryKey(cat);
                                        return (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        category: cat
                                                    }))
                                                }
                                                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${isSelected
                                                        ? "bg-amber-500 border-amber-500 text-neutral-950"
                                                        : "bg-neutral-950 border-neutral-700 text-neutral-300 hover:border-amber-500/60 hover:text-amber-300"
                                                    }`}
                                            >
                                                {cat}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                        </div>


                        {/* STOCK */}

                        <div>

                            <label className="block text-sm text-neutral-300 mb-2">
                                Stock
                            </label>

                            <input
                                type="number"
                                name="stock"
                                value={formData.stock}
                                onChange={handleChange}
                                placeholder="Enter stock quantity"
                                min="0"
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500"
                            />

                        </div>


                        {/* IMAGE URL */}

                        <div className="md:col-span-2">
                            <label className="block text-sm text-neutral-300 mb-2">
                                Product Image *
                            </label>
                            <div className="flex items-center gap-3">
                                <label
                                    htmlFor="productImage"
                                    className="cursor-pointer bg-amber-500 hover:bg-amber-400 text-neutral-950 text-sm font-semibold px-4 py-2 rounded-lg transition"
                                >
                                    Choose Image
                                </label>
                                <input
                                    id="productImage"
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    required={!editingId}
                                    onChange={(e) => {
                                        setFormData({
                                            ...formData,
                                            image: e.target.files[0]
                                        });
                                    }}
                                />
                                <span className="text-xs text-neutral-400">
                                    {formData.image?.name || "No image selected"}
                                </span>
                            </div>
                        </div>

                        {/* DESCRIPTION */}

                        <div className="md:col-span-2">

                            <label className="block text-sm text-neutral-300 mb-2">
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Enter product description"
                                rows="4"
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-3 outline-none focus:border-amber-500 resize-none"
                            />

                        </div>

                    </div>


                    {/* SUBMIT BUTTON */}

                    <div className="flex gap-3 mt-6">

                        <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-semibold px-6 py-3 rounded-lg transition"
                        >

                            {editingId ? <FiEdit2 /> : <FiPlus />}

                            {saving
                                ? "Please wait..."
                                : editingId
                                    ? "Update Product"
                                    : "Add Product"
                            }

                        </button>

                        {editingId && (

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="bg-neutral-800 hover:bg-neutral-700 px-6 py-3 rounded-lg transition"
                            >
                                Cancel
                            </button>

                        )}

                    </div>

                </form>

            </div>

            {/* PRODUCTS LIST */}
            <div>

                <div className="flex items-center justify-between mb-5">

                    <h2 className="text-xl font-semibold">
                        All Products
                    </h2>

                    <span className="text-sm text-neutral-400">
                        Total: {products.length}
                    </span>

                </div>


                {loading ? (

                    <p className="text-neutral-400 py-8">
                        Loading products...
                    </p>

                ) : products.length === 0 ? (

                    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-10 text-center">

                        <p className="text-neutral-400">
                            No products found.
                        </p>

                    </div>

                ) : (

                    <div className="overflow-x-auto bg-neutral-900 border border-neutral-800 rounded-xl">

                        <table className="w-full text-left">

                            <thead className="bg-neutral-800 text-neutral-300 text-sm">

                                <tr>
                                    <th className="p-4">Product</th>
                                    <th className="p-4">Category</th>
                                    <th className="p-4">Price</th>
                                    <th className="p-4">Stock</th>
                                    <th className="p-4">Actions</th>
                                </tr>

                            </thead>


                            <tbody>

                                {products.map((product) => (

                                    <tr
                                        key={product._id}
                                        className="border-t border-neutral-800 hover:bg-neutral-800/40"
                                    >

                                        {/* PRODUCT */}

                                        <td className="p-4">

                                            <div className="flex items-center gap-3 min-w-52">

                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="w-14 h-14 object-cover rounded-lg"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />

                                                <div>

                                                    <p className="font-medium text-white">
                                                        {product.name}
                                                    </p>

                                                    <p className="text-xs text-neutral-500 mt-1">
                                                        ID: {product._id}
                                                    </p>

                                                </div>

                                            </div>

                                        </td>


                                        {/* CATEGORY */}

                                        <td className="p-4 text-neutral-300">
                                            {product.category}
                                        </td>

                                        {/* PRICE */}

                                        <td className="p-4 text-amber-400 font-semibold">
                                            ₹{product.price}
                                        </td>

                                        {/* STOCK */}

                                        <td className="p-4 text-neutral-300">
                                            {product.stock}
                                        </td>


                                        {/* ACTIONS */}

                                        <td className="p-4">

                                            <div className="flex items-center gap-3">

                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(product)}
                                                    title="Edit Product"
                                                    className="p-2 bg-sky-500/10 text-sky-400 hover:bg-sky-500 hover:text-white rounded-lg transition"
                                                >
                                                    <FiEdit2 size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(product._id)}
                                                    title="Delete Product"
                                                    className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg transition"
                                                >
                                                    <FiTrash2 size={17} />
                                                </button>

                                            </div>

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default AdminProducts;