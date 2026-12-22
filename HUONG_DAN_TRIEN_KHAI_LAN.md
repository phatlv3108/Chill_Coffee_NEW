# Hướng Dẫn Triển Khai Chill Coffee POS Qua Mạng Wi-Fi Nội Bộ (LAN)

Tài liệu này hướng dẫn từng bước cách cài đặt và vận hành **Chill Coffee POS** theo mô hình **PC Windows 10 làm máy chủ nội bộ** và **điện thoại/máy tính bảng truy cập qua Wi-Fi LAN**, dành cho chủ quán và nhân viên không chuyên kỹ thuật.

---

## 1. Tổng quan mô hình hoạt động

Hệ thống chạy trực tiếp trong mạng Wi-Fi của quán:

```text
  [PC Windows 10 tại quầy]
    └─ Máy chủ Chill Coffee POS (cổng 3000)
    └─ Lưu dữ liệu tại: data\chill-coffee-state.json
    └─ Sao lưu tự động: data\backups\chill-coffee-YYYY-MM-DD.json
          │
          │  Wi-Fi nội bộ (LAN) — đồng bộ thời gian thực qua SSE
          ├──────────────────┬──────────────────┐
   [Điện thoại gọi món]  [Máy pha chế KDS]  [Điện thoại chủ quán]
    http://192.168.x.x:3000
```

**Ưu điểm chính:**

- **Không phụ thuộc Internet:** Mất mạng ngoài quán vẫn gọi món, thu tiền, in hóa đơn/chuyển bếp KDS và xem báo cáo bình thường.
- **Đồng bộ thời gian thực (SSE):** Vừa bấm gửi đơn trên điện thoại là quầy thu ngân PC và màn hình pha chế tự cập nhật ngay lập tức, không cần tải lại trang.
- **An toàn dữ liệu:** Toàn bộ đơn hàng, bàn, thực đơn, kho và lịch sử được lưu cục bộ trên ổ cứng PC tại `data\chill-coffee-state.json`, kèm sao lưu tự động mỗi ngày (giữ tối đa 30 ngày).
- **Không cần cài ứng dụng từ App Store / CH Play:** Điện thoại mở trực tiếp bằng trình duyệt và có thể ghim ra màn hình chính như app thật (PWA).

---

## 2. Yêu cầu chuẩn bị

Trước khi bắt đầu, hãy chuẩn bị:

1. **PC / Laptop chạy Windows 10** (đặt tại quầy thu ngân, nên cắm sạc liên tục khi quán mở cửa).
2. **Node.js bản LTS (khuyến nghị Node.js 20 LTS hoặc 22 LTS):**
   - Tải tại: [https://nodejs.org](https://nodejs.org)
   - Khi cài đặt, cứ bấm **Next** theo mặc định (đảm bảo mục **Add to PATH** được chọn).
3. **Git for Windows** (để tải mã nguồn và cập nhật phiên bản mới dễ dàng):
   - Tải tại: [https://git-scm.com/download/win](https://git-scm.com/download/win)
4. **Mạng Wi-Fi nội bộ của quán:**
   - PC và toàn bộ điện thoại nhân viên phải kết nối **cùng một mạng Wi-Fi** (không dùng mạng *Guest Wi-Fi* và không dùng 4G/5G trên điện thoại).
   - Mạng Wi-Fi trên Windows 10 phải đặt ở chế độ **Private network** (xem hướng dẫn kiểm tra ở Mục 4).

> **Lưu ý:** Sau khi cài xong Node.js hoặc Git, hãy **đóng và mở lại** cửa sổ Command Prompt (CMD) nếu bạn đang mở sẵn để Windows nhận lệnh mới.

---

## 3. Tải dự án từ GitHub & Cập nhật phiên bản mới

### 3.1. Tải dự án lần đầu

1. Chọn nơi dễ nhớ để lưu dự án, ví dụ ổ `D:\` (tránh để trong thư mục đồng bộ OneDrive hoặc Desktop có đường dẫn quá dài).
2. Mở **Command Prompt (CMD)** tại ổ đó (gõ `cmd` vào thanh địa chỉ File Explorer rồi nhấn `Enter`).
3. Chạy lệnh tải dự án:

```bat
git clone https://github.com/phatlv3108/Chill_Coffee_NEW.git
cd Chill_Coffee_NEW
```

Nếu không dùng Git, bạn có thể vào GitHub chọn **Code → Download ZIP**, giải nén vào `D:\Chill_Coffee_NEW` (nhưng dùng Git sẽ giúp cập nhật bản mới nhanh hơn nhiều).

### 3.2. Cập nhật phiên bản mới sau này

Khi có bản cập nhật mới trên GitHub:

1. Dừng máy chủ nếu đang chạy (đóng cửa sổ đen bằng `Ctrl + C`, hoặc nếu đang bật tự động chạy ngầm thì dừng tiến trình `node.exe` trong Task Manager).
2. Mở CMD trong thư mục `Chill_Coffee_NEW` và chạy:

```bat
git pull
```

3. Nhấp đúp chạy lại `scripts\windows\cai-dat-lan-dau.bat` để cài thêm thư viện mới (nếu có) và build lại giao diện.
4. Khởi động lại máy chủ bằng `scripts\windows\chay-chill-coffee.bat`.

> **Yên tâm:** Thư mục `data\` (chứa dữ liệu bán hàng và bản sao lưu) đã được đưa vào `.gitignore`, nên khi `git pull` sẽ **không làm mất dữ liệu thật của quán**.

---

## 4. Cài đặt lần đầu & Mở tường lửa Windows 10

### 4.1. Cài đặt 1-click

1. Mở thư mục `Chill_Coffee_NEW\scripts\windows`.
2. Nhấp đúp chuột vào file **`cai-dat-lan-dau.bat`**.
3. Script sẽ tự động:
   - Kiểm tra phiên bản Node.js và npm.
   - Chạy `npm install` để tải các thư viện cần thiết (lần đầu cần Internet, mất khoảng 1–3 phút).
   - Chạy `npm run build` để đóng gói giao diện sẵn sàng cho máy chủ LAN.
4. Khi thấy dòng **`CAI DAT THANH CONG - CHILL COFFEE POS DA SAN SANG`**, nhấn phím bất kỳ để đóng.

### 4.2. Mở tường lửa Windows 10 (1-click)

1. Trong thư mục `scripts\windows`, nhấp đúp file **`mo-tuong-lua-lan.bat`**.
2. Windows sẽ hiện bảng xác nhận quyền Administrator (UAC) → chọn **Yes**.
3. Script sẽ tự xóa quy tắc cũ (nếu có để tránh tạo trùng) và tạo quy tắc mới:
   - Tên rule: `Chill Coffee POS LAN (Port 3000)`
   - Hướng: Inbound (`dir=in`)
   - Giao thức: `TCP`, cổng `3000`
   - Phạm vi: `Private`
4. Khi thấy thông báo **`DA MO CONG TCP 3000 THANH CONG`**, nhấn phím bất kỳ để đóng.

> Nếu phần mềm diệt virus hoặc chính sách máy chặn tự nâng quyền, hãy **bấm chuột phải** vào `mo-tuong-lua-lan.bat` → chọn **Run as administrator**.

### 4.3. Kiểm tra Wi-Fi đã đặt ở chế độ Private network

Quy tắc tường lửa chỉ mở cho mạng **Private** để bảo mật. Trên PC Windows 10:

1. Mở **Settings** (`Windows + I`) → chọn **Network & Internet**.
2. Chọn **Wi-Fi** (hoặc **Ethernet** nếu PC cắm dây mạng LAN).
3. Bấm vào tên mạng Wi-Fi đang kết nối.
4. Ở mục **Network profile**, chọn **Private** (không để Public).

### 4.4. Cách mở cổng TCP 3000 thủ công (nếu script bị chặn)

1. Nhấn phím `Windows`, gõ **Windows Defender Firewall with Advanced Security** rồi mở lên.
2. Ở cột trái, chọn **Inbound Rules**.
3. Ở cột phải, chọn **New Rule...**
4. Chọn **Port** → **Next**.
5. Chọn **TCP**, chọn **Specific local ports**, nhập `3000` → **Next**.
6. Chọn **Allow the connection** → **Next**.
7. **Chỉ tick chọn Private** (bỏ tick Public để an toàn) → **Next**.
8. Đặt tên: `Chill Coffee POS LAN (Port 3000)` → **Finish**.

---

## 5. Khởi chạy hệ thống & Mở trên điện thoại

### 5.1. Khởi chạy trên PC

- **Cách nhanh nhất (khuyên dùng):** Nhấp đúp file **`scripts\windows\chay-chill-coffee.bat`**.
  - Nếu thiếu `node_modules`, script sẽ tự gọi `cai-dat-lan-dau.bat`.
  - Nếu thiếu bản build `dist\index.html`, script sẽ tự chạy `npm run build`.
  - Sau khi máy chủ chạy lên, trình duyệt trên PC sẽ tự động mở tại `http://localhost:3000`.
- **Hoặc chạy bằng dòng lệnh:** Mở CMD tại thư mục gốc dự án và chạy:

```bat
npm start
```

> **Lưu ý:** Khi vận hành theo cách mở cửa sổ thủ công, **không đóng cửa sổ đen** trong suốt giờ mở quán. Để tắt máy chủ an toàn, nhấn `Ctrl + C` trong cửa sổ đó.

### 5.2. Xem địa chỉ LAN để mở trên điện thoại

Có **3 cách** lấy địa chỉ truy cập cho điện thoại (dạng `http://192.168.x.x:3000`):

1. **Ngay trên cửa sổ khởi chạy (CMD):** Khi chạy `chay-chill-coffee.bat`, màn hình sẽ in rõ địa chỉ PC (`http://localhost:3000`) và danh sách địa chỉ LAN cho điện thoại.
2. **Ngay trong giao diện ứng dụng:** Trên PC, vào tab **Tổng quan** → tìm thẻ **Kết nối LAN & Điện thoại** → bấm nút **Sao chép link** để gửi qua Zalo/tin nhắn nội bộ cho nhân viên.
3. **Tự xem bằng `ipconfig` trên Windows 10:**
   - Nhấn `Windows + R`, gõ `cmd`, nhấn `Enter`.
   - Gõ lệnh `ipconfig` rồi nhấn `Enter`.
   - Tìm dòng **IPv4 Address** dưới mục mạng đang dùng (`Wireless LAN adapter Wi-Fi` hoặc `Ethernet adapter`), ví dụ: `192.168.1.15`.
   - Ghép thành địa chỉ mở trên điện thoại: `http://192.168.1.15:3000` (nhớ đúng tiền tố **`http://`**, không phải `https://`).

---

## 6. Cài Web App ra màn hình chính điện thoại (PWA)

Cài biểu tượng ra màn hình chính giúp nhân viên mở POS **toàn màn hình, không còn thanh địa chỉ trình duyệt**, thao tác nhanh như ứng dụng gốc.

### 6.1. Trên Android (Google Chrome)

1. Mở **Google Chrome** trên điện thoại, truy cập đúng link LAN (ví dụ `http://192.168.1.15:3000`).
2. Bấm nút **Menu (⋮)** ở góc trên bên phải.
3. Chọn **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính** (*Add to Home screen*).
4. Đặt tên **Chill Coffee** → bấm **Thêm** / **Cài đặt**.
5. Biểu tượng tách cà phê **Chill Coffee** sẽ xuất hiện ngoài màn hình chính.

### 6.2. Trên iPhone / iPad (Safari)

1. Mở trình duyệt **Safari** (bắt buộc dùng Safari trên iOS), truy cập link LAN (ví dụ `http://192.168.1.15:3000`).
2. Bấm nút **Chia sẻ** (biểu tượng hình vuông có mũi tên hướng lên ở thanh dưới cùng).
3. Cuộn xuống chọn **Thêm vào MH chính** (*Add to Home Screen*).
4. Giữ tên **Chill Coffee** → bấm **Thêm** (*Add*) ở góc trên phải.
5. Lần sau nhân viên chỉ cần chạm vào biểu tượng ngoài màn hình chính để mở thẳng.

> **Mẹo:** Mỗi điện thoại chỉ cần ghim 1 lần. Để link không bao giờ bị đổi sau khi mất điện hoặc khởi động lại modem Wi-Fi, hãy đặt IP LAN tĩnh cho PC theo hướng dẫn ở **Mục 8**.

---

## 7. Hướng dẫn vận hành hằng ngày

### 7.1. Bảng tài khoản & mã PIN mặc định

Tất cả tài khoản mẫu (lấy từ `src/data/seedData.ts`) có sẵn để bạn đăng nhập thử và phân ca:

| Tên hiển thị | Vai trò | Mã PIN | Số điện thoại | Email |
| --- | --- | --- | --- | --- |
| **Chủ quán (Phúc)** | Quản trị | `888888` | `0901 222 888` | `owner@chillcoffee.vn` |
| **Nguyễn Minh Anh** | Thu ngân | `123456` | `0908 456 111` | `minhanh@chillcoffee.vn` |
| **Trần Quốc Bảo** | Thu ngân | `111111` | `0914 789 222` | `quocbao@chillcoffee.vn` |
| **Lê Hoàng Nam** | Pha chế | `222222` | `0932 555 666` | `hoangnam@chillcoffee.vn` |

- **Mã PIN Quản lý duyệt hủy món / xóa đơn:** `888888` (hoặc `123456`).
- Mỗi thiết bị (PC thu ngân, điện thoại order, điện thoại pha chế) lưu **phiên đăng nhập và chế độ sáng/tối riêng**, nên nhiều nhân viên có thể đăng nhập tài khoản của mình cùng lúc.

### 7.2. Ý nghĩa 5 tab cố định trên điện thoại

Thanh điều hướng dưới cùng trên điện thoại hiển thị sẵn 5 tab quan trọng nhất:

1. **Bàn:** Xem sơ đồ bàn trống / đang phục vụ theo khu vực, chọn bàn để mở đơn hoặc chuyển bàn.
2. **Gọi món:** Chọn món nhanh, chỉnh size (S/M/L), lượng đường, lượng đá, topping và gửi đơn xuống quầy pha chế.
3. **Đơn hàng:** Theo dõi danh sách đơn chưa thanh toán, đang pha chế, hoàn thành và thực hiện thu tiền (tiền mặt / VietQR / thẻ).
4. **Pha chế:** Màn hình KDS hiển thị các phiếu chờ pha chế (có chấm số lượng phiếu chưa xong ngay trên icon), nhân viên pha chế tick từng món và đánh dấu hoàn tất.
5. **Tổng quan:** Xem doanh thu nhanh, trạng thái đồng bộ LAN, danh sách link mở trên điện thoại và các nút sao lưu dữ liệu.

### 7.3. Quy trình phối hợp chuẩn giữa PC & điện thoại

- **Mô hình 1 người:** Dùng PC tại quầy vừa gọi món/thanh toán, vừa kiểm tra KDS; cầm điện thoại ra bàn ghi order khi quán đông khách — dữ liệu tự đồng bộ qua lại tức thì.
- **Mô hình nhiều người:**
  1. Nhân viên phục vụ cầm điện thoại → vào tab **Bàn** / **Gọi món** → bấm gửi đơn.
  2. Máy pha chế (điện thoại hoặc máy tính bảng tại quầy bar) → tự nhảy phiếu mới ở tab **Pha chế** → tick hoàn thành khi làm xong nước.
  3. Thu ngân tại PC → vào tab **Đơn hàng** → chọn bàn/đơn → thanh toán và in/xác nhận hóa đơn.
- **Cơ chế đồng bộ:** Mọi thao tác được đẩy lên PC qua API và phát sóng tức thì tới tất cả thiết bị đang kết nối qua SSE. Nếu hai người vô tình chỉnh cùng lúc (xung đột phiên bản), hệ thống sẽ tự lấy bản mới nhất từ máy chủ để tránh ghi đè mất đơn và hiện thông báo nhỏ trên màn hình.

### 7.4. Xóa dữ liệu mẫu trước khi mở bán thật

1. Trên PC, mở màn hình **Bảo mật** (hoặc **Google Sheets**).
2. Bấm nút **Xóa dữ liệu mẫu**.
3. Chọn chế độ phù hợp:
   - **Xóa giao dịch & lịch sử mẫu (Khuyên dùng):** Xóa đơn hàng, vé KDS, khách hàng mẫu, nhật ký bảo mật, phiếu kho; reset bàn trống & ca hiện tại về `0đ`. **Giữ lại thực đơn, kho nguyên liệu, khuyến mãi và tài khoản nhân sự.**
   - **Xóa trắng toàn bộ dữ liệu mẫu:** Xóa cả thực đơn, kho, danh sách kiểm kho và khuyến mãi để tự nhập mới từ đầu. Vẫn giữ sơ đồ bàn trống và tài khoản đăng nhập.
4. Tick xác nhận rồi bấm xóa.

> **Lưu ý quan trọng:** Thao tác xóa dữ liệu mẫu sẽ **ghi đè lên máy chủ LAN và đồng bộ tới mọi điện thoại đang kết nối**. Nếu bạn chưa chắc chắn, hãy bấm **Sao lưu ngay** ở thẻ **Kết nối LAN & Điện thoại** (màn hình **Tổng quan**) trước khi xóa.

---

## 8. Đặt IP LAN tĩnh (DHCP Reservation) trên Router Wi-Fi

Bình thường sau khi cúp điện hoặc khởi động lại modem, Router có thể cấp cho PC một địa chỉ IP khác (ví dụ từ `192.168.1.15` đổi thành `192.168.1.22`), khiến các biểu tượng đã ghim trên điện thoại không vào được nữa.

Cách khắc phục triệt để là **cố định IP cho PC ngay trên Router Wi-Fi (DHCP Reservation)**:

1. **Lấy địa chỉ MAC của PC:**
   - Mở CMD trên PC và chạy `ipconfig /all`.
   - Tìm mục mạng PC đang dùng (Wi-Fi hoặc Ethernet), ghi lại dòng **Physical Address** (ví dụ: `A4-BB-6D-12-34-56`) và **Default Gateway** (thường là `192.168.1.1` hoặc `192.168.0.1`).
2. **Đăng nhập trang quản trị Router:**
   - Mở trình duyệt trên PC, truy cập địa chỉ Default Gateway (ví dụ `http://192.168.1.1`).
   - Đăng nhập bằng tài khoản in trên nhãn dán dưới đáy modem/router (hoặc hỏi kỹ thuật viên lắp mạng).
3. **Gán IP cố định:**
   - Tìm mục có tên tương tự **DHCP → Address Reservation / Static DHCP / IP & MAC Binding** (tùy hãng TP-Link, Viettel, FPT, VNPT, Asus...).
   - Thêm mới 1 dòng: nhập **MAC Address** của PC và **IP Address** muốn giữ cố định (ví dụ `192.168.1.50`).
   - Bấm **Save / Apply** rồi khởi động lại PC (hoặc ngắt/kết nối lại Wi-Fi).
4. Kiểm tra lại bằng `ipconfig` để chắc chắn PC đã nhận đúng IP cố định. Từ đây link `http://192.168.1.50:3000` sẽ dùng ổn định lâu dài.

---

## 9. Bật / Tắt tự động chạy cùng Windows 10

Nếu bạn muốn mỗi sáng **chỉ cần bật nút nguồn PC** là máy chủ Chill Coffee POS tự chạy ngầm sẵn (không cần mở cửa sổ đen):

### 9.1. Bật tự động chạy

1. Mở thư mục `scripts\windows`.
2. Nhấp đúp file **`bat-tu-dong-chay-cung-windows.bat`**.
3. Script sẽ tự tạo file khởi động ẩn tại:
   `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\ChillCoffeePOS.vbs`
4. Từ lần khởi động máy tính tiếp theo:
   - Máy chủ tự chạy ngầm (không hiện cửa sổ đen).
   - Trên PC chỉ cần mở trình duyệt vào `http://localhost:3000`.
   - Điện thoại truy cập ngay bằng link IP LAN cổng `3000`.
   - Toàn bộ nhật ký hoạt động và lỗi của máy chủ được ghi tại **`data\server.log`**.

> **Lưu ý tránh trùng cổng:** Khi đã bật chế độ tự động chạy ngầm, **không chạy song song** file `chay-chill-coffee.bat` nữa vì cả hai cùng tranh cổng `3000`. Nếu muốn mở thủ công để kiểm tra lỗi, hãy tắt tiến trình `node.exe` đang chạy ngầm trước.

### 9.2. Tắt tự động chạy

1. Mở thư mục `scripts\windows`.
2. Nhấp đúp file **`tat-tu-dong-chay-cung-windows.bat`**.
3. Script sẽ xóa file `ChillCoffeePOS.vbs` khỏi thư mục Startup (nếu chưa từng bật, script sẽ thông báo rõ).
4. Nếu máy chủ đang chạy ngầm từ trước, nó sẽ dừng hẳn sau khi khởi động lại PC — hoặc mở **Task Manager** (`Ctrl + Shift + Esc`) → tab **Details** → tìm `node.exe` → **End task**.

---

## 10. Sao lưu & Khôi phục dữ liệu

### 10.1. Vị trí lưu dữ liệu trên PC

- **File dữ liệu chính:** `data\chill-coffee-state.json`
- **Thư mục sao lưu tự động hằng ngày:** `data\backups\`
  - Hệ thống tự cập nhật file `chill-coffee-YYYY-MM-DD.json` mỗi khi có thay đổi.
  - Tự động dọn dẹp và giữ tối đa **30 bản sao lưu theo ngày** gần nhất.
- **Bản sao lưu thủ công:** `data\backups\chill-coffee-manual-YYYY-MM-DD-HHmmss.json`

### 10.2. Sao lưu thủ công từ giao diện

1. Vào màn hình **Tổng quan** → tìm thẻ **Kết nối LAN & Điện thoại**.
2. Bấm **Sao lưu ngay** để tạo thêm 1 bản sao lưu thủ công trong `data\backups\`.
3. Bấm **Tải file sao lưu** để tải file JSON về máy (bạn nên chép thêm 1 bản ra USB hoặc Google Drive mỗi tuần để phòng trường hợp hỏng ổ cứng PC).

### 10.3. Khôi phục dữ liệu từ bản sao lưu

Khi cần quay lại dữ liệu của ngày trước:

1. **Tắt hoàn toàn máy chủ Chill Coffee POS:** Nhấn `Ctrl + C` ở cửa sổ đen (hoặc dừng `node.exe` trong Task Manager nếu đang chạy ngầm).
2. Vào thư mục `data\` và đổi tên file hiện tại `chill-coffee-state.json` thành `chill-coffee-state.old.json` (để giữ lại phòng hờ).
3. Mở thư mục `data\backups\`, chọn bản sao lưu muốn khôi phục (ví dụ `chill-coffee-2026-12-21.json`).
4. **Sao chép (Copy)** file đó ra thư mục `data\` và **đổi tên** thành `chill-coffee-state.json`.
5. Khởi động lại máy chủ bằng `scripts\windows\chay-chill-coffee.bat`.
6. Trên PC và các điện thoại, bấm tải lại trang (hoặc nút **Đồng bộ lại**) để nhận dữ liệu vừa khôi phục.

### 10.4. Kết hợp Google Sheets dự phòng lên đám mây

Ngoài lưu trữ cục bộ LAN, ứng dụng vẫn hỗ trợ đồng bộ **Google Sheets** (tại màn hình **Google Sheets** trên thanh điều hướng). Khi quán có Internet, bạn nên kết nối Google Sheets để có thêm một lớp sao lưu trên đám mây Google và xem báo cáo từ xa khi không có mặt ở quán.

---

## 11. Bảng xử lý các lỗi thường gặp

| Triệu chứng / Lỗi | Nguyên nhân phổ biến | Cách khắc phục |
| --- | --- | --- |
| Điện thoại mở link `http://192.168.x.x:3000` quay mãi hoặc báo không thể kết nối | Chưa mở tường lửa hoặc PC đang ở chế độ mạng **Public** | Chạy lại `scripts\windows\mo-tuong-lua-lan.bat` (Run as administrator) và chuyển Wi-Fi PC sang **Private network** (Mục 4.3). |
| Vẫn không vào được dù đã mở tường lửa & đúng IP | Router bật tính năng **AP Isolation / Client Isolation**, hoặc điện thoại đang nối **Guest Wi-Fi** | Chuyển cả PC và điện thoại sang mạng Wi-Fi chính (không dùng Guest). Vào cài đặt Router tắt **AP Isolation / Client Isolation** nếu có. |
| Điện thoại vào được bằng PC nhưng không mở được khi dùng 4G/5G | Điện thoại đang tắt Wi-Fi hoặc tự chuyển sang dữ liệu di động | Tắt tạm dữ liệu di động khi kiểm tra và đảm bảo điện thoại nối đúng tên Wi-Fi của quán. |
| Báo lỗi cổng `3000` đã được sử dụng (`EADDRINUSE`) | Đã bật tự động chạy ngầm hoặc có cửa sổ server cũ/ứng dụng khác chiếm cổng 3000 | Mở **Task Manager** → kiểm tra và dừng `node.exe` dư thừa. Nếu có phần mềm khác bắt buộc dùng cổng 3000, hãy đổi sang cổng khác (xem dòng dưới). |
| Cần đổi sang cổng khác (ví dụ `3001`) | Cổng `3000` bị trùng với phần mềm bán hàng/in ấn khác | Trong CMD chạy `set PORT=3001` rồi chạy `scripts\windows\chay-chill-coffee.bat`. Nhớ mở thêm cổng `3001` trong Windows Defender Firewall và truy cập `:3001` trên điện thoại. |
| Quán bị mất Internet nhưng vẫn muốn bán hàng | Mạng nhà mạng gặp sự cố | Không cần làm gì — hệ thống vẫn hoạt động bình thường qua Wi-Fi nội bộ (chỉ tạm dừng đồng bộ Google Sheets cho tới khi có mạng lại). |
| Một vài ảnh món ăn / ảnh đại diện không hiển thị khi mất Internet | Một số ảnh dùng đường dẫn online ngoài máy chủ (ví dụ ảnh *Croissant bơ tỏi*, *Cà phê sữa đá*, *Trà vải hoa hồng*, avatar nhân viên) | Ảnh nội bộ đã đóng gói sẵn vẫn hiện bình thường; các ảnh online sẽ tự hiện lại khi có Internet. Không ảnh hưởng đến việc gọi món, pha chế và thanh toán. |
| Điện thoại đổi IP sau khi mất điện / khởi động lại PC | Router cấp lại IP LAN động (DHCP) | Xem lại IP mới trên PC (Mục 5.2) và cài **DHCP Reservation** để cố định IP (Mục 8). |
| Nút sao chép link không phản hồi trên trình duyệt cũ | Truy cập qua `http://` không phải `https://` | Ứng dụng đã có cơ chế fallback copy tự động cho HTTP LAN. Nếu vẫn bị trình duyệt chặn, chạm giữ trực tiếp vào dòng địa chỉ IP LAN để sao chép thủ công. |
| Vào màn hình báo **Chưa build dist/index.html** (mã lỗi 503) | Chưa chạy bước build giao diện | Chạy `scripts\windows\cai-dat-lan-dau.bat` hoặc `npm run build` rồi khởi động lại máy chủ. |

---

## Phụ lục

### A. Danh sách nhanh các script Windows (`scripts\windows\`)

| Tên file | Công dụng |
| --- | --- |
| `cai-dat-lan-dau.bat` | Kiểm tra Node.js/npm, chạy `npm install` và `npm run build`. Dùng khi cài mới hoặc sau mỗi lần `git pull`. |
| `chay-chill-coffee.bat` | Tự kiểm tra thư viện/build và khởi chạy máy chủ LAN (mặc định cổng `3000`), tự mở trình duyệt trên PC. |
| `mo-tuong-lua-lan.bat` | Tự xin quyền Admin và mở cổng TCP `3000` (mạng Private) trên Windows Defender Firewall, không tạo rule trùng. |
| `bat-tu-dong-chay-cung-windows.bat` | Bật chế độ tự chạy ngầm khi PC Windows 10 khởi động, ghi log vào `data\server.log`. |
| `tat-tu-dong-chay-cung-windows.bat` | Tắt chế độ tự chạy ngầm (xóa file `ChillCoffeePOS.vbs` trong Startup). |

### B. Các endpoint API chính của máy chủ LAN

Các đường dẫn dưới đây hoạt động cùng cổng với giao diện web (mặc định `http://localhost:3000`):

| Phương thức & Endpoint | Chức năng |
| --- | --- |
| `GET /api/health` | Kiểm tra tình trạng máy chủ, phiên bản dữ liệu, số thiết bị đang kết nối, thời gian chạy và danh sách IP LAN. |
| `GET /api/lan-info` | Lấy thông tin hostname, `localUrl`, danh sách `lanUrls`, số client đang mở và phiên bản dữ liệu mới nhất. |
| `GET /api/state` | Tải toàn bộ trạng thái dữ liệu hiện tại từ `data\chill-coffee-state.json`. |
| `PUT /api/state` | Lưu trạng thái mới lên máy chủ (hỗ trợ kiểm tra xung đột `baseVersion`) và phát sóng SSE tới các thiết bị khác. |
| `GET /api/events` | Kênh **Server-Sent Events (SSE)** giữ kết nối thời gian thực để đồng bộ tức thì giữa PC và điện thoại. |
| `GET /api/backups` | Liệt kê danh sách các file sao lưu hiện có trong `data\backups\`. |
| `POST /api/backups` | Tạo ngay một bản sao lưu thủ công (`chill-coffee-manual-YYYY-MM-DD-HHmmss.json`). |
| `GET /api/backup/download` | Tải trực tiếp file sao lưu JSON hiện tại về trình duyệt. |
