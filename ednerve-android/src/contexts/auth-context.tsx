/**
 * Backward-compatible exports for any legacy imports.
 *
 * The web application uses ./AuthContext (React + web auth services).
 * The previous contents of this file were copied from the Expo mobile app
 * and must not be compiled as part of ednerve-web.
 */
export { AuthProvider } from "./AuthContext";
// eslint-disable-next-line react-refresh/only-export-components
export { useAuth } from "./AuthContext";
