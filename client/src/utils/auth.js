// Centralized Auth Helper:
// Saare localStorage token/user read-write operations ek hi file me rakhne se
// code clean, bug-free aur maintain karna easy hota hai.

const TOKEN_KEY = "token";
const USER_KEY = "user";

// Custom event ka naam — kyunki browser ka native "storage" event sirf
// doosre tabs me fire hota hai, same tab me login/logout hone par nahi.
// Isliye hum khud "auth-change" event dispatch karte hain taaki Navbar
// aur baaki components turant update ho sakein.
export const AUTH_CHANGE_EVENT = "auth-change";

export const getToken = () => {
    return localStorage.getItem(TOKEN_KEY);
};

export const getUser = () => {
    try {
        const raw = localStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const isAuthenticated = () => {
    return Boolean(getToken() && getUser());
};

// 3-part Role Model helper:
// - "public"   -> user logged in nahi hai
// - "customer" -> logged in normal user (backend role: "user")
// - "admin"    -> logged in administrator (backend role: "admin")
export const getUserRole = () => {
    if (!isAuthenticated()) return "public";
    const user = getUser();
    return user?.role === "admin" ? "admin" : "customer";
};

export const isAdmin = () => getUserRole() === "admin";

export const isCustomer = () => getUserRole() === "customer";

// Login ke baad session save karne ke liye
export const saveAuthSession = (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};

// Logout ya session expire (401) hone par dono token aur user clear karne ke liye
export const clearAuthSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};
