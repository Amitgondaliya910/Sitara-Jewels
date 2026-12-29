import { useState, useEffect, useCallback, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import {
    FiPlus,
    FiEdit2,
    FiTrash2,
    FiX,
    FiRefreshCw,
    FiSearch,
    FiFilter,
    FiEye,
    FiChevronLeft,
    FiChevronRight,
    FiPackage,
} from "react-icons/fi";
import {
    getUniqueCategories,
    normalizeCategoryKey,
} from "../../utils/category";
import getProductSchema from "../../validations/productSchema";
import { extractYupErrors } from "../../utils/validation";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/products`;
const PAGE_LIMIT = 10;

const initialForm = {
    name: "",
    description: "",
    price: "",
    category: "",
    image: null,
    stock: "",
};

function AdminProducts() {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [formData, setFormData] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Search input is debounced before calling the API.
    const [searchInput, setSearchInput] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");

    // Server-side pagination state.
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalProducts, setTotalProducts] = useState(0);
    const imageInputRef = useRef(null);

    // Debounce search so an API request is not sent on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => {
            setCurrentPage(1);
            setSearchTerm(searchInput.trim());
        }, 350);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // READ - fetch products for the current search and page.
    const fetchProducts = useCallback(async (overrides = {}) => {
        try {
            setLoading(true);
            setError("");

            const requestedPage = overrides.page ?? currentPage;
            const requestedSearch = overrides.search ?? searchTerm;
            const requestedCategory = overrides.category ?? selectedCategory;

            const query = new URLSearchParams({
                page: String(requestedPage),
                limit: String(PAGE_LIMIT),
            });

            if (requestedSearch) {
                query.set("search", requestedSearch);
            }

            if (requestedCategory) {
                query.set("category", requestedCategory);
            }

            const response = await fetch(`${API_URL}?${query.toString()}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch products");
            }

            const fetchedProducts = Array.isArray(data.products) ? data.products : [];
            const hasServerPagination = typeof data.totalProducts === "number";

            if (Array.isArray(data.categories)) {
                setAllCategories(getUniqueCategories(data.categories.map((category) => ({ category }))));
            } else if (!requestedSearch && !requestedCategory) {
                setAllCategories(getUniqueCategories(fetchedProducts));
            }

            if (hasServerPagination) {
                setProducts(fetchedProducts);
                setTotalProducts(Number(data.totalProducts));
                const lastPage = Math.max(1, Number(data.totalPages) || 1);
                setTotalPages(lastPage);
                if (requestedPage > lastPage) {
                    setCurrentPage(lastPage);
                }
            } else {
                // Fallback client-side filtering & pagination if backend hasn't been restarted
                const searchLower = requestedSearch.toLowerCase();
                const categoryKey = normalizeCategoryKey(requestedCategory);

                const filtered = fetchedProducts.filter((item) => {
                    const matchesCategory =
                        !categoryKey || normalizeCategoryKey(item.category) === categoryKey;
                    const matchesSearch =
                        !searchLower ||
                        String(item.name || "").toLowerCase().includes(searchLower) ||
                        String(item.category || "").toLowerCase().includes(searchLower) ||
                        String(item.description || "").toLowerCase().includes(searchLower);
                    return matchesCategory && matchesSearch;
                });

                const total = filtered.length;
                const lastPage = Math.max(1, Math.ceil(total / PAGE_LIMIT));
                const safePage = Math.min(requestedPage, lastPage);
                const startIndex = (safePage - 1) * PAGE_LIMIT;

                setProducts(filtered.slice(startIndex, startIndex + PAGE_LIMIT));
                setTotalProducts(total);
                setTotalPages(lastPage);
                if (requestedPage > lastPage) {
                    setCurrentPage(lastPage);
                }
            }
        } catch (fetchError) {
            setError(fetchError.message || "Unable to load products");
        } finally {
            setLoading(false);
        }
    }, [currentPage, searchTerm, selectedCategory]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files?.[0] || null;
        setFormData((previous) => ({
            ...previous,
            image: file,
        }));
        if (fieldErrors.image) {
            setFieldErrors((prev) => ({ ...prev, image: "" }));
        }
    };

    const existingCategories =
        allCategories.length > 0 ? allCategories : getUniqueCategories(products);

    // CREATE + UPDATE product using multipart/form-data for Multer.
    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        setFieldErrors({});

        // Step 1: YUP VALIDATION FIRST (no HTML validation)
        let validatedData;
        try {
            validatedData = await getProductSchema(
                Boolean(editingId)
            ).validate(formData, {
                abortEarly: false
            });
        } catch (validationError) {
            setFieldErrors(extractYupErrors(validationError));
            return;
        }

        try {
            setSaving(true);

            // FORMDATA
            const payload = new FormData();

            payload.append("name", validatedData.name);
            payload.append("description", validatedData.description || "");
            payload.append("price", validatedData.price);
            payload.append("category", validatedData.category);
            payload.append("stock", validatedData.stock);
            
            if (validatedData.image) {
                payload.append("image", validatedData.image);
            }

            const url = editingId ? `${API_URL}/${editingId}` : API_URL;
            const method = editingId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                body: payload,
            });

            const data = await response.json();

            if (!response.ok) {
                if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
                    setFieldErrors(data.fieldErrors);
                    return;
                }
                throw new Error(data.message || "Product operation failed");
            }

            setMessage(data.message || (editingId ? "Product updated successfully" : "Product added successfully"));
            setFormData(initialForm);
            setFieldErrors({});
            setEditingId(null);
            if (imageInputRef.current) imageInputRef.current.value = "";

            // After adding, show the first page with the new product included.
            if (!editingId) {
                setSearchInput("");
                setSearchTerm("");
                setCurrentPage(1);
                await fetchProducts({ page: 1, search: "" });
            } else {
                await fetchProducts();
            }
        } catch (submitError) {
            setError(submitError.message || "Unable to save product");
        } finally {
            setSaving(false);
        }
    };

    // Load a product into the form for editing.
    const handleEdit = (product) => {
        setEditingId(product._id);
        setFormData({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            category: product.category || "",
            image: null,
            stock: product.stock ?? 0,
        });
        setMessage("");
        setError("");
        setFieldErrors({});
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCancel = () => {
        setEditingId(null);
        setFormData(initialForm);
        setFieldErrors({});
        if (imageInputRef.current) imageInputRef.current.value = "";
        setMessage("");
        setError("");
    };

    // DELETE product.
    const handleDelete = async (id) => {
        const confirmed = window.confirm("Are you sure you want to delete this product?");
        if (!confirmed) return;

        try {
            setMessage("");
            setError("");

            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE",
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete product");
            }

            setMessage(data.message || "Product deleted successfully");
            await fetchProducts();
        } catch (deleteError) {
            setError(deleteError.message || "Unable to delete product");
        }
    };

    const handleRefresh = () => {
        fetchProducts();
    };

    const handleCategoryFilterChange = (categoryValue) => {
        setCurrentPage(1);
        setSelectedCategory(categoryValue);
    };

    const handleClearFilters = () => {
        setSearchInput("");
        setSearchTerm("");
        setSelectedCategory("");
        setCurrentPage(1);
    };

    const goToPage = (page) => {
        if (page < 1 || page > totalPages || page === currentPage) return;
        setCurrentPage(page);
    };

    const startItem = totalProducts === 0 ? 0 : (currentPage - 1) * PAGE_LIMIT + 1;
    const endItem = Math.min(currentPage * PAGE_LIMIT, totalProducts);

    return (
        <div className="text-white">
            <Helmet>
                <title>Manage Products | Sitara Jewels</title>
            </Helmet>

            {/* Page heading */}
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white md:text-3xl">
                        Manage Products
                    </h1>
                    <p className="mt-1.5 text-sm text-neutral-400 md:text-base">
                        Add, search and manage your jewellery collection.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:border-amber-500/50 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <FiRefreshCw className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            {/* Feedback messages */}
            {message && (
                <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                    {message}
                </div>
            )}
            {error && (
                <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-400">
                    {error}
                </div>
            )}

            {/* Add / Edit form */}
            <section className="mb-10 rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-7">
                <div className="mb-6 flex items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-white">
                            {editingId ? "Edit Product" : "Add New Product"}
                        </h2>
                        <p className="mt-1 text-xs text-neutral-500">
                            Fields marked with * are required.
                        </p>
                    </div>

                    {editingId && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-amber-400"
                        >
                            <FiX /> Cancel Edit
                        </button>
                    )}
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">Product Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter product name"
                                className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${fieldErrors.name ? "border-rose-500 focus:border-rose-400" : "border-neutral-700"}`}
                            />
                            {fieldErrors.name && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">Price (₹) *</label>
                            <input
                                type="text"
                                inputMode="decimal"
                                name="price"
                                value={formData.price}
                                onChange={handleChange}
                                placeholder="Enter price"
                                className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${fieldErrors.price ? "border-rose-500 focus:border-rose-400" : "border-neutral-700"}`}
                            />
                            {fieldErrors.price && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.price}</p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">Category *</label>
                            <input
                                type="text"
                                name="category"
                                list="existing-categories"
                                value={formData.category}
                                onChange={handleChange}
                                placeholder="e.g. Rings, Necklaces"
                                className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${fieldErrors.category ? "border-rose-500 focus:border-rose-400" : "border-neutral-700"}`}
                            />
                            {fieldErrors.category && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.category}</p>
                            )}
                            <datalist id="existing-categories">
                                {existingCategories.map((category) => (
                                    <option key={category} value={category} />
                                ))}
                            </datalist>
                            {existingCategories.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-2">
                                    {existingCategories.map((category) => {
                                        const selected =
                                            normalizeCategoryKey(formData.category) ===
                                            normalizeCategoryKey(category);
                                        return (
                                            <button
                                                key={category}
                                                type="button"
                                                onClick={() => {
                                                    setFormData((previous) => ({
                                                        ...previous,
                                                        category,
                                                    }));
                                                    if (fieldErrors.category) {
                                                        setFieldErrors((prev) => ({
                                                            ...prev,
                                                            category: "",
                                                        }));
                                                    }
                                                }}
                                                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                                                    selected
                                                        ? "border-amber-500 bg-amber-500 text-neutral-950"
                                                        : "border-neutral-700 bg-neutral-950 text-neutral-300 hover:border-amber-500/60 hover:text-amber-300"
                                                }`}
                                            >
                                                {category}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">Stock</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                name="stock"
                                value={formData.stock}
                                onChange={handleChange}
                                placeholder="Enter stock quantity"
                                className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${fieldErrors.stock ? "border-rose-500 focus:border-rose-400" : "border-neutral-700"}`}
                            />
                            {fieldErrors.stock && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.stock}</p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm text-neutral-300">Product Image {editingId ? "(optional)" : "*"}</label>
                            <div className="flex flex-wrap items-center gap-3">
                                <label
                                    htmlFor="productImage"
                                    className="cursor-pointer rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                                >
                                    Choose Image
                                </label>
                                <input
                                    id="productImage"
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={handleImageChange}
                                />
                                <span className="text-xs text-neutral-400">
                                    {formData.image?.name || "No image selected"}
                                </span>
                                <span className="text-xs text-neutral-600">Maximum size: 5 MB</span>
                            </div>
                            {fieldErrors.image && (
                                <p className="mt-1.5 text-xs text-rose-400">{fieldErrors.image}</p>
                            )}
                            {editingId && (
                                <p className="mt-2 text-xs text-neutral-500">
                                    Leave image unselected to keep the current product image.
                                </p>
                            )}
                        </div>

                        <div className="md:col-span-2">
                            <label className="mb-2 block text-sm text-neutral-300">Description</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Enter product description"
                                rows="4"
                                className={`w-full resize-none rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${fieldErrors.description ? "border-rose-500 focus:border-rose-400" : "border-neutral-700"}`}
                            />
                            {fieldErrors.description && (
                                <p className="mt-1 text-xs text-rose-400">{fieldErrors.description}</p>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {editingId ? <FiEdit2 /> : <FiPlus />}
                            {saving
                                ? "Please wait..."
                                : editingId
                                    ? "Update Product"
                                    : "Add Product"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="rounded-lg bg-neutral-800 px-6 py-3 font-medium text-neutral-200 transition hover:bg-neutral-700"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </section>

            {/* Product list, search and pagination */}
            <section>
                <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-white">All Products</h2>
                        <p className="mt-1 text-sm text-neutral-500">
                            Showing {startItem}–{endItem} of {totalProducts} products
                            {selectedCategory ? ` in "${selectedCategory}"` : ""}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="relative w-full sm:w-72">
                            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                            <input
                                type="search"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                placeholder="Search name or category..."
                                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-neutral-500 focus:border-amber-500"
                            />
                        </div>

                        <div className="relative w-full sm:w-52">
                            <FiFilter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
                            <select
                                value={selectedCategory}
                                onChange={(e) => handleCategoryFilterChange(e.target.value)}
                                aria-label="Filter by category"
                                className="w-full cursor-pointer appearance-none rounded-lg border border-neutral-700 bg-neutral-900 py-2.5 pl-10 pr-8 text-sm text-white outline-none transition focus:border-amber-500"
                            >
                                <option value="">All Categories</option>
                                {existingCategories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {(searchInput || selectedCategory) && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2.5 text-sm font-medium text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400"
                            >
                                <FiX size={15} /> Clear
                            </button>
                        )}
                    </div>
                </div>

                {existingCategories.length > 0 && (
                    <div className="mb-5 flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleCategoryFilterChange("")}
                            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                                !selectedCategory
                                    ? "border-amber-500 bg-amber-500 text-neutral-950"
                                    : "border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-amber-500/50 hover:text-amber-300"
                            }`}
                        >
                            All
                        </button>
                        {existingCategories.map((category) => {
                            const active =
                                normalizeCategoryKey(selectedCategory) ===
                                normalizeCategoryKey(category);
                            return (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => handleCategoryFilterChange(category)}
                                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                                        active
                                            ? "border-amber-500 bg-amber-500 text-neutral-950"
                                            : "border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-amber-500/50 hover:text-amber-300"
                                    }`}
                                >
                                    {category}
                                </button>
                            );
                        })}
                    </div>
                )}

                {loading ? (
                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-10 text-center text-neutral-400">
                        Loading products...
                    </div>
                ) : products.length === 0 ? (
                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-10 text-center">
                        <FiPackage className="mx-auto mb-3 text-3xl text-neutral-600" />
                        <p className="font-medium text-neutral-300">No products found.</p>
                        <p className="mt-1 text-sm text-neutral-500">
                            {searchTerm || selectedCategory
                                ? "Try adjusting your search or category filter."
                                : "Add your first product using the form above."}
                        </p>
                        {(searchTerm || selectedCategory) && (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-400 transition hover:bg-amber-500 hover:text-neutral-950"
                            >
                                <FiX size={14} /> Reset Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-neutral-800 bg-neutral-900">
                        <table className="w-full min-w-[760px] text-left">
                            <thead className="bg-neutral-800 text-sm text-neutral-300">
                                <tr>
                                    <th className="p-4 font-medium">Product</th>
                                    <th className="p-4 font-medium">Category</th>
                                    <th className="p-4 font-medium">Price</th>
                                    <th className="p-4 font-medium">Stock</th>
                                    <th className="p-4 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr
                                        key={product._id}
                                        onClick={() => navigate(`/admin/product/${product._id}`)}
                                        className="group cursor-pointer border-t border-neutral-800 transition hover:bg-neutral-800/40"
                                    >
                                        <td className="p-4">
                                            <div className="flex min-w-52 items-center gap-3">
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="h-14 w-14 rounded-lg border border-neutral-700 object-cover transition group-hover:border-amber-500/50"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none";
                                                    }}
                                                />
                                                <div>
                                                    <p className="font-medium text-white transition group-hover:text-amber-400">
                                                        {product.name}
                                                    </p>
                                                    <p className="mt-1 text-xs text-neutral-500">
                                                        ID: {product._id}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4 text-neutral-300">{product.category}</td>
                                        <td className="p-4 font-semibold text-amber-400">
                                            ₹{Number(product.price).toLocaleString("en-IN")}
                                        </td>
                                        <td className="p-4 text-neutral-300">{product.stock ?? 0}</td>
                                        <td className="p-4" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    to={`/admin/product/${product._id}`}
                                                    title="View Product"
                                                    className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400 transition hover:bg-emerald-500 hover:text-white"
                                                >
                                                    <FiEye size={17} />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(product)}
                                                    title="Edit Product"
                                                    className="rounded-lg bg-sky-500/10 p-2 text-sky-400 transition hover:bg-sky-500 hover:text-white"
                                                >
                                                    <FiEdit2 size={17} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(product._id)}
                                                    title="Delete Product"
                                                    className="rounded-lg bg-rose-500/10 p-2 text-rose-400 transition hover:bg-rose-500 hover:text-white"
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

                {/* Pagination controls */}
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-neutral-500">
                        Page {currentPage} of {totalPages}
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 1 || loading}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <FiChevronLeft /> Previous
                        </button>

                        <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm font-semibold text-amber-400">
                            {currentPage}
                        </span>

                        <button
                            type="button"
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage >= totalPages || loading}
                            className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-300 transition hover:border-amber-500/50 hover:text-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next <FiChevronRight />
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default AdminProducts;
