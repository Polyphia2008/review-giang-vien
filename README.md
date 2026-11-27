# WusReview — Cổng Đánh Giá Giảng Viên & Diễn Đàn Học Thuật Sinh Viên

## Tổng quan Dự án
- **Tên dự án**: `review-giang-vien` (WusReview Hub)
- **Mục tiêu**: Xây dựng nền tảng web cho phép sinh viên tra cứu, chia sẻ đánh giá giảng viên theo từng Khoa/Ngành và Học phần, kết hợp Diễn đàn Blog học thuật và Hệ thống Quản trị Admin toàn diện.
- **Hệ thống Giao diện**: Tuân thủ chuẩn thiết kế **WusRouter UI (`wusrouter-ui` v1.0.0)** — hệ biến màu `--ws-*` Light/Dark đối xứng, font Inter, pill buttons (`border-radius: 9999px`), glassmorphism nav capsule, Framer multi-layer CTA buttons, `prefixCls="efm_ant"`, skeleton shimmer và anti-FOUC script.

## Đường dẫn Xem trước & Kho mã nguồn
- **Preview Sandbox (Port 3000)**: https://3000-i3yi5tipp7go5lkz8kqgn-82b888ba.sandbox.novita.ai
- **API Health Check**: https://3000-i3yi5tipp7go5lkz8kqgn-82b888ba.sandbox.novita.ai/api/health
- **GitHub Repository**: https://github.com/Polyphia2008/review-giang-vien (nhánh `main`)

## Tài khoản Demo Tạo Sẵn
| Vai trò | Tên đăng nhập / Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| **Quản trị viên (Admin)** | `admin` hoặc `admin@wusreview.edu.vn` | `admin123` | Toàn quyền truy cập `/admin` hoặc bấm nút **Admin Demo** 1 chạm trên giao diện |
| **Sinh viên Demo** | `minhkhoa.it` hoặc `sv@wusreview.edu.vn` | `sv123456` | Gửi đánh giá giảng viên, đăng bài diễn đàn, bình luận, bình chọn hữu ích |

## Công nghệ Sử dụng
- **Frontend**: Vue `3.5.42` + Pinia + Vue Router 4 + Ant Design Vue 4 (`prefix-cls="efm_ant"`) + Vite 5
- **Backend API**: Hono Framework trên Cloudflare Pages Worker runtime
- **Cơ sở dữ liệu**: Cloudflare D1 SQLite (`--local` cho môi trường phát triển sandbox)

## Các Tính năng Đã Hoàn thiện
1. **Landing Page (`/`)**: Giao diện sáng chuẩn WusRouter với glassmorphism nav capsule, gradient shimmer hero title, Framer CTA buttons, thanh ticker live và dock Khoa/Ngành.
2. **Tổng quan Khám phá (`/explore`)**: Thống kê toàn trường, danh mục 6 Khoa đào tạo, luồng đánh giá mới nhất và bài viết diễn đàn tiêu biểu.
3. **Danh mục Giảng viên (`/lecturers`)**: Tìm kiếm tức thời, lọc kết hợp theo Khoa/Ngành + Học phần + Sắp xếp (điểm cao, nhiều review, độ khó), chuyển đổi chế độ Thẻ (`ws-model-item`) và Bảng (`ws-table`).
4. **Chi tiết Giảng viên & Viết Đánh giá (`/lecturers/:id`)**: Biểu đồ phân bổ sao, thanh tiến trình 4 tiêu chí (Giảng dạy, Công tâm, Độ khó, Học lại), lọc review theo môn, bình chọn Hữu ích, chế độ đánh giá Ẩn danh và Báo cáo vi phạm.
5. **Ngành & Môn học (`/departments`)**: Tra cứu học phần theo từng Khoa, số tín chỉ, độ khó trung bình và liên kết nhanh sang danh sách giảng viên dạy môn đó.
6. **Diễn đàn Blog Sinh viên (`/forum`, `/forum/:id`)**: Phân loại 5 chuyên mục học thuật, bài viết ghim, gắn thẻ học phần & giảng viên, đăng bài mới, thả tim và bình luận (hỗ trợ ẩn danh).
7. **Hồ sơ Sinh viên (`/profile`)**: Quản lý thông tin cá nhân, màu đại diện, điểm uy tín học thuật và lịch sử đóng góp.
8. **Hệ thống Quản trị Admin (`/admin/*`)**:
   - `/admin`: Bảng điều khiển KPI, mật độ đánh giá theo Khoa, cấu hình Thanh thông báo đầu trang (Notice Bar) và duyệt nhanh review.
   - `/admin/lecturers`: Thêm/Sửa/Xóa giảng viên và phân công danh sách môn học phụ trách.
   - `/admin/curriculum`: Quản lý Khoa/Ngành và Học phần tín chỉ.
   - `/admin/reviews`: Kiểm duyệt (Duyệt / Ẩn / Xóa) đánh giá và tự động tính lại điểm trung bình giảng viên.
   - `/admin/posts`: Ghim bài viết tiêu biểu lên đầu diễn đàn, ẩn/hiện hoặc xóa bài.
   - `/admin/users`: Phân quyền Admin/Sinh viên, khóa/mở khóa tài khoản và xử lý báo cáo vi phạm.

## Cấu trúc Dữ liệu (D1 SQLite)
- Các bảng chính trong `migrations/0001_initial_schema.sql`: `users`, `sessions`, `departments`, `courses`, `lecturers`, `lecturer_courses`, `reviews`, `review_votes`, `forum_posts`, `post_likes`, `forum_comments`, `reports`, `announcements`.

## Hướng dẫn Chạy Cục bộ
```bash
npm install
npm run db:reset
npm run build
pm2 start ecosystem.config.cjs
```
