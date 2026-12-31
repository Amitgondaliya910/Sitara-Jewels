import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getUniqueCategories, normalizeCategoryKey } from "../utils/category";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/products`;
const CACHE_TTL_MS = 60 * 1000;

export const buildProductsQueryKey = ({
    page = 1,
    limit = 10,
    search = "",
    category = "",
} = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.max(1, Number(limit) || 10);
    const normalizedSearch = String(search ?? "").trim().toLowerCase();
    const normalizedCategory = normalizeCategoryKey(category);
    return `page=${safePage}&limit=${safeLimit}&search=${normalizedSearch}&category=${normalizedCategory}`;
};

export const selectCachedProductById = (state, id) => {
    if (!id) return null;
    const cache = state.adminProducts?.cache || {};
    for (const entry of Object.values(cache)) {
        const match = entry?.items?.find((item) => item?._id === id);
        if (match) return match;
    }
    return null;
};

const buildProductFormData = (data) => {
    if (data instanceof FormData) return data;

    const payload = new FormData();
    payload.append("name", data.name ?? "");
    payload.append("description", data.description || "");
    payload.append("price", data.price ?? "");
    payload.append("category", data.category ?? "");
    payload.append("stock", data.stock ?? 0);

    if (data.image) {
        payload.append("image", data.image);
    }

    return payload;
};

const markAllCacheEntriesStale = (cache) => {
    for (const entry of Object.values(cache)) {
        if (entry) {
            entry.fetchedAt = 0;
        }
    }
};

export const fetchAdminProducts = createAsyncThunk(
    "adminProducts/fetchProducts",
    async (
        { page = 1, limit = 10, search = "", category = "" } = {},
        { rejectWithValue }
    ) => {
        const safePage = Math.max(1, Number(page) || 1);
        const safeLimit = Math.max(1, Number(limit) || 10);
        const trimmedSearch = String(search ?? "").trim();
        const trimmedCategory = String(category ?? "").trim();
        const queryKey = buildProductsQueryKey({
            page: safePage,
            limit: safeLimit,
            search: trimmedSearch,
            category: trimmedCategory,
        });

        try {
            const query = new URLSearchParams({
                page: String(safePage),
                limit: String(safeLimit),
            });

            if (trimmedSearch) {
                query.set("search", trimmedSearch);
            }
            if (trimmedCategory) {
                query.set("category", trimmedCategory);
            }

            const response = await fetch(`${API_URL}?${query.toString()}`);
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    message: data.message || "Failed to fetch products",
                    status: response.status,
                });
            }

            const fetchedProducts = Array.isArray(data.products)
                ? data.products
                : [];
            const hasServerPagination = typeof data.totalProducts === "number";
            const isUnfiltered = !trimmedSearch && !trimmedCategory;

            let categories = [];
            if (Array.isArray(data.categories)) {
                categories = getUniqueCategories(
                    data.categories.map((cat) => ({ category: cat }))
                );
            } else if (isUnfiltered) {
                categories = getUniqueCategories(fetchedProducts);
            }

            if (hasServerPagination) {
                const totalProducts = Number(data.totalProducts);
                const totalPages = Math.max(1, Number(data.totalPages) || 1);
                const currentPage = Math.min(safePage, totalPages);

                return {
                    queryKey,
                    items: fetchedProducts,
                    totalProducts,
                    totalPages,
                    currentPage,
                    categories,
                    hasServerCategories: Array.isArray(data.categories),
                    isUnfiltered,
                    fetchedAt: Date.now(),
                };
            }

            // Fallback client-side filtering & pagination if backend omits pagination metadata
            const searchLower = trimmedSearch.toLowerCase();
            const categoryKey = normalizeCategoryKey(trimmedCategory);

            const filtered = fetchedProducts.filter((item) => {
                const matchesCategory =
                    !categoryKey ||
                    normalizeCategoryKey(item.category) === categoryKey;
                const matchesSearch =
                    !searchLower ||
                    String(item.name || "")
                        .toLowerCase()
                        .includes(searchLower) ||
                    String(item.category || "")
                        .toLowerCase()
                        .includes(searchLower) ||
                    String(item.description || "")
                        .toLowerCase()
                        .includes(searchLower);
                return matchesCategory && matchesSearch;
            });

            const totalProducts = filtered.length;
            const totalPages = Math.max(
                1,
                Math.ceil(totalProducts / safeLimit)
            );
            const currentPage = Math.min(safePage, totalPages);
            const startIndex = (currentPage - 1) * safeLimit;

            return {
                queryKey,
                items: filtered.slice(startIndex, startIndex + safeLimit),
                totalProducts,
                totalPages,
                currentPage,
                categories,
                hasServerCategories: Array.isArray(data.categories),
                isUnfiltered,
                fetchedAt: Date.now(),
            };
        } catch (error) {
            return rejectWithValue({
                message: error.message || "Unable to load products",
                status: null,
            });
        }
    },
    {
        condition: (args = {}, { getState }) => {
            const {
                page = 1,
                limit = 10,
                search = "",
                category = "",
                force = false,
            } = args;
            const slice = getState().adminProducts;
            if (!slice) return true;

            const queryKey = buildProductsQueryKey({
                page,
                limit,
                search,
                category,
            });

            // Deduplicate identical concurrent requests (e.g., StrictMode double mounts)
            if (slice.inFlightKey === queryKey) {
                return false;
            }

            // Manual refresh or post-mutation revalidation always fetches
            if (force) {
                return true;
            }

            const cached = slice.cache[queryKey];
            if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
                // Fresh cache hit — skip network call
                return false;
            }

            // Cache miss or stale (> TTL) -> fetch (SWR if cached exists)
            return true;
        },
    }
);

export const createAdminProduct = createAsyncThunk(
    "adminProducts/createProduct",
    async (formDataOrValues, { rejectWithValue }) => {
        try {
            const payload = buildProductFormData(formDataOrValues);
            const response = await fetch(API_URL, {
                method: "POST",
                body: payload,
            });
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    message: data.message || "Product operation failed",
                    fieldErrors: data.fieldErrors || null,
                    status: response.status,
                });
            }

            return {
                product: data.product || null,
                message: data.message || "Product added successfully",
            };
        } catch (error) {
            return rejectWithValue({
                message: error.message || "Unable to save product",
                fieldErrors: null,
                status: null,
            });
        }
    }
);

export const updateAdminProduct = createAsyncThunk(
    "adminProducts/updateProduct",
    async ({ id, data: formDataOrValues }, { rejectWithValue }) => {
        try {
            const payload = buildProductFormData(formDataOrValues);
            const response = await fetch(`${API_URL}/${id}`, {
                method: "PUT",
                body: payload,
            });
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    message: data.message || "Product operation failed",
                    fieldErrors: data.fieldErrors || null,
                    status: response.status,
                });
            }

            return {
                product: data.product || null,
                message: data.message || "Product updated successfully",
            };
        } catch (error) {
            return rejectWithValue({
                message: error.message || "Unable to save product",
                fieldErrors: null,
                status: null,
            });
        }
    }
);

export const deleteAdminProduct = createAsyncThunk(
    "adminProducts/deleteProduct",
    async (id, { rejectWithValue }) => {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE",
            });
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    message: data.message || "Failed to delete product",
                    status: response.status,
                });
            }

            return {
                id,
                message: data.message || "Product deleted successfully",
            };
        } catch (error) {
            return rejectWithValue({
                message: error.message || "Unable to delete product",
                status: null,
            });
        }
    }
);

const initialState = {
    cache: {},
    categories: [],
    totalCatalogueProducts: null,
    inFlightKey: null,
    loading: false,
    isRefreshing: false,
    saving: false,
    deletingId: null,
    error: "",
};

const adminProductsSlice = createSlice({
    name: "adminProducts",
    initialState,
    reducers: {
        invalidateAdminProductsCache: (state) => {
            markAllCacheEntriesStale(state.cache);
        },
        resetAdminProducts: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Fetch products (cache + SWR)
            .addCase(fetchAdminProducts.pending, (state, action) => {
                const queryKey = buildProductsQueryKey(action.meta.arg);
                state.inFlightKey = queryKey;
                state.error = "";

                if (state.cache[queryKey]) {
                    state.isRefreshing = true;
                    state.loading = false;
                } else {
                    state.loading = true;
                    state.isRefreshing = false;
                }
            })
            .addCase(fetchAdminProducts.fulfilled, (state, action) => {
                const {
                    queryKey,
                    items,
                    totalProducts,
                    totalPages,
                    currentPage,
                    categories,
                    hasServerCategories,
                    isUnfiltered,
                    fetchedAt,
                } = action.payload;

                state.inFlightKey = null;
                state.loading = false;
                state.isRefreshing = false;
                state.error = "";

                state.cache[queryKey] = {
                    items,
                    totalProducts,
                    totalPages,
                    currentPage,
                    fetchedAt,
                };

                if (hasServerCategories || isUnfiltered) {
                    state.categories = categories;
                }

                if (isUnfiltered) {
                    state.totalCatalogueProducts = totalProducts;
                }
            })
            .addCase(fetchAdminProducts.rejected, (state, action) => {
                state.inFlightKey = null;
                state.loading = false;
                state.isRefreshing = false;
                state.error =
                    action.payload?.message ||
                    action.error?.message ||
                    "Unable to load products";
            })

            // Create product
            .addCase(createAdminProduct.pending, (state) => {
                state.saving = true;
                state.error = "";
            })
            .addCase(createAdminProduct.fulfilled, (state, action) => {
                state.saving = false;
                const { product } = action.payload;

                markAllCacheEntriesStale(state.cache);

                if (product) {
                    const defaultKey = buildProductsQueryKey({
                        page: 1,
                        limit: 10,
                        search: "",
                        category: "",
                    });
                    const defaultEntry = state.cache[defaultKey];
                    if (defaultEntry) {
                        const filtered = defaultEntry.items.filter(
                            (item) => item._id !== product._id
                        );
                        defaultEntry.items = [product, ...filtered].slice(
                            0,
                            10
                        );
                        defaultEntry.totalProducts += 1;
                        defaultEntry.totalPages = Math.max(
                            1,
                            Math.ceil(defaultEntry.totalProducts / 10)
                        );
                    }

                    if (product.category) {
                        state.categories = getUniqueCategories([
                            ...state.categories.map((cat) => ({
                                category: cat,
                            })),
                            { category: product.category },
                        ]);
                    }
                }

                if (state.totalCatalogueProducts !== null) {
                    state.totalCatalogueProducts += 1;
                }
            })
            .addCase(createAdminProduct.rejected, (state) => {
                state.saving = false;
            })

            // Update product
            .addCase(updateAdminProduct.pending, (state) => {
                state.saving = true;
                state.error = "";
            })
            .addCase(updateAdminProduct.fulfilled, (state, action) => {
                state.saving = false;
                const { product } = action.payload;

                if (product?._id) {
                    for (const entry of Object.values(state.cache)) {
                        if (!entry?.items) continue;
                        const index = entry.items.findIndex(
                            (item) => item._id === product._id
                        );
                        if (index !== -1) {
                            entry.items[index] = product;
                        }
                    }

                    if (product.category) {
                        state.categories = getUniqueCategories([
                            ...state.categories.map((cat) => ({
                                category: cat,
                            })),
                            { category: product.category },
                        ]);
                    }
                }

                markAllCacheEntriesStale(state.cache);
            })
            .addCase(updateAdminProduct.rejected, (state) => {
                state.saving = false;
            })

            // Delete product
            .addCase(deleteAdminProduct.pending, (state, action) => {
                state.deletingId = action.meta.arg;
                state.error = "";
            })
            .addCase(deleteAdminProduct.fulfilled, (state, action) => {
                state.deletingId = null;
                const deletedId = action.payload.id;

                for (const entry of Object.values(state.cache)) {
                    if (!entry?.items) continue;
                    const beforeLen = entry.items.length;
                    entry.items = entry.items.filter(
                        (item) => item._id !== deletedId
                    );
                    if (entry.items.length < beforeLen) {
                        entry.totalProducts = Math.max(
                            0,
                            entry.totalProducts - 1
                        );
                    }
                }

                if (state.totalCatalogueProducts !== null) {
                    state.totalCatalogueProducts = Math.max(
                        0,
                        state.totalCatalogueProducts - 1
                    );
                }

                markAllCacheEntriesStale(state.cache);
            })
            .addCase(deleteAdminProduct.rejected, (state) => {
                state.deletingId = null;
            });
    },
});

export const { invalidateAdminProductsCache, resetAdminProducts } =
    adminProductsSlice.actions;

export default adminProductsSlice.reducer;
