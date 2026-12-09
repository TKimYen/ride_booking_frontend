/**
 * Cấu hình môi trường — nơi DUY NHẤT trong app được đọc `import.meta.env`.
 * File khác import hằng số từ đây, không đọc biến môi trường hay ghi cứng URL backend.
 *
 * Biến (đặt trong `.env.local` khi chạy máy, hoặc Vercel → Settings → Environment Variables):
 * - VITE_API_URL: URL gốc của API gateway, không có `/` cuối, không có `/api`.
 * - VITE_GOOGLE_CLIENT_ID: OAuth Client ID cho đăng nhập Google (để sẵn cho tính năng sau).
 *
 * Lưu ý: Vite nhúng giá trị lúc BUILD. Đổi biến trên Vercel thì phải Redeploy mới có tác dụng.
 */

const DEV_API_URL = 'http://localhost:8088';

/** true khi chạy `npm run dev`. */
export const IS_DEV = import.meta.env.DEV;

function resolveApiUrl(): string {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (raw) return raw.replace(/\/+$/, '').replace(/\/api$/, '');
  if (IS_DEV) return DEV_API_URL;
  // Bản build production KHÔNG được âm thầm gọi localhost: lỗi đó chỉ hiện ra thành
  // "Network Error" khó đoán. Báo rõ để biết phải đặt biến trên Vercel rồi Redeploy.
  console.error(
    'Thiếu VITE_API_URL: frontend không biết địa chỉ backend. ' +
      'Đặt VITE_API_URL (vd https://<ten>.trycloudflare.com) trong Vercel → Environment Variables rồi Redeploy.',
  );
  return '';
}

/** URL gốc API gateway, vd `https://api.example.com`. Rỗng nếu thiếu cấu hình ở production. */
export const API_URL = resolveApiUrl();

/** Google OAuth Client ID. Rỗng = chưa cấu hình. */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
