# BK Office iT V4.5 • Thử nghiệm nhạc Việt

## Máy chủ

1. Tạo kho GitHub mới, ví dụ BK-Zing-45, để giữ lại máy chủ cũ. Giải nén và tải toàn bộ các tệp trong gói lên thư mục gốc. Không cần nhập tài khoản hay mật khẩu Zing.
2. Trong Render chọn New → Web Service, kết nối kho vừa tạo. Chọn Docker, nhánh main, thư mục gốc để trống và chỉ chọn Free nếu có. Không cần biến môi trường. Bấm Deploy Web Service.
3. Khi Live, mở địa chỉ của dịch vụ kèm /search?q=Viet%20Nam ở cuối. Đợi dịch vụ khởi động. Nếu thấy các dòng mã bài và tên bài, bước tìm kiếm đã hoạt động. Trang /health chỉ kiểm tra máy chủ có chạy. Nếu gặp 502, thử lại sau. Nếu lỗi kéo dài, nguồn có thể không hoạt động ở vùng máy chủ này. Không cần nạp lại khi chỉ có lỗi nguồn.
4. Có thể chạy thử trên máy với Node 24, dùng npm ci --ignore-scripts rồi node test.js và npm start. Cổng mặc định 5555. Bản firmware này chỉ nhận tên miền Render qua HTTPS.

## Mạch Freenove ESP32-S3 Display 2.8 LCD

1. Lưu bản sao firmware cũ. Thêm BK-V4.5-Zing.yml vào .github/workflows trong kho firmware riêng BK-Office-IT-V2. Không đặt workflow ở kho máy chủ.
2. Vào Actions → BK Office iT V4.5 Zing → Run workflow. Nhập tên miền Render của bạn vào zing_host, ví dụ bk-zing-45.onrender.com. Không thêm /search hay đường dẫn. Bỏ trống để chỉ dùng nhạc có sẵn. Đổi tên miền cần biên dịch lại.
3. Khi thành công tải BK-V4-5-Zing và giải nén merged-binary.bin. Nạp theo đúng cách đã dùng cho BK V4.4, sau khi xác nhận đúng bo và sao lưu dữ liệu.
4. Chọn Ứng dụng → trang 2 → Tiện ích → Nghe nhạc. Dừng radio để thấy nút Zing MP3. Nhập VIET NAM rồi chạm Lưu. Chọn tên bài. Chạm trái hoặc phải bên cạnh sóng để đổi bài. Chạm Dừng để kết thúc. Phát lại sẽ bắt đầu từ đầu.
5. Khi đã đánh thức trợ lý, nói “Tìm Zing Việt Nam” hoặc “Phát Zing Việt Nam tôi”. Tính năng này dùng nhận diện giọng nói có sẵn của BK. Nếu máy không nhận từ Zing, thử bàn phím. Mỗi lần tìm hiển thị tối đa 12 bài. Nếu hết hạn liên kết hoặc máy chủ khởi động lại, hãy tìm lại.

## Giới hạn và dữ liệu

Đây là bản thử nghiệm cá nhân dùng thư viện không chính thức https://github.com/nvhung9/mp3-api ở commit 98c67474fed273112f1123ab92df9bbf50d2c365. Không phải ứng dụng do Zing phát hành. Chỉ yêu cầu nguồn 128 kbps cho những kết quả được đánh dấu streamingStatus=1 và có liên kết HTTPS hợp lệ. Chưa có xác nhận quyền phân phối thương mại. Xem https://zingmp3.vn/huong-dan/terms trước khi dùng cho khách hàng.

Dịch vụ công khai không có PIN. Cụm từ tìm kiếm đi qua Render và Zing, có thể xuất hiện trong nhật ký truy cập. Không nhập dữ liệu riêng tư. Máy chủ giới hạn 60 yêu cầu/phút cho toàn dịch vụ và 4 yêu cầu đồng thời. Không lưu bài hát. Chỉ lưu tạm mã bài đã tìm. Địa chỉ phát có thể bị giới hạn theo thời gian, địa chỉ IP hoặc vị trí. Nếu không phát được hãy thử bài khác hoặc chọn Kho nhạc.

Sóng thể hiện biên độ của các đoạn PCM đã giải mã, không phải phổ tần số. Nhạc trong video thử là đoạn 15–21 giây của Carefree, Kevin MacLeod, https://incompetech.com, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Đoạn trích đã chuyển sang mono và giảm tần số lấy mẫu.
