import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getBooking } from '../../api/bookings.api';
import { errorMessage } from '../../api/client';
import { verifyVnpayReturn, type VnpayReturnResult } from '../../api/payments.api';
import TicketView from '../../components/booking/TicketView';
import { ErrorBox, Skeleton } from '../../components/common';
import { useDocumentTitle } from '../../hooks';
import { useAuthStore } from '../../stores/authStore';
import { useBookingStore } from '../../stores/bookingStore';
import type { BookingResponse } from '../../types';

/** Dự phòng khi backend chưa chốt kịp (booking-service chậm): poll đơn tối đa POLL_TIMES lần. */
const POLL_TIMES = 10;
const POLL_MS = 2000;

type Phase = 'verifying' | 'waiting' | 'done' | 'error';

/**
 * /payment/vnpay-return — VNPay đưa khách về đây kèm query vnp_*.
 * 1) Gửi query cho backend: kiểm chữ ký, so số tiền và chốt đơn PAID (không tin query trên URL).
 *    Idempotent nên tải lại trang / StrictMode gọi hai lần đều an toàn.
 * 2) Đọc đơn để hiện vé; nếu đơn vẫn PENDING thì poll thêm một lúc.
 */
export default function VnpayReturnPage() {
  const { search } = useLocation();
  const user = useAuthStore((s) => s.user);
  const guestTickets = useBookingStore((s) => s.guestTickets);
  const [phase, setPhase] = useState<Phase>('verifying');
  const [result, setResult] = useState<VnpayReturnResult | null>(null);
  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle('Kết quả thanh toán VNPay');

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;

    const poll = async (bookingId: number, attempt: number) => {
      const guestToken = guestTickets[bookingId]?.guestToken;
      try {
        const b = await getBooking(bookingId, user?.id ?? null, guestToken);
        if (!alive) return;
        setBooking(b);
        if (b.status === 'PENDING' && attempt < POLL_TIMES) {
          timer = window.setTimeout(() => void poll(bookingId, attempt + 1), POLL_MS);
          return;
        }
        setPhase('done');
      } catch (e) {
        if (!alive) return;
        // Không đọc được đơn (vd khách vãng lai mở ở tab khác, mất token): vẫn hiện kết quả từ VNPay.
        setError(errorMessage(e));
        setPhase('done');
      }
    };

    verifyVnpayReturn(search)
      .then((r) => {
        if (!alive) return;
        setResult(r);
        if (!r.validSignature || r.bookingId == null) {
          setPhase('done');
          return;
        }
        setPhase('waiting');
        void poll(r.bookingId, 1);
      })
      .catch((e) => {
        if (!alive) return;
        setError(errorMessage(e));
        setPhase('error');
      });

    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
    // Chỉ chạy một lần cho mỗi query VNPay trả về.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  if (phase === 'verifying') return <div className="container-x py-6"><Skeleton className="h-96" /></div>;
  if (phase === 'error') return <div className="container-x py-6"><ErrorBox message={error ?? 'Không kiểm tra được kết quả thanh toán'} /></div>;

  // Không đọc được đơn (khách vãng lai mất token) thì dựa vào trạng thái backend trả sau khi chốt.
  const status = booking?.status ?? result?.bookingStatus ?? null;
  const paid = status === 'PAID' || status === 'COMPLETED';
  const stillPending = status === 'PENDING';
  const vnpayOk = Boolean(result?.validSignature && result.success);
  const waiting = phase === 'waiting' || (phase === 'done' && vnpayOk && stillPending);

  let title: string;
  let detail: string;
  if (!result?.validSignature) {
    title = 'Không xác thực được kết quả thanh toán';
    detail = result?.message ?? 'Chữ ký VNPay không hợp lệ.';
  } else if (paid) {
    title = 'Thanh toán thành công!';
    detail = booking?.contactEmail ? `Vé điện tử đã gửi tới ${booking.contactEmail}. Lưu lại mã vé để tra cứu.` : 'Lưu lại mã vé để tra cứu.';
  } else if (waiting) {
    title = 'Đang xác nhận thanh toán';
    detail = vnpayOk
      ? 'VNPay báo đã trừ tiền, hệ thống đang cập nhật vé. Trang sẽ tự cập nhật; nếu lâu, hãy tải lại trang này hoặc kiểm tra ở Đơn hàng của tôi / Tra cứu vé.'
      : 'Đang kiểm tra trạng thái đơn...';
  } else {
    title = 'Thanh toán không thành công';
    detail = result.message;
  }

  const bookingId = result?.bookingId ?? booking?.id;
  const Icon = paid ? CheckCircle2 : waiting ? Clock : XCircle;

  return (
    <div className="container-x max-w-3xl space-y-4 py-6">
      <div className="no-print text-center">
        <Icon size={56} className={`mx-auto ${paid ? 'text-success' : waiting ? 'text-amber-500' : 'text-danger'}`} />
        <h1 className="mb-1 mt-2 text-xl font-bold">{title}</h1>
        <p className="mt-0 text-sm text-muted">{detail}</p>
        {result?.bookingCode && (
          <p className="mt-0 text-sm">
            Mã vé: <b>{result.bookingCode}</b>
          </p>
        )}
        {error && <p className="mt-0 text-xs text-muted">{error}</p>}
      </div>
      {booking && paid && <TicketView b={booking} />}
      <div className="no-print flex flex-wrap justify-center gap-2">
        {paid && bookingId != null && (
          <Link to={`/dat-ve/ket-qua?bookingId=${bookingId}`} className="btn-cta">
            Xem vé
          </Link>
        )}
        {/* VNPay đã báo trừ tiền thì không mời trả lần nữa, tránh thu hai lần. */}
        {!paid && stillPending && !vnpayOk && bookingId != null && (
          <Link to={`/dat-ve/thanh-toan/${bookingId}`} className="btn-cta">
            Thanh toán lại
          </Link>
        )}
        <Link to={user ? '/tai-khoan/don-hang' : '/tra-cuu-ve'} className="btn-ghost">
          {user ? 'Đơn hàng của tôi' : 'Tra cứu vé'}
        </Link>
        <Link to="/" className="btn-primary">
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
