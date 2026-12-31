import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getToken } from "../utils/auth";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/orders`;
const CACHE_TTL_MS = 60 * 1000;

export const buildOrdersQueryKey = ({
    page = 1,
    limit = 10,
    search = "",
    status = "All",
} = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.max(1, Number(limit) || 10);
    const normalizedSearch = String(search ?? "").trim().toLowerCase();
    const normalizedStatus = String(status ?? "All").trim();
    return `page=${safePage}&limit=${safeLimit}&search=${normalizedSearch}&status=${normalizedStatus}`;
};

export const selectCachedOrderById = (state, id) => {
    if (!id) return null;
    const cache = state.adminOrders?.cache || {};
    for (const entry of Object.values(cache)) {
        const match = entry?.items?.find((item) => item?._id === id);
        if (match) return match;
    }
    return null;
};

const markAllCacheEntriesStale = (cache) => {
    for (const entry of Object.values(cache)) {
        if (entry) {
            entry.fetchedAt = 0;
        }
    }
};

export const fetchAdminOrders = createAsyncThunk(
    "adminOrders/fetchOrders",
    async (
        { page = 1, limit = 10, search = "", status = "All" } = {},
        { rejectWithValue }
    ) => {
        const safePage = Math.max(1, Number(page) || 1);
        const safeLimit = Math.max(1, Number(limit) || 10);
        const trimmedSearch = String(search ?? "").trim();
        const normalizedStatus = String(status ?? "All").trim();
        const queryKey = buildOrdersQueryKey({
            page: safePage,
            limit: safeLimit,
            search: trimmedSearch,
            status: normalizedStatus,
        });

        try {
            const params = new URLSearchParams({
                page: String(safePage),
                limit: String(safeLimit),
            });
            if (trimmedSearch) params.set("search", trimmedSearch);
            if (normalizedStatus !== "All") {
                params.set("status", normalizedStatus);
            }

            const token = getToken();
            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    status: response.status,
                    message: data.message || "Could not load orders.",
                });
            }

            return {
                queryKey,
                items: Array.isArray(data.orders) ? data.orders : [],
                totalOrders: Number(data.totalOrders ?? 0),
                totalPages: Math.max(1, Number(data.totalPages) || 1),
                currentPage: safePage,
                summary: {
                    total: Number(data.summary?.total ?? 0),
                    pending: Number(data.summary?.pending ?? 0),
                    shipped: Number(data.summary?.shipped ?? 0),
                    delivered: Number(data.summary?.delivered ?? 0),
                },
                fetchedAt: Date.now(),
            };
        } catch (err) {
            return rejectWithValue({
                status: null,
                message:
                    err.message || "Something went wrong while loading orders.",
            });
        }
    },
    {
        condition: (args = {}, { getState }) => {
            const {
                page = 1,
                limit = 10,
                search = "",
                status = "All",
                force = false,
            } = args;
            const slice = getState().adminOrders;
            if (!slice) return true;

            const queryKey = buildOrdersQueryKey({
                page,
                limit,
                search,
                status,
            });

            if (slice.inFlightKey === queryKey) {
                return false;
            }
            if (force) {
                return true;
            }

            const cached = slice.cache[queryKey];
            if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
                return false;
            }

            return true;
        },
    }
);

export const updateAdminOrderStatus = createAsyncThunk(
    "adminOrders/updateOrderStatus",
    async ({ id, status }, { rejectWithValue }) => {
        try {
            const token = getToken();
            const response = await fetch(`${API_URL}/${id}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ status }),
            });
            const data = await response.json();

            if (!response.ok) {
                return rejectWithValue({
                    status: response.status,
                    message: data.message || "Could not update order status.",
                });
            }

            return {
                id,
                status,
                order: data.order || null,
                message:
                    data.message || "Order status updated successfully.",
            };
        } catch (err) {
            return rejectWithValue({
                status: null,
                message: err.message || "Unable to update order status.",
            });
        }
    }
);

const initialState = {
    cache: {},
    summary: {
        total: 0,
        pending: 0,
        shipped: 0,
        delivered: 0,
    },
    hasSummary: false,
    inFlightKey: null,
    loading: false,
    isRefreshing: false,
    updatingId: null,
    error: "",
    errorStatus: null,
};

const adminOrdersSlice = createSlice({
    name: "adminOrders",
    initialState,
    reducers: {
        invalidateAdminOrdersCache: (state) => {
            markAllCacheEntriesStale(state.cache);
        },
        resetAdminOrders: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Fetch orders (cache + SWR)
            .addCase(fetchAdminOrders.pending, (state, action) => {
                const queryKey = buildOrdersQueryKey(action.meta.arg);
                state.inFlightKey = queryKey;
                state.error = "";
                state.errorStatus = null;

                if (state.cache[queryKey]) {
                    state.isRefreshing = true;
                    state.loading = false;
                } else {
                    state.loading = true;
                    state.isRefreshing = false;
                }
            })
            .addCase(fetchAdminOrders.fulfilled, (state, action) => {
                const {
                    queryKey,
                    items,
                    totalOrders,
                    totalPages,
                    currentPage,
                    summary,
                    fetchedAt,
                } = action.payload;

                state.inFlightKey = null;
                state.loading = false;
                state.isRefreshing = false;
                state.error = "";
                state.errorStatus = null;

                state.cache[queryKey] = {
                    items,
                    totalOrders,
                    totalPages,
                    currentPage,
                    fetchedAt,
                };

                state.summary = summary;
                state.hasSummary = true;
            })
            .addCase(fetchAdminOrders.rejected, (state, action) => {
                state.inFlightKey = null;
                state.loading = false;
                state.isRefreshing = false;
                state.error =
                    action.payload?.message ||
                    action.error?.message ||
                    "Something went wrong while loading orders.";
                state.errorStatus = action.payload?.status ?? null;
            })

            // Update order status
            .addCase(updateAdminOrderStatus.pending, (state, action) => {
                state.updatingId = action.meta.arg.id;
                state.error = "";
            })
            .addCase(updateAdminOrderStatus.fulfilled, (state, action) => {
                state.updatingId = null;
                const { id, status, order } = action.payload;

                for (const entry of Object.values(state.cache)) {
                    if (!entry?.items) continue;
                    const index = entry.items.findIndex(
                        (item) => item._id === id
                    );
                    if (index !== -1) {
                        entry.items[index] = order
                            ? { ...entry.items[index], ...order }
                            : { ...entry.items[index], status };
                    }
                }

                markAllCacheEntriesStale(state.cache);
            })
            .addCase(updateAdminOrderStatus.rejected, (state) => {
                state.updatingId = null;
            });
    },
});

export const { invalidateAdminOrdersCache, resetAdminOrders } =
    adminOrdersSlice.actions;

export default adminOrdersSlice.reducer;
