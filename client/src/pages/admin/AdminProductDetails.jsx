import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
    FiArrowLeft,
    FiCalendar,
    FiClock,
    FiPackage,
    FiRefreshCw,
    FiTag,
    FiBox,
} from "react-icons/fi";
import { selectCachedProductById } from "../../store/adminProductsSlice";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/products`;

const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not available";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};

function InfoItem({ icon, label, value, mono = false }) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-neutral-800/80 bg-neutral-950/60 p-3.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                {icon}
            </span>
            <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-400">{label}</p>
                <p
                    className={`mt-0.5 break-words text-sm font-semibold text-white ${
                        mono ? "font-mono text-xs text-neutral-200" : ""
                    }`}
                >
                    {value ?? "Not available"}
                </p>
            </div>
        </div>
    );
}

function AdminProductDetails() {
    const { id } = useParams();
    const cachedProduct = useSelector((state) =>
        selectCachedProductById(state, id)
    );
    const [product, setProduct] = useState(() => cachedProduct);
    const [loading, setLoading] = useState(() => !cachedProduct);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState("");
    const hasCachedRef = useRef(Boolean(cachedProduct));

    const fetchProduct = useCallback(async (signal, hasExisting = false) => {
        try {
            if (hasExisting) {
                setIsRefreshing(true);
            } else {
                setLoading(true);
            }
            setError("");

            const response = await fetch(`${API_URL}/${id}`, {
                signal,
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch product details");
            }

            setProduct(data.product || null);
            hasCachedRef.current = Boolean(data.product);
            if (!data.product) {
                setError("Product not found.");
            }
        } catch (fetchError) {
            if (fetchError.name !== "AbortError") {
                if (!hasExisting) {
                    setError(fetchError.message || "Unable to load product details");
                    setProduct(null);
                }
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
                setIsRefreshing(false);
            }
        }
    }, [id]);

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) {
                fetchProduct(controller.signal, hasCachedRef.current);
            }
        });

        return () => controller.abort();
    }, [fetchProduct]);

    return (
        <div className="text-white">
            <Helmet>
                <title>
                    {product?.name ? `${product.name} | Product Details` : "Product Details | Sitara Jewels"}
                </title>
                <meta
                    name="description"
                    content={product?.description || "View product information in Sitara Jewels Admin."}
                />
            </Helmet>

            <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        to="/admin/products"
                        className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-amber-400 transition hover:text-amber-300"
                    >
                        <FiArrowLeft /> Back to Products
                    </Link>
                    <h1 className="text-2xl font-bold text-white md:text-3xl">
                        Product Details
                    </h1>
                    <p className="mt-1.5 text-sm text-neutral-400">
                        Complete information about this jewellery product.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchProduct(undefined, Boolean(product))}
                    disabled={loading || isRefreshing}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:border-amber-500/50 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <FiRefreshCw className={loading || isRefreshing ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-12 text-center text-neutral-400">
                    Loading product details...
                </div>
            ) : error ? (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
                    <p className="font-medium text-rose-400">{error}</p>
                    <Link
                        to="/admin/products"
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                    >
                        <FiArrowLeft /> Return to Products
                    </Link>
                </div>
            ) : product ? (
                <section className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900 shadow-xl">
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,0.85fr)_1.15fr]">
                        {/* Left: Product Image Showcase */}
                        <div className="flex min-h-[320px] items-center justify-center border-b border-neutral-800 bg-neutral-950/80 p-6 sm:p-8 lg:border-b-0 lg:border-r">
                            {product.image ? (
                                <img
                                    src={product.image}
                                    alt={product.name || "Product image"}
                                    className="max-h-[460px] w-full rounded-xl border border-neutral-800/80 bg-neutral-900/40 object-contain p-2"
                                />
                            ) : (
                                <div className="flex h-72 w-full flex-col items-center justify-center rounded-xl border border-dashed border-neutral-700 text-neutral-500">
                                    <FiPackage className="mb-3 text-4xl" />
                                    <span className="text-sm">No product image available</span>
                                </div>
                            )}
                        </div>

                        {/* Right: Unified Product Overview & Metadata */}
                        <div className="flex flex-col justify-between p-6 sm:p-8">
                            <div>
                                <div className="mb-4 flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
                                        <FiTag size={12} />
                                        {product.category || "Uncategorised"}
                                    </span>
                                    <span
                                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                            Number(product.stock) > 0
                                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                                : "border-rose-500/30 bg-rose-500/10 text-rose-400"
                                        }`}
                                    >
                                        {Number(product.stock) > 0
                                            ? `In Stock (${product.stock})`
                                            : "Out of Stock"}
                                    </span>
                                </div>

                                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                                    {product.name || "Unnamed Product"}
                                </h2>

                                <div className="mt-4 flex items-baseline gap-3">
                                    <span className="text-3xl font-bold text-amber-400">
                                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                                    </span>
                                    <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                                        Selling Price
                                    </span>
                                </div>

                                <div className="mt-6 border-t border-neutral-800 pt-5">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                                        Description
                                    </h3>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">
                                        {product.description || "No description added for this product."}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-7 border-t border-neutral-800 pt-6">
                                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                                    Inventory & Record Details
                                </h3>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <InfoItem
                                        icon={<FiBox size={15} />}
                                        label="Available Stock"
                                        value={`${product.stock ?? 0} units`}
                                    />
                                    <InfoItem
                                        icon={<FiPackage size={15} />}
                                        label="Product ID"
                                        value={product._id || id}
                                        mono
                                    />
                                    <InfoItem
                                        icon={<FiCalendar size={15} />}
                                        label="Created Date"
                                        value={formatDate(product.createdAt)}
                                    />
                                    <InfoItem
                                        icon={<FiClock size={15} />}
                                        label="Last Updated"
                                        value={formatDate(product.updatedAt)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            ) : null}
        </div>
    );
}

export default AdminProductDetails;
