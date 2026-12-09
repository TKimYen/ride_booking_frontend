# XeGo — Frontend đặt vé xe khách

Giao diện web cho hệ thống đặt vé xe khách liên tỉnh (đồ án J2EE). Một ứng dụng React gồm hai khu:

- **Khu khách hàng** (`/`): tìm chuyến, xem chi tiết nhà xe, chọn ghế, giữ chỗ 10 phút, thanh toán,
  nhận vé QR, tra cứu vé, quản lý đơn và đánh giá. Đặt vé được cả khi **chưa đăng nhập** (khách vãng lai).
- **Khu quản trị** (`/admin`): thống kê doanh thu, quản lý chuyến xe, tuyến, địa điểm, nhà xe, đơn hàng,
  khuyến mãi, kiểm duyệt đánh giá, người dùng.

Frontend gọi **API thật** của [`ride_booking_backend`](https://github.com/TKimYen/ride_booking_backend)
qua API gateway (mặc định `http://localhost:8088`). Phải chạy backend trước thì trang mới có dữ liệu.

---

## 1. Chạy trên máy

Yêu cầu: Node.js ≥ 18 (CI dùng Node 20) và npm.

1. Chạy backend theo README của `ride_booking_backend` (`docker compose up -d --build`), đợi các service báo `healthy`.
   Kiểm tra: http://localhost:8088/api/locations trả danh sách địa điểm.
2. Chạy frontend:

   ```bash
   cd ride_booking_frontend
   cp .env.example .env      # mặc định trỏ tới http://localhost:8088
   npm install
   npm run dev
   ```

3. Mở http://localhost:5173.

Backend chỉ cho phép các origin trong `APP_CORS_ALLOWED_ORIGINS` (mặc định có `localhost:5173`).
Nếu chạy frontend ở cổng hoặc domain khác, thêm origin đó vào biến này của backend.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server có hot reload ở cổng 5173 |
| `npm run build` | Kiểm tra kiểu TypeScript (`tsc -b`) rồi build bản production vào `dist/` |
| `npm run preview` | Xem thử bản build trong `dist/` |
| `npm run lint` | ESLint |

## 2. Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8088` (chỉ khi `npm run dev`) | URL gốc API gateway, không có `/` cuối, không có `/api` (vd `https://<ten>.trycloudflare.com`). Bản build production thiếu biến này sẽ log `Thiếu VITE_API_URL` thay vì âm thầm gọi localhost |
| `VITE_GOOGLE_CLIENT_ID` | _(rỗng)_ | Google OAuth Client ID cho nút **Đăng nhập bằng Google**. Phải trùng `GOOGLE_CLIENT_ID` của auth-service. Để trống thì nút không hiện |

Đặt trong `.env.local` (đã gitignore, mẫu ở `.env.example`). Chỉ `src/config/env.ts` đọc `import.meta.env`,
các file khác import `API_URL`, `GOOGLE_CLIENT_ID`, `IS_DEV` từ đó.
Biến `VITE_*` được gắn vào lúc build, đổi giá trị thì phải build lại (trên Vercel: Redeploy).

## 3. Tài khoản dùng thử

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Quản trị | `admin@ridebooking.local` | `Admin@12345` | Tài khoản admin mặc định do backend tạo khi chạy local. Ở chế độ `npm run dev`, trang **Đăng nhập** có nút điền sẵn |
| Khách hàng | _tự đăng ký_ | | Đăng ký ở `/dang-ky`, mở link xác minh trong email rồi đăng nhập. Chưa xác minh thì trang đăng nhập có nút **Gửi lại link xác minh email** |

Mã giảm giá lấy từ dữ liệu của backend. Xem danh sách ở trang `/uu-dai` hoặc tạo mới trong **Admin → Khuyến mãi**.

## 4. Chức năng

### Khách hàng

| Trang | Đường dẫn | Chức năng chính |
|---|---|---|
| Trang chủ | `/` | Ô tìm chuyến: gợi ý địa điểm (gõ không dấu được), nút đổi chiều, lịch chọn ngày có **lịch âm** và ngày lễ; tìm kiếm gần đây; ưu đãi nổi bật; tuyến phổ biến kèm giá "từ" |
| Kết quả tìm kiếm | `/xe-khach/ha-noi-di-sa-pa?date=2026-12-20` | Dải 7 ngày; lọc giờ đi, giá tối đa, nhà xe, loại xe, điểm đón, điểm trả; sắp xếp; "Xem thêm". Mọi bộ lọc nằm trên URL (F5 hay chia sẻ link vẫn giữ). Tab trên thẻ chuyến: **Giảm giá · Đón/trả · Đánh giá · Chính sách · Hình ảnh · Tiện ích** |
| Chi tiết chuyến | `/chuyen/:tripId` | Cùng 6 tab, mở bằng link trực tiếp |
| Đặt vé | `/dat-ve/:tripId` | Các bước có thanh tiến trình. Sơ đồ ghế theo loại xe (Limousine, Cabin đôi 2 tầng, Giường nằm), tối đa 10 ghế, tự làm mới; chọn điểm đón/trả; thông tin liên hệ (tự điền nếu đã đăng nhập); áp mã giảm giá |
| Thanh toán | `/dat-ve/thanh-toan/:bookingId` | Đồng hồ giữ chỗ 10 phút tính theo số giây server trả về; **Stripe Checkout** hoặc **Thanh toán demo**; rời trang thì hỏi giữ chỗ hay huỷ chỗ |
| Kết quả | `/dat-ve/ket-qua?bookingId=` | Vé điện tử, **mã QR**, in vé / lưu PDF; khách vãng lai được mời tạo tài khoản |
| Tra cứu vé | `/tra-cuu-ve` | Mã vé + SĐT → xem vé, thanh toán tiếp hoặc huỷ giữ chỗ |
| Ưu đãi | `/uu-dai` | Khuyến mãi đang hiệu lực, sao chép mã |
| Đăng nhập · Đăng ký · Quên mật khẩu | `/dang-nhap` · `/dang-ky` · `/quen-mat-khau` | Đăng nhập xong quay lại trang đang xem (`?redirect=`). Có nút **Đăng nhập bằng Google**: email đã có tài khoản thì tự liên kết, chưa có thì tạo tài khoản mới |
| Xác minh email · Đặt lại mật khẩu | `/verify-email` · `/reset-password` | Trang mở từ link trong email |
| Tài khoản | `/tai-khoan/thong-tin` | Sửa họ tên, SĐT, ngày sinh, giới tính |
| Đơn hàng của tôi | `/tai-khoan/don-hang`, `/tai-khoan/don-hang/:id` | 3 tab **Hiện tại / Đã đi / Đã huỷ**; thanh toán tiếp, huỷ, xem vé, đánh giá; **Thêm vé đã đặt** (gắn vé đặt lúc chưa đăng nhập bằng mã vé + SĐT) |
| Đánh giá | `/tai-khoan/danh-gia`, `/tai-khoan/danh-gia/:bookingId` | 1–5 sao, gợi ý nhanh, tối đa 1000 ký tự; sửa/xoá đánh giá của mình |
| Bảo mật | `/tai-khoan/bao-mat` | Đổi mật khẩu, đăng xuất mọi thiết bị |

Giao diện khách hàng dùng được trên điện thoại (bộ lọc thành bottom sheet, sơ đồ ghế xem từng tầng).

### Quản trị (`/admin`, chỉ tài khoản ADMIN; tài khoản thường vào sẽ thấy trang 403)

| Trang | Chức năng |
|---|---|
| Tổng quan | Chọn kỳ và nhà xe; doanh thu, vé bán, tỷ lệ lấp đầy, đơn chờ thanh toán, so với kỳ trước; biểu đồ doanh thu theo ngày, đơn theo trạng thái, vé theo tuyến; chuyến chạy trong 24 giờ tới |
| Chuyến xe | Lọc theo trạng thái, tuyến, nhà xe, ngày; thêm/sửa; hoàn tất; huỷ chuyến (báo đơn cần hoàn tiền); xoá chuyến chưa bán |
| Chi tiết chuyến | Thông tin · Điểm đón/trả · Sơ đồ ghế · Hành khách (in, xuất CSV) |
| Tuyến · Địa điểm · Nhà xe | Thêm/sửa/xoá; tuyến có ảnh và cờ "nổi bật trang chủ"; nhà xe có hình ảnh, tiện ích, chính sách, bảng % hoàn tiền khi huỷ |
| Đơn hàng | Tìm theo mã vé/tên/SĐT/email, lọc trạng thái, khách vãng lai/thành viên, ngày đặt; xem chi tiết; huỷ đơn kèm lý do |
| Khuyến mãi | Thêm/sửa/xoá; giảm % hoặc số tiền, trần giảm, đơn tối thiểu, phạm vi nhà xe/tuyến, thời gian, giới hạn lượt, "đã dùng x/y" |
| Đánh giá | Lọc theo nhà xe, số sao; ẩn/hiện |
| Người dùng | Tìm kiếm, trạng thái xác minh email, số đơn; gỡ khoá đăng nhập |

## 5. Thanh toán

- **Stripe Checkout**: frontend gọi backend tạo Checkout Session rồi chuyển sang trang Stripe.
  Backend phải có `STRIPE_SECRET_KEY` và `STRIPE_WEBHOOK_SECRET`; thiếu key thì API thanh toán trả `502`.
  Thẻ test của Stripe: `4242 4242 4242 4242`, ngày hết hạn bất kỳ trong tương lai, CVC bất kỳ.
- **VNPay (ATM/QR/thẻ nội địa)**: gọi `POST /api/payments/vnpay/create` rồi chuyển sang `paymentUrl` của VNPay.
  VNPay đưa khách về `/payment/vnpay-return`: trang gửi query `vnp_*` cho backend kiểm chữ ký, rồi poll trạng thái đơn
  (đơn do IPN chốt, có thể đến chậm vài giây). Thẻ test sandbox: NCB `9704198526191432198`, `NGUYEN VAN A`, `07/15`, OTP `123456`.
- **Thanh toán demo**: gọi `POST /api/bookings/{id}/pay`, đơn chuyển sang đã thanh toán ngay. Chỉ dùng để thử trên môi trường phát triển.
- MoMo, ZaloPay hiển thị "Sắp ra mắt".

## 6. Kịch bản demo (khoảng 5 phút)

1. **Chưa đăng nhập**, Trang chủ → chọn nơi đi, nơi đến, ngày → **Tìm kiếm**.
2. Trên một thẻ chuyến, bấm vài tab (Đánh giá, Hình ảnh…) → **Chọn chuyến**.
3. Chọn 2 ghế, nhập một mã ở trang Ưu đãi → **Áp dụng** → chọn điểm đón/trả → nhập tên, SĐT, email → **Giữ chỗ & thanh toán**.
4. Chọn **Thanh toán demo** (hoặc Stripe nếu backend đã có key) → nhận vé + QR. Ghi lại **mã vé**.
5. **Tra cứu vé** → nhập mã vé + SĐT → thấy vé.
6. Đăng nhập tài khoản khách hàng → Đơn hàng của tôi → **+ Thêm vé đã đặt** (mã + SĐT ở bước 5) → vé hiện ở tab Hiện tại.
7. Đăng xuất, đăng nhập `admin@ridebooking.local` → **Đơn hàng** → tìm theo mã vé → mở chuyến → tab **Hành khách** thấy khách vừa đặt.
8. **Tổng quan** → đổi kỳ thống kê.

## 7. Deploy (Vercel)

- `vercel.json` đã cấu hình build Vite ra `dist/` và rewrite mọi đường dẫn về `index.html` (để React Router chạy khi F5).
- Đặt `VITE_API_URL` (và `VITE_GOOGLE_CLIENT_ID`) trong Project Settings → Environment Variables rồi **Redeploy**; thêm domain Vercel vào `APP_CORS_ALLOWED_ORIGINS`
  và đặt `APP_FRONTEND_URL` của backend thành domain đó (link trong email trỏ về đây).
- CI `.github/workflows/frontend-ci.yml` chạy khi push/PR: `npm ci` → `tsc --noEmit` → lint → build → vitest.
  Push lên `main` sẽ deploy Vercel nếu repo có secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (thiếu thì bỏ qua bước deploy).

## 8. Cấu trúc mã

```
src/
├─ api/            # Mỗi hàm ứng với một endpoint backend (ghi trong comment)
│  ├─ client.ts    # apiClient (Axios): baseURL, tự làm mới JWT, gửi X-Guest-Token, chuẩn hoá lỗi
│  └─ catalog · trips · bookings · promotions · reviews · auth · admin .api.ts
├─ types/          # DTO trùng tên trường với JSON backend
├─ stores/         # Zustand: authStore (phiên đăng nhập), bookingStore (token khách vãng lai, tìm kiếm gần đây)
├─ hooks/          # useAsync, useCountdown, useDebounce, useDocumentTitle
├─ components/
│  ├─ common/      # Modal, Toast, Skeleton, Empty, ErrorBox, Stars, CompanyLogo, StatusBadge, Field
│  ├─ search/      # SearchForm, LunarDatePicker
│  ├─ trip/        # TripCard, TripDetailTabs
│  ├─ seat/        # SeatMap, SeatLegend
│  └─ booking/     # BookingStepper, HoldTimer, BookingLayout, TicketView (vé + QR)
├─ layouts/        # CustomerLayout, AccountLayout, AdminLayout (Ant Design)
├─ pages/          # customer/ · auth/ · account/ · admin/
├─ router/         # bảng route, RequireAuth, RequireAdmin, trang 403/404; khu admin tải lười (bundle riêng)
└─ utils/          # format tiền/ngày/giờ, seatLayout (dựng lưới ghế từ tên ghế)
```

**Công nghệ:** React 18, TypeScript, Vite 5, React Router 6, Axios, Tailwind CSS 3 (khu khách hàng), Ant Design 5 (khu admin),
Recharts, Zustand, dayjs, lunar-javascript (lịch âm), qrcode.react, lucide-react.

**Quy ước:**
- Trang không gọi Axios trực tiếp, chỉ gọi hàm trong `src/api/`.
- Giờ, ghế trống, hạn giữ chỗ đều lấy từ server. Riêng đồng hồ giữ chỗ tính theo `holdSecondsRemaining`
  để tránh lệch múi giờ (server trả giờ UTC không kèm múi giờ).
- Lỗi nghiệp vụ hiển thị nguyên văn `message` của backend (toast hoặc dưới ô nhập); danh sách luôn có trạng thái đang tải / rỗng / lỗi.
- Màu chính `#2474E5`, nút hành động `#FFC700`, font Be Vietnam Pro.
