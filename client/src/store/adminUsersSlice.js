import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getToken } from "../utils/auth";

const API_BASE = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_BASE}/api/admin/users`;
const STATS_URL = `${API_BASE}/api/auth/admin/stats`;
const CACHE_TTL_MS = 60 * 1000;

export const buildUsersQueryKey = ({
    page = 1,
    limit = 10,
    search = "",
    status = "all",
} = {}) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.max(1, Number(limit) || 10);
    const normalizedSearch = String(search ?? "").trim().toLowerCase();
    const normalizedStatus = String(status ?? "all").trim().toLowerCase();
    return `page=${safePage}&limit=${safeLimit}&search=${normalizedSearch}&status=${normalizedStatus}`;
};

export const selectCachedUserById = (state, id) => {
    if (!id) return null;
    const cache = state.adminUsers?.cache || {};
    for (const entry of Object.values(cache)) {
        const match = entry?.items?.find((item) => item?._id === id);
        if (match) return match;
    }
    return null;
};

async function readJsonResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        const text = await response.text();
        const err = new Error(
            response.status === 404
                ? "Backend route not found (404). Please restart your backend server in the server folder (Ctrl + C, then npm run dev)."
                : `Server returned a non-JSON response (${response.status}). Check the API URL and backend route. ${text.slice(0, 100)}`
        );
        err.status = response.status;
        throw err;
    }
    const data = await response.json();
    if (!response.ok) {
        const err = new Error(data.message || "Request failed.");
        err.status = response.status;
        throw err;
    }
    return data;
}

const markAllCacheEntriesStale = (cache) => {
    for (const entry of Object.values(cache)) {
        if (entry) {
            entry.fetchedAt = 0;
        }
    }
};

export const fetchAdminUsers = createAsyncThunk(
    "adminUsers/fetchUsers",
    async (
        { page = 1, limit = 10, search = "", status = "all" } = {},
        { rejectWithValue }
    ) => {
        const safePage = Math.max(1, Number(page) || 1);
        const safeLimit = Math.max(1, Number(limit) || 10);
        const trimmedSearch = String(search ?? "").trim();
        const normalizedStatus = String(status ?? "all").trim();
        const queryKey = buildUsersQueryKey({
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
            if (normalizedStatus !== "all") {
                params.set("status", normalizedStatus);
            }

            const token = getToken();
            const response = await fetch(`${API_URL}?${params.toString()}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await readJsonResponse(response);

            const fetchedUsers = Array.isArray(data.users) ? data.users : [];
            const serverTotal = Number(data.totalUsers ?? data.total ?? 0);
            const hasServerStatusCounts =
                data.activeCustomers !== undefined ||
                data.inactiveCustomers !== undefined;
            const fallbackActive = fetchedUsers.filter(
                (u) => u.isActive !== false
            ).length;
            const fallbackInactive = fetchedUsers.filter(
                (u) => u.isActive === false
            ).length;

            const totalPages = Math.max(1, Number(data.totalPages) || 1);
            const currentPage = Number(data.currentPage ?? data.page) || safePage;

            return {
                queryKey,
                items: fetchedUsers,
                totalUsers: serverTotal,
                totalPages,
                currentPage,
                summary: {
                    total: Number(data.totalCustomers ?? serverTotal),
                    active: hasServerStatusCounts
                        ? Number(data.activeCustomers ?? 0)
                        : fallbackActive,
                    inactive: hasServerStatusCounts
                        ? Number(data.inactiveCustomers ?? 0)
                        : fallbackInactive,
                },
                fetchedAt: Date.now(),
            };
        } catch (err) {
            return rejectWithValue({
                status: err.status ?? null,
                message:
                    err.message ||
                    "Something went wrong while loading customers.",
            });
        }
    },
    {
        condition: (args = {}, { getState }) => {
            const {
                page = 1,
                limit = 10,
                search = "",
                status = "all",
                force = false,
            } = args;
            const slice = getState().adminUsers;
            if (!slice) return true;

            const queryKey = buildUsersQueryKey({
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

export const fetchAdminCustomerStats = createAsyncThunk(
    "adminUsers/fetchCustomerStats",
    async (_, { rejectWithValue }) => {
        try {
            const token = getToken();
            if (!token) {
                return rejectWithValue({
                    status: null,
                    message: "Missing authentication token",
                });
            }

            const response = await fetch(STATS_URL, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await readJsonResponse(response);

            return {
                totalCustomers: Number(data.totalCustomers ?? 0),
                fetchedAt: Date.now(),
            };
        } catch (err) {
            return rejectWithValue({
                status: err.status ?? null,
                message: err.message || "Failed to load customer stats",
            });
        }
    },
    {
        condition: (args = {}, { getState }) => {
            const { force = false } = args || {};
            const slice = getState().adminUsers;
            if (!slice) return true;

            if (slice.dashboardStatsInFlight) {
                return false;
            }
            if (force) {
                return true;
            }
            if (
                slice.dashboardCustomerCount !== null &&
                slice.dashboardStatsFetchedAt &&
                Date.now() - slice.dashboardStatsFetchedAt < CACHE_TTL_MS
            ) {
                return false;
            }

            return true;
        },
    }
);

export const updateAdminUserStatus = createAsyncThunk(
    "adminUsers/updateUserStatus",
    async ({ id, isActive }, { rejectWithValue }) => {
        try {
            const token = getToken();
            const response = await fetch(`${API_URL}/${id}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({ isActive }),
            });
            const data = await readJsonResponse(response);

            return {
                id,
                isActive,
                user: data.user || null,
                message:
                    data.message ||
                    (isActive
                        ? "Customer reactivated successfully."
                        : "Customer deactivated successfully."),
            };
        } catch (err) {
            return rejectWithValue({
                status: err.status ?? null,
                message: err.message || "Could not complete this action.",
            });
        }
    }
);

export const deleteAdminUser = createAsyncThunk(
    "adminUsers/deleteUser",
    async (id, { rejectWithValue }) => {
        try {
            const token = getToken();
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await readJsonResponse(response);

            return {
                id,
                message: data.message || "Customer deleted successfully.",
            };
        } catch (err) {
            return rejectWithValue({
                status: err.status ?? null,
                message: err.message || "Could not complete this action.",
            });
        }
    }
);

const initialState = {
    cache: {},
    summary: { total: 0, active: 0, inactive: 0 },
    hasSummary: false,
    dashboardCustomerCount: null,
    dashboardStatsFetchedAt: 0,
    dashboardStatsLoading: false,
    dashboardStatsInFlight: false,
    inFlightKey: null,
    loading: false,
    isRefreshing: false,
    mutatingId: null,
    error: "",
    errorStatus: null,
};

const adminUsersSlice = createSlice({
    name: "adminUsers",
    initialState,
    reducers: {
        invalidateAdminUsersCache: (state) => {
            markAllCacheEntriesStale(state.cache);
            state.dashboardStatsFetchedAt = 0;
        },
        resetAdminUsers: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            // Fetch users (cache + SWR)
            .addCase(fetchAdminUsers.pending, (state, action) => {
                const queryKey = buildUsersQueryKey(action.meta.arg);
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
            .addCase(fetchAdminUsers.fulfilled, (state, action) => {
                const {
                    queryKey,
                    items,
                    totalUsers,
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
                    totalUsers,
                    totalPages,
                    currentPage,
                    fetchedAt,
                };

                state.summary = summary;
                state.hasSummary = true;
                state.dashboardCustomerCount = summary.total;
                state.dashboardStatsFetchedAt = fetchedAt;
            })
            .addCase(fetchAdminUsers.rejected, (state, action) => {
                state.inFlightKey = null;
                state.loading = false;
                state.isRefreshing = false;
                state.error =
                    action.payload?.message ||
                    action.error?.message ||
                    "Something went wrong while loading customers.";
                state.errorStatus = action.payload?.status ?? null;
            })

            // Fetch dashboard customer stats
            .addCase(fetchAdminCustomerStats.pending, (state) => {
                state.dashboardStatsInFlight = true;
                if (state.dashboardCustomerCount === null) {
                    state.dashboardStatsLoading = true;
                }
            })
            .addCase(fetchAdminCustomerStats.fulfilled, (state, action) => {
                state.dashboardStatsInFlight = false;
                state.dashboardStatsLoading = false;
                state.dashboardCustomerCount = action.payload.totalCustomers;
                state.dashboardStatsFetchedAt = action.payload.fetchedAt;
            })
            .addCase(fetchAdminCustomerStats.rejected, (state) => {
                state.dashboardStatsInFlight = false;
                state.dashboardStatsLoading = false;
            })

            // Update user status (deactivate / reactivate)
            .addCase(updateAdminUserStatus.pending, (state, action) => {
                state.mutatingId = action.meta.arg.id;
                state.error = "";
            })
            .addCase(updateAdminUserStatus.fulfilled, (state, action) => {
                state.mutatingId = null;
                const { id, isActive, user } = action.payload;
                let previousActiveState = null;

                for (const entry of Object.values(state.cache)) {
                    if (!entry?.items) continue;
                    const index = entry.items.findIndex(
                        (item) => item._id === id
                    );
                    if (index !== -1) {
                        if (previousActiveState === null) {
                            previousActiveState =
                                entry.items[index].isActive !== false;
                        }
                        entry.items[index] = user
                            ? { ...entry.items[index], ...user }
                            : { ...entry.items[index], isActive };
                    }
                }

                if (
                    state.hasSummary &&
                    previousActiveState !== null &&
                    previousActiveState !== isActive
                ) {
                    if (isActive) {
                        state.summary.active += 1;
                        state.summary.inactive = Math.max(
                            0,
                            state.summary.inactive - 1
                        );
                    } else {
                        state.summary.inactive += 1;
                        state.summary.active = Math.max(
                            0,
                            state.summary.active - 1
                        );
                    }
                }

                markAllCacheEntriesStale(state.cache);
            })
            .addCase(updateAdminUserStatus.rejected, (state) => {
                state.mutatingId = null;
            })

            // Delete user
            .addCase(deleteAdminUser.pending, (state, action) => {
                state.mutatingId = action.meta.arg;
                state.error = "";
            })
            .addCase(deleteAdminUser.fulfilled, (state, action) => {
                state.mutatingId = null;
                const deletedId = action.payload.id;
                let removedWasActive = null;

                for (const entry of Object.values(state.cache)) {
                    if (!entry?.items) continue;
                    const match = entry.items.find(
                        (item) => item._id === deletedId
                    );
                    if (match) {
                        if (removedWasActive === null) {
                            removedWasActive = match.isActive !== false;
                        }
                        entry.items = entry.items.filter(
                            (item) => item._id !== deletedId
                        );
                        entry.totalUsers = Math.max(0, entry.totalUsers - 1);
                    }
                }

                if (state.hasSummary) {
                    state.summary.total = Math.max(0, state.summary.total - 1);
                    if (removedWasActive === true) {
                        state.summary.active = Math.max(
                            0,
                            state.summary.active - 1
                        );
                    } else if (removedWasActive === false) {
                        state.summary.inactive = Math.max(
                            0,
                            state.summary.inactive - 1
                        );
                    }
                }

                if (state.dashboardCustomerCount !== null) {
                    state.dashboardCustomerCount = Math.max(
                        0,
                        state.dashboardCustomerCount - 1
                    );
                }

                markAllCacheEntriesStale(state.cache);
                state.dashboardStatsFetchedAt = 0;
            })
            .addCase(deleteAdminUser.rejected, (state) => {
                state.mutatingId = null;
            });
    },
});

export const { invalidateAdminUsersCache, resetAdminUsers } =
    adminUsersSlice.actions;

export default adminUsersSlice.reducer;
