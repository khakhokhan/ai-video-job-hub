# AI Video Job Hub — Cổng Giao & Nhận Job 120 Video AI / Tháng

Web app quản lý quy trình giao – nhận **120 Video AI / tháng (6,5 triệu)** qua **Google Drive**, lưu dữ liệu trực tiếp vào **Google Sheets** (miễn phí vĩnh viễn), có đăng nhập phân quyền 2 tài khoản (**Đối tác** & **Admin / Editor**), thông báo **Telegram Bot** và **Bộ Tự Động Viết Prompt cho Antigravity**.

## Tính năng chính

- **1 URL chung — 2 tài khoản riêng biệt**:
  - **Đối tác (`doitac`)**: Tạo Job mới, nhân bản Job nhanh, xem tiến độ theo tháng, xem link Drive thành phẩm, bấm **Duyệt hoàn thành** hoặc **Yêu cầu sửa** (ghi rõ góp ý). Không thấy công cụ nội bộ của Admin.
  - **Bạn / Admin (`admin`)**: Nhận Job (`Mới gửi → Đang làm`), trả bài nhiều phiên bản (`V1, V2, V3...`), kéo thả cột Kanban, quản lý **Thẻ & Hồ sơ Khách hàng** (`Chị Kim`, `Chị Mai`, `Chị Thu`...), cấu hình Telegram/Gemini/Mật khẩu, xuất CSV đối soát cuối tháng.
- **Đủ 5 nhóm Link Google Drive đầu vào** (mỗi nhóm dán được 1 hoặc nhiều link, hỗ trợ paste nhiều dòng cùng lúc):
  1. Link Video gốc
  2. Link Hình ảnh
  3. **Link Cảnh trám (B-roll / Cutaway)**
  4. Link Mẫu cần thực hiện theo
  5. Link Yếu tố (logo, nhạc, voice, assets...)
- **Bộ Tự Động Viết Prompt cho Antigravity (chỉ Admin thấy)**:
  - Ghép tức thì 0 đồng theo 7 preset skill (`/bo-short-doc`, `/edit-video-toan-dien`, `/edit-video-cao-cap`, `/bo-giai-thich`, tạo cảnh Veo/Kling/Sora, chế độ sửa bài Revision...) tự động đính kèm **Hồ sơ khách hàng + 5 nhóm link Drive (có Link cảnh trám) + Yêu cầu sửa**.
  - Nút **Viết sâu hơn bằng AI (Gemini API)** giúp phân rã phân cảnh, hook, điểm chèn cảnh trám & checklist QC.
- **Giao diện hiện đại**: Nền Sáng mặc định + Dark Mode cho làm đêm, chuyển nhanh **Bảng danh sách ↔ Cột Kanban 5 trạng thái**, dùng mượt trên cả điện thoại & máy tính.

---

## Bước 1: Chạy thử ngay trên máy (Chế độ Demo cục bộ)

```bash
cd ai-video-job-hub
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`. Ở chế độ Demo chưa nối Google Sheets, có sẵn 5 Job mẫu (`Chị Kim`, `Chị Mai`, `Chị Thu`) và 2 nút đăng nhập thử nhanh:
- **Đối tác**: `doitac` / `doitac123`
- **Admin (Bạn)**: `admin` / `admin123`

---

## Bước 2: Thiết lập Database Google Sheets (Miễn phí trọn đời — 3 phút)

1. Tạo một file **Google Sheets** mới trên Google Drive của bạn (đặt tên VD: `QuanLy_120_Video_AI`).
2. Trên thanh menu Google Sheets, chọn **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Xóa toàn bộ code mẫu mặc định trong `Code.gs`, copy toàn bộ nội dung file [`google-apps-script/Code.gs`](./google-apps-script/Code.gs) dán vào rồi bấm **Lưu (Ctrl/Cmd + S)**.
4. Ở thanh công cụ phía trên, chọn hàm **`setupSheets`** rồi bấm **Chạy (Run)** (lần đầu Google sẽ hỏi cấp quyền truy cập Google Sheets → chọn tài khoản của bạn → *Nâng cao / Advanced* → *Chuyển đến dự án không an toàn* → *Cho phép*).
   - Xong bước này, quay lại file Google Sheets sẽ thấy 3 tab tự sinh ra: **`Jobs`**, **`Clients`** (có sẵn Chị Kim, Chị Mai, Chị Thu) và **`Settings`**.
5. Bấm nút **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**:
   - Loại (Select type): **Ứng dụng web (Web app)**
   - Thực thi với tư cách (Execute as): **Tôi (Me)**
   - Ai có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)**
   - Bấm **Triển khai (Deploy)** → Copy đường link **Web app URL** kết thúc bằng `/exec`.

> Lưu ý: Sau khi đăng nhập lần đầu bằng `admin / admin123`, hãy vào mục **Cài đặt → KPI & Tài khoản** để đổi mật khẩu cho cả tài khoản **Admin** và **Đối tác**.

---

## Bước 3: Deploy Web lên Vercel (hoặc GitHub Pages) gửi Đối tác dùng

### Cách A: Deploy lên Vercel (Khuyên dùng — link đẹp, HTTPS sẵn, miễn phí)
1. Đẩy thư mục `ai-video-job-hub` lên 1 repo GitHub (có thể để Private).
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo vừa tạo.
3. Trong mục **Environment Variables**, thêm 1 biến duy nhất:
   - Key: `VITE_GAS_URL`
   - Value: dán URL `/exec` bạn vừa copy ở Bước 2.
4. Bấm **Deploy** → lấy link `https://ten-project.vercel.app` gửi cho Đối tác kèm tài khoản `doitac`!

### Cách B: Deploy lên GitHub Pages
1. Tạo file `.env.local` với nội dung `VITE_GAS_URL=https://script.google.com/macros/s/.../exec`.
2. Chạy `npm run build` rồi publish thư mục `dist/` lên GitHub Pages (hoặc Cloudflare Pages / Netlify).

---

## Bước 4: Bật Thông báo Telegram Bot & Gemini AI (Tùy chọn)

1. **Telegram Bot**:
   - Nhắn `/newbot` cho `@BotFather` trên Telegram để lấy **Bot Token**.
   - Nhắn `/start` cho bot bạn vừa tạo, sau đó nhắn `@userinfobot` để lấy **Chat ID** của bạn.
   - Vào **Cài đặt → Telegram Bot** trên web (tài khoản Admin), dán Token + Chat ID, bật công tắc và bấm **Gửi tin nhắn thử Telegram**.
2. **Gemini API Key** (cho nút *Viết sâu hơn bằng AI* trong tab Prompt Antigravity):
   - Lấy key miễn phí tại [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
   - Dán vào **Cài đặt → Prompt Antigravity & AI** → Lưu (key được lưu riêng trong Google Sheets của bạn và chỉ gọi từ phía máy chủ Google Apps Script).
