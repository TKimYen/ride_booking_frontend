/// <reference types="vite/client" />

/** Biến VITE_* dùng trong app. Chỉ src/config/env.ts được đọc trực tiếp. */
interface ImportMetaEnv {
  /** URL gốc API gateway, không có `/` cuối và không có `/api`. */
  readonly VITE_API_URL?: string;
  /** Google OAuth Client ID (đăng nhập Google, để sẵn). */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}
