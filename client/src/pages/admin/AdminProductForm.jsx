import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    FiArrowLeft,
    FiEdit2,
    FiPackage,
    FiPlus,
} from "react-icons/fi";
import { normalizeCategoryKey } from "../../utils/category";
import getProductSchema from "../../validations/productSchema";
import { extractYupErrors } from "../../utils/validation";
import {
    createAdminProduct,
    fetchAdminProducts,
    selectCachedProductById,
    updateAdminProduct,
} from "../../store/adminProductsSlice";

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
    stock: "",
};

function AdminProductForm() {
    const { id } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const isEditMode = Boolean(id);
    const cachedProduct = useSelector((state) =>
        isEditMode ? selectCachedProductById(state, id) : null
    );
    const allCategories = useSelector(
        (state) => state.adminProducts.categories
    );
    const saving = useSelector((state) => state.adminProducts.saving);

    const routePrefill =
        isEditMode && location.state?.product?._id === id
            ? location.state.product
            : null;
    const prefillProduct = routePrefill || cachedProduct;

    const [formData, setFormData] = useState(() =>
        prefillProduct
            ? {
                  name: prefillProduct.name || "",
                  description: prefillProduct.description || "",
                  price: prefillProduct.price ?? "",
                  category: prefillProduct.category || "",
                  image: null,
                  stock: prefillProduct.stock ?? 0,
              }
            : initialForm
    );
    const [existingImage, setExistingImage] = useState(
        () => prefillProduct?.image || ""
    );
    const [previewUrl, setPreviewUrl] = useState("");
    const [loadingProduct, setLoadingProduct] = useState(
        () => Boolean(isEditMode && !prefillProduct)
    );
    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");

    const imageInputRef = useRef(null);
    const previewUrlRef = useRef("");
    const hasPrefillRef = useRef(Boolean(prefillProduct));

    // Revoke any created object URL when component unmounts
    useEffect(() => {
        return () => {
            if (previewUrlRef.current) {
                URL.revokeObjectURL(previewUrlRef.current);
                previewUrlRef.current = "";
            }
        };
    }, []);

    // Warm categories from Redux cache (only fetches if store has none yet)
    useEffect(() => {
        if (allCategories.length === 0) {
            dispatch(fetchAdminProducts({ page: 1, limit: 10 }));
        }
    }, [dispatch, allCategories.length]);

    // Fetch fresh product details in edit mode (also handles direct URL reload)
    useEffect(() => {
        if (!isEditMode) return undefined;

        const controller = new AbortController();

        const fetchProduct = async () => {
            try {
                const response = await fetch(`${API_URL}/${id}`, {
                    signal: controller.signal,
                });
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch product details"
                    );
                }

                if (!data.product) {
                    throw new Error("Product not found.");
                }

                setFormData({
                    name: data.product.name || "",
                    description: data.product.description || "",
                    price: data.product.price ?? "",
                    category: data.product.category || "",
                    image: null,
                    stock: data.product.stock ?? 0,
                });
                setExistingImage(data.product.image || "");
                setLoadError("");
            } catch (fetchError) {
                if (fetchError.name !== "AbortError") {
                    const message =
                        fetchError.message || "Unable to load product details";
                    if (!hasPrefillRef.current) {
                        setLoadError(message);
                    } else {
                        setError(message);
                    }
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingProduct(false);
                }
            }
        };

        fetchProduct();

        return () => controller.abort();
    }, [id, isEditMode]);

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

        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = "";
        }

        if (file && file.type?.startsWith("image/")) {
            const nextUrl = URL.createObjectURL(file);
            previewUrlRef.current = nextUrl;
            setPreviewUrl(nextUrl);
        } else {
            setPreviewUrl("");
        }

        setFormData((previous) => ({
            ...previous,
            image: file,
        }));
        if (fieldErrors.image) {
            setFieldErrors((prev) => ({ ...prev, image: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setFieldErrors({});

        let validatedData;
        try {
            validatedData = await getProductSchema(isEditMode).validate(
                formData,
                {
                    abortEarly: false,
                }
            );
        } catch (validationError) {
            setFieldErrors(extractYupErrors(validationError));
            return;
        }

        try {
            const actionResult = isEditMode
                ? await dispatch(
                      updateAdminProduct({ id, data: validatedData })
                  ).unwrap()
                : await dispatch(createAdminProduct(validatedData)).unwrap();

            navigate("/admin/products", {
                replace: true,
                state: {
                    message:
                        actionResult.message ||
                        (isEditMode
                            ? "Product updated successfully"
                            : "Product added successfully"),
                },
            });
        } catch (submitError) {
            if (
                submitError?.fieldErrors &&
                Object.keys(submitError.fieldErrors).length > 0
            ) {
                setFieldErrors(submitError.fieldErrors);
                return;
            }
            setError(submitError?.message || "Unable to save product");
        }
    };

    const activePreview = previewUrl || (isEditMode ? existingImage : "");

    return (
        <div className="text-white">
            <Helmet>
                <title>
                    {isEditMode ? "Edit Product" : "Add Product"} | Sitara
                    Jewels
                </title>
            </Helmet>

            {/* Page heading */}
            <div className="mb-8">
                <Link
                    to="/admin/products"
                    className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-amber-400 no-underline transition hover:text-amber-300"
                >
                    <FiArrowLeft /> Back to Products
                </Link>
                <h1 className="text-2xl font-bold text-white md:text-3xl">
                    {isEditMode ? "Edit Product" : "Add New Product"}
                </h1>
                <p className="mt-1.5 text-sm text-neutral-400 md:text-base">
                    {isEditMode
                        ? "Update jewellery product details, pricing, stock, or image."
                        : "Add a new jewellery item to your Sitara Jewels catalogue."}
                </p>
            </div>

            {loadingProduct ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-12 text-center text-neutral-400">
                    Loading product details...
                </div>
            ) : loadError ? (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
                    <FiPackage className="mx-auto mb-3 text-3xl text-rose-400" />
                    <p className="font-medium text-rose-400">{loadError}</p>
                    <Link
                        to="/admin/products"
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-neutral-950 no-underline transition hover:bg-amber-400"
                    >
                        <FiArrowLeft /> Return to Products
                    </Link>
                </div>
            ) : (
                <>
                    {error && (
                        <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-400">
                            {error}
                        </div>
                    )}

                    <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-7">
                        <div className="mb-6">
                            <h2 className="text-xl font-semibold text-white">
                                Product Information
                            </h2>
                            <p className="mt-1 text-xs text-neutral-500">
                                Fields marked with * are required.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} noValidate>
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Product Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Enter product name"
                                        className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${
                                            fieldErrors.name
                                                ? "border-rose-500 focus:border-rose-400"
                                                : "border-neutral-700"
                                        }`}
                                    />
                                    {fieldErrors.name && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Price (₹) *
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        placeholder="Enter price"
                                        className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${
                                            fieldErrors.price
                                                ? "border-rose-500 focus:border-rose-400"
                                                : "border-neutral-700"
                                        }`}
                                    />
                                    {fieldErrors.price && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors.price}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Category *
                                    </label>
                                    <input
                                        type="text"
                                        name="category"
                                        list="existing-categories"
                                        value={formData.category}
                                        onChange={handleChange}
                                        placeholder="e.g. Rings, Necklaces"
                                        className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${
                                            fieldErrors.category
                                                ? "border-rose-500 focus:border-rose-400"
                                                : "border-neutral-700"
                                        }`}
                                    />
                                    {fieldErrors.category && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors.category}
                                        </p>
                                    )}
                                    <datalist id="existing-categories">
                                        {allCategories.map((category) => (
                                            <option
                                                key={category}
                                                value={category}
                                            />
                                        ))}
                                    </datalist>
                                    {allCategories.length > 0 && (
                                        <div className="mt-2.5 flex flex-wrap gap-2">
                                            {allCategories.map((category) => {
                                                const selected =
                                                    normalizeCategoryKey(
                                                        formData.category
                                                    ) ===
                                                    normalizeCategoryKey(
                                                        category
                                                    );
                                                return (
                                                    <button
                                                        key={category}
                                                        type="button"
                                                        onClick={() => {
                                                            setFormData(
                                                                (previous) => ({
                                                                    ...previous,
                                                                    category,
                                                                })
                                                            );
                                                            if (
                                                                fieldErrors.category
                                                            ) {
                                                                setFieldErrors(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        category:
                                                                            "",
                                                                    })
                                                                );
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
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Stock
                                    </label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleChange}
                                        placeholder="Enter stock quantity"
                                        className={`w-full rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${
                                            fieldErrors.stock
                                                ? "border-rose-500 focus:border-rose-400"
                                                : "border-neutral-700"
                                        }`}
                                    />
                                    {fieldErrors.stock && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors.stock}
                                        </p>
                                    )}
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Product Image{" "}
                                        {isEditMode ? "(optional)" : "*"}
                                    </label>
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
                                            {formData.image?.name ||
                                                "No image selected"}
                                        </span>
                                        <span className="text-xs text-neutral-600">
                                            Maximum size: 5 MB
                                        </span>
                                    </div>
                                    {fieldErrors.image && (
                                        <p className="mt-1.5 text-xs text-rose-400">
                                            {fieldErrors.image}
                                        </p>
                                    )}
                                    {isEditMode && (
                                        <p className="mt-2 text-xs text-neutral-500">
                                            Leave image unselected to keep the
                                            current product image.
                                        </p>
                                    )}
                                    {activePreview && (
                                        <div className="mt-4 inline-flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-2.5">
                                            <img
                                                src={activePreview}
                                                alt="Product preview"
                                                className="h-20 w-20 rounded-lg border border-neutral-700 object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.style.display =
                                                        "none";
                                                }}
                                            />
                                            <div className="pr-2 text-xs">
                                                <p className="font-medium text-neutral-200">
                                                    {previewUrl
                                                        ? "New Image Preview"
                                                        : "Current Image"}
                                                </p>
                                                <p className="mt-0.5 text-neutral-500">
                                                    {previewUrl
                                                        ? formData.image?.name
                                                        : "Uploaded product photo"}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="md:col-span-2">
                                    <label className="mb-2 block text-sm text-neutral-300">
                                        Description
                                    </label>
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        placeholder="Enter product description"
                                        rows="4"
                                        className={`w-full resize-none rounded-lg border bg-neutral-950 px-4 py-3 text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-500 ${
                                            fieldErrors.description
                                                ? "border-rose-500 focus:border-rose-400"
                                                : "border-neutral-700"
                                        }`}
                                    />
                                    {fieldErrors.description && (
                                        <p className="mt-1 text-xs text-rose-400">
                                            {fieldErrors.description}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-6 flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 font-semibold text-neutral-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isEditMode ? <FiEdit2 /> : <FiPlus />}
                                    {saving
                                        ? "Please wait..."
                                        : isEditMode
                                            ? "Update Product"
                                            : "Add Product"}
                                </button>

                                <Link
                                    to="/admin/products"
                                    className="inline-flex items-center justify-center rounded-lg bg-neutral-800 px-6 py-3 font-medium text-neutral-200 no-underline transition hover:bg-neutral-700"
                                >
                                    Cancel
                                </Link>
                            </div>
                        </form>
                    </section>
                </>
            )}
        </div>
    );
}

export default AdminProductForm;
