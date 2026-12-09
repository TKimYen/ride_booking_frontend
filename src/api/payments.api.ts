import { apiClient } from './client';

export interface VnpayCreateResponse {
  bookingId: number;
  txnRef: string;
  paymentUrl: string;
  amount: number;
  currency: string;
  expiresAt: string;
}

export interface VnpayReturnResult {
  validSignature: boolean;
  success: boolean;
  bookingId: number | null;
  bookingCode: string | null;
  txnRef: string | null;
  responseCode: string | null;
  transactionStatus: string | null;
  amount: number | null;
  bookingStatus: string | null;
  paymentStatus: string | null;
  message: string;
}

/**
 * POST /api/payments/vnpay/create — tạo giao dịch VNPay, trả `paymentUrl` để chuyển hướng.
 * Số tiền do server lấy từ đơn. Khách vãng lai gửi X-Guest-Token (interceptor tự gắn theo bookingId).
 */
export const createVnpayPayment = (bookingId: number, guestToken?: string | null) =>
  apiClient
    .post<VnpayCreateResponse>('/api/payments/vnpay/create', { bookingId }, { guestToken: guestToken ?? undefined })
    .then((r) => r.data);

/**
 * GET /api/payments/vnpay/return — chuyển nguyên query `vnp_*` VNPay đưa về. Server kiểm chữ ký,
 * so số tiền và chốt đơn thành PAID nếu mã 00 (idempotent: gọi lại không cập nhật lần hai).
 * `bookingStatus` / `paymentStatus` trả về là trạng thái sau khi chốt.
 */
export const verifyVnpayReturn = (search: string) => {
  const params = Object.fromEntries(
    [...new URLSearchParams(search).entries()].filter(([key]) => key.startsWith('vnp_')),
  );
  return apiClient.get<VnpayReturnResult>('/api/payments/vnpay/return', { params }).then((r) => r.data);
};
