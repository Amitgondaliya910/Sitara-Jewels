import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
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
import {
    buildProductsQueryKey,
    deleteAdminProduct,
    fetchAdminProducts,
} from "../../store/adminProductsSlice";

const PAGE_LIMIT = 10;

function AdminProducts() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const {
        cache,
        categories: allCategories,
        inFlightKey,
        loading,
        isRefreshing,
        deletingId,
        error: reduxError,
    } = useSelector((state) => state.adminProducts);

    const [message, setMessage] = useState(() => location.state?.message || "");
    const [actionError, setActionError] = useState("");

    // Search input is debounced before calling the API.
    const [searchInput, setSearchInput] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");

    // Server-side pagination state.
    const [currentPage, setCurrentPage] = useState(1);

    const queryKey = buildProductsQueryKey({
        page: currentPage,
        limit: PAGE_LIMIT,
        search: searchTerm,
        category: selectedCategory,
    });
    const cachedEntry = cache[queryKey];
    const hasCachedData = Boolean(cachedEntry);
    const products = cachedEntry?.items ?? [];
    const totalProducts = cachedEntry?.totalProducts ?? 0;
    const totalPages = cachedEntry?.totalPages ?? 1;

    const isInitialLoading =
        !hasCachedData && (loading || inFlightKey === queryKey);
    const isBusy = isInitialLoading || isRefreshing;
    const error = actionError || reduxError;

    // Clear one-time flash message from navigation state.
    useEffect(() => {
        if (location.state?.message) {
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.pathname, location.state, navigate]);

    // Debounce search so an API request is not sent on every keystroke.
    useEffect(() => {
        const timer = setTimeout(() => {
            setCurrentPage(1);
            setSearchTerm(searchInput.trim());
        }, 350);

        return () => clearTimeout(timer);
    }, [searchInput]);

    // Fetch via Redux Toolkit (fresh cache hit skips API call; stale cache uses SWR).
    useEffect(() => {
        let active = true;
        dispatch(
            fetchAdminProducts({
                page: currentPage,
                limit: PAGE_LIMIT,
                search: searchTerm,
                category: selectedCategory,
            })
        ).then((action) => {
            if (
                active &&
                fetchAdminProducts.fulfilled.match(action) &&
                action.payload.currentPage !== currentPage
            ) {
                setCurrentPage(action.payload.currentPage);
            }
        });

        return () => {
            active = false;
        };
    }, [dispatch, currentPage, searchTerm, selectedCategory]);

    const existingCategories =
        allCategories.length > 0 ? allCategories : getUniqueCategories(products);

    // DELETE product via Redux thunk and revalidate current view in the background.
    const handleDelete = async (id) => {
        const confirmed = window.confirm("Are you sure you want to delete this product?");
        if (!confirmed) return;

        try {
            setMessage("");
            setActionError("");

            const result = await dispatch(deleteAdminProduct(id)).unwrap();
            setMessage(result.message || "Product deleted successfully");

            const refreshAction = await dispatch(
                fetchAdminProducts({
                    page: currentPage,
                    limit: PAGE_LIMIT,
                    search: searchTerm,
                    category: selectedCategory,
                    force: true,
                })
            );
            if (
                fetchAdminProducts.fulfilled.match(refreshAction) &&
                refreshAction.payload.currentPage !== currentPage
            ) {
                setCurrentPage(refreshAction.payload.currentPage);
            }
        } catch (deleteError) {
            setActionError(deleteError?.message || "Unable to delete product");
        }
    };

    const handleRefresh = () => {
        setActionError("");
        dispatch(
            fetchAdminProducts({
                page: currentPage,
                limit: PAGE_LIMIT,
                search: searchTerm,
                category: selectedCategory,
                force: true,
            })
        ).then((action) => {
            if (
                fetchAdminProducts.fulfilled.match(action) &&
                action.payload.currentPage !== currentPage
            ) {
                setCurrentPage(action.payload.currentPage);
            }
        });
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

                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        to="/admin/products/add"
                        className="no-underline inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400"
                    >
                        <FiPlus />
                        Add Product
                    </Link>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isBusy}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:border-amber-500/50 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FiRefreshCw className={isBusy ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>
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

            {/* Product list, search and pagination */}
            <section>
                <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h2 className="text-xl font-semibold text-white">All Products</h2>
                            {isRefreshing && hasCachedData && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                                    <FiRefreshCw size={11} className="animate-spin" />
                                    Updating...
                                </span>
                            )}
                        </div>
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

                {isInitialLoading ? (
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
                                : "Add your first product to start building your jewellery collection."}
                        </p>
                        {searchTerm || selectedCategory ? (
                            <button
                                type="button"
                                onClick={handleClearFilters}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-400 transition hover:bg-amber-500 hover:text-neutral-950"
                            >
                                <FiX size={14} /> Reset Filters
                            </button>
                        ) : (
                            <Link
                                to="/admin/products/add"
                                className="no-underline mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-400"
                            >
                                <FiPlus size={14} /> Add Product
                            </Link>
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
                                                <Link
                                                    to={`/admin/products/edit/${product._id}`}
                                                    state={{ product }}
                                                    title="Edit Product"
                                                    className="rounded-lg bg-sky-500/10 p-2 text-sky-400 transition hover:bg-sky-500 hover:text-white"
                                                >
                                                    <FiEdit2 size={17} />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(product._id)}
                                                    disabled={deletingId === product._id}
                                                    title="Delete Product"
                                                    className="cursor-pointer rounded-lg bg-rose-500/10 p-2 text-rose-400 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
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
                            disabled={currentPage === 1 || isInitialLoading}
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
                            disabled={currentPage >= totalPages || isInitialLoading}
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
