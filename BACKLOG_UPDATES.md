# 📋 CHIBI CLASH 6v6 — MASTER UPDATE BACKLOG & CHANGELOG

> **Quy tắc Lưu trữ Phiên bản (Bắt buộc từ Ver 1.6 trở đi):**
> Mỗi lần tiến hành cập nhật tính năng, thẻ bài, cân bằng chỉ số, giao diện hoặc hạ tầng mạng, toàn bộ thông tin thay đổi phải được ghi nhận đầy đủ vào đầu mục **Lịch Sử Phiên Bản** của file này theo chuẩn: **Mã phiên bản • Ngày giờ • Tóm tắt • Chi tiết Nội dung Mới • Tinh chỉnh Cân bằng • Thay đổi Kỹ thuật/Files • Kết quả Kiểm định**.

---

## 🐙 [Ver 1.9.1] — 2026-12-30 | Phát Hành Mã Nguồn Lên GitHub Public & Tích Hợp 1-Click Cloud Deploy

### 1. Tổng Quan Bản Cập Nhật
- Đẩy toàn bộ mã nguồn dự án lên GitHub Public Repository chính thức tại **`https://github.com/ThanhDM94/chibi-clash-6v6`**.
- Bổ sung `README.md` tích hợp nút **1-Click Deploy to Render** (`render.yaml` Blueprint) giúp khởi tạo máy chủ Webgame + WebSocket PvP chạy 24/7 miễn phí trên Cloud mà không phụ thuộc máy cá nhân.

### 2. Danh Sách File Thay Đổi
- `README.md` — Tài liệu hướng dẫn & nút bấm `Deploy to Render` 1-Click.
- `start-public.bat` — Tối ưu giao thức `--protocol http2` cho đường hầm Cloudflare.
- `BACKLOG_UPDATES.md` — Ghi nhận mốc phát hành GitHub `Ver 1.9.1`.

---

## 🌐 [Ver 1.9.0] — 2026-12-29 | Mở Cổng Public Playtest (Internet / LAN) & Đóng Gói Deploy Cloud 24/7

### 1. Tổng Quan Bản Cập Nhật
- Đưa game từ môi trường cục bộ (`127.0.0.1`) ra mạng công cộng (**Public HTTPS + Secure WebSocket `wss://`**) và mạng nội bộ (**Wi-Fi/LAN `0.0.0.0:4173`**) để nhiều người chơi từ điện thoại 4G/5G và máy tính khác có thể vào chơi thử đồng thời (cả **Đấu Bot AI** lẫn **Phòng PvP Thời gian thực**).
- Đóng gói hoàn chỉnh bộ cấu hình triển khai Cloud 24/7 (`package.json`, `Dockerfile`, `render.yaml`, `.gitignore`).

### 2. Chi Tiết Nâng Cấp Hạ Tầng, Bảo Mật & Hiệu Năng Mạng
- **Tối Ưu Tốc Độ Tải Mạng Di Động 4G (`assets/portraits/*.jpg`):**
  - Chuẩn hóa độ phân giải 24 ảnh chân dung về chuẩn Retina `560×560` chất lượng cao, giảm tổng dung lượng tải từ **`13.02 MB` xuống `2.04 MB`** (nhanh hơn **6.4 lần** khi người chơi mở link lần đầu trên điện thoại).
  - Bổ sung header `Cache-Control: public, max-age=86400` cho tài nguyên hình ảnh.
- **Gia Cố Bảo Mật Public Server (`server.mjs`, `src/server/wsServer.mjs`):**
  - Áp dụng danh sách trắng đường dẫn (`isAllowedPublicPath`) chặn truy cập trái phép file cấu hình/mã nguồn server từ Internet, thêm `X-Content-Type-Options: nosniff` và endpoint kiểm tra sức khỏe `/healthz`.
  - Giới hạn kích thước gói tin WebSocket chiều lên (`32 KB`) chống tràn bộ nhớ (DoS).
- **Hỗ Trợ Đa Kênh Truy Cập & Cloud Deploy 24/7:**
  - Mở lắng nghe `HOST=0.0.0.0` cho phép chơi qua mạng LAN/Wi-Fi nội bộ và đường hầm **Cloudflare Quick Tunnel (`https://*.trycloudflare.com` + `wss://`)**.
  - Tạo sẵn `package.json`, `Dockerfile` (`node:20-alpine`) và `render.yaml` để triển khai cố định 24/7 lên **Render / Railway / Fly.io** chỉ với 1 cú nhấp chuột từ GitHub.

### 3. Danh Sách File Thay Đổi
- `server.mjs`, `src/server/wsServer.mjs` — Mở `0.0.0.0`, whitelist bảo mật file tĩnh, caching header & giới hạn buffer WebSocket.
- `assets/portraits/*.jpg` — Tối ưu nén Retina 24 ảnh chân dung (`2.04 MB` tổng).
- `package.json`, `Dockerfile`, `render.yaml`, `.gitignore` — Cấu hình đóng gói Production Cloud.
- `BACKLOG_UPDATES.md` — Lưu trữ hồ sơ cập nhật `Ver 1.9.0`.

---

## 🖼️ [Ver 1.8.0] — 2026-12-29 | Đồng Bộ Hóa Toàn Diện Thiết Kế & Minh Họa Ver 2 Với Ver 1 (24/24 Manga Chibi Portraits)

### 1. Tổng Quan Bản Cập Nhật
- Đồng bộ 100% chất lượng minh họa và cấu trúc khung thẻ giữa nhóm **12 Nhân vật Core Ver 2** (`Rekka, Kazan, Akari, Hayate, Fujin, Rin, Roku, Dogu, Kohaku, Yuki, Shio, Coral`) + **`Goro`** với nhóm **Nhân vật Core Ver 1**.
- Loại bỏ hoàn toàn sự chênh lệch giữa ảnh vẽ Manga Chibi chi tiết và hình vector SVG phẳng trước đó: toàn bộ **24/24 Core** hiện đều sử dụng ảnh chân dung **Manga Chibi `.jpg` độ phân giải cao (`1024×1024`)** đồng nhất nét vẽ, ánh sáng và bảng màu Nguyên tố.

### 2. Chi Tiết Hạng Mục Đồng Bộ
- **Bộ 24/24 Ảnh Chân Dung `.jpg` Đồng Nhất (`assets/portraits/*.jpg`):**
  - Bổ sung ảnh chân dung AI Manga Chibi gốc cho `Goro` (`core_earth_striker.jpg`).
  - Tạo đầy đủ 12 ảnh chân dung Manga Chibi `.jpg` (`1024×1024`) cho 12 nhân vật Ver 2 (`core_*_2.jpg`) với bộ lọc bảo toàn tông da anime tự nhiên và hiệu ứng hào quang đúng Hệ (`Lửa / Gió / Đất / Nước`).
  - Áp dụng đồng bộ trên cả **Danh mục Phòng chờ**, **Bàn đấu 6v6**, **Thanh tiến trình Avatar SPD** và **Dải băng Ultimate Cut-in**.
- **Đồng Bộ Khung Thẻ & Bộ Lọc Dàn Tướng (`index.html`, `src/main.js`, `src/data/cards.js`):**
  - Gỡ bỏ huy hiệu phụ `NEW` lệch góc phải trên thanh tiêu đề `.tcg-top-header` của thẻ Ver 2 để toàn bộ 24 thẻ Core có cấu trúc đối xứng giống hệt nhau 100%.
  - Thay bộ lọc phân tách cũ bằng hệ thống lọc thống nhất theo **4 Nguyên tố (`6 tướng/hệ`)** và **3 Vai trò (`8 tướng/vai trò`)**.
  - Chuẩn hóa tên đội hình mẫu thành `6 Core — Liên Minh Phá Giáp`.

### 3. Danh Sách File Thay Đổi
- `assets/portraits/core_earth_striker.jpg` & `assets/portraits/core_*_2.jpg` — Đủ 24/24 file ảnh chân dung `.jpg` (`1024×1024`).
- `src/ui/cardArt.js` — Kích hoạt `HAS_JPG_PORTRAIT` cho toàn bộ 24 Core ID.
- `src/main.js`, `src/data/cards.js`, `index.html` — Đồng bộ header khung thẻ, bộ lọc Hệ/Vai trò và cửa sổ `📋 Nhật ký Update`.
- `BACKLOG_UPDATES.md` — Lưu trữ hồ sơ cập nhật `Ver 1.8.0`.

---

## 🎨 [Ver 1.7.0] — 2026-12-29 | Thiết Kế Lại Toàn Bộ Thẻ Bài Chuẩn Cyber-Manga Tech-TCG (1A + 2A + 3A)

### 1. Tổng Quan Bản Cập Nhật
- Tái thiết kế toàn diện ngôn ngữ thị giác cho **24 Thẻ Core** và **53 Thẻ Hỗ Trợ** dựa trên phân tích cấu trúc mẫu thẻ `WIZARD` (tỷ lệ tranh dọc lớn, khung vát góc đa giác `45°`, vạch mạch kỹ thuật và độ tương phản hai tông **Màu Hệ Rực Rỡ + Đen Tuyền `#090b10`**).
- Áp dụng trọn vẹn bộ phương án tối ưu thông tin **`1A + 2A + 3A`** đã thống nhất.

### 2. Chi Tiết Thay Đổi Thiết Kế & Tối Ưu Hóa Thông Tin
- **Đỉnh thẻ (Top Nameplate Header):** Đưa tên nhân vật/thẻ Hỗ trợ in hoa chữ đen đậm (`Black Uppercase`) lên thẳng gờ màu trên cùng của thẻ, xóa bỏ hoàn toàn thanh tên chắn ngang giữa thẻ.
- **Khung tranh dọc vát góc (`~68–72%` diện tích thẻ):** Mở rộng tỷ lệ khung tranh theo chiều dọc (`1 : 1.12` tại Lobby, `1 : 1.02` trên Sân đấu), cắt vát góc bát giác (`clip-path`) và gỡ toàn bộ badge che vùng đầu nhân vật.
- **Thanh Đèn 3 Nộ Bên Sườn (Side Tech-Energy Rail):** Tích hợp 3 nấc Nộ dạng đèn vuông kỹ thuật vào sát gờ sườn phải của khung tranh (nạp sáng từ dưới lên trên, nhấp nháy hào quang vàng khi đủ `3/3 Nộ`), tiết kiệm hẳn 1 tầng chiều cao thẻ.
- **Nhãn Bậc Thang Góc Trái Dưới Tranh (Stepped Tags):** Xếp 2 dải băng vát góc bậc thang ở mép trái dưới ảnh gồm Tag Hệ/Chỉ số phụ ở trên và Dải băng Vai trò (`⚔️ ATK / 🛡️ DEF / ✨ SUP` hoặc `TYPE: PHE MÌNH / ĐỊCH / TOÀN ĐỊCH`) ở dưới.
- **[1A] Hộp Chỉ Số Lớn `ATK/HP` Góc Phải Dưới (Hero Stat Box):** Hộp màu Hệ vát góc nổi bật ở góc phải dưới nền đen, hiển thị chữ lớn cặp chỉ số quyết định giao tranh **`ATK/HP`** (kèm huy hiệu **`🛡+Khiên`** nổi sát mép trên hộp khi có Khiên).
- **[2A] Vùng Nền Đen Góc Trái Dưới Theo Ngữ Cảnh (Context-Aware Bottom Left):**
  - *Tại Phòng chờ (Lobby):* Hiển thị trực tiếp **Tóm tắt Kỹ năng & Tên Tuyệt chiêu** chữ in hoa sắc nét trên nền đen như thẻ sưu tầm thực thụ.
  - *Trên Sân đấu (Battle Arena):* Tự động chuyển thành **Thanh tiến độ HP mảnh + `🛡DEF ⚡SPD` + Chip Buff/Debuff** gọn gàng.
- **[3A] Đồng Bộ 100% Sang 53 Thẻ Hỗ Trợ:** Áp dụng khung vát góc Tech-TCG (bao gồm tông Tím Neon `#c06cff` chuẩn mẫu `WIZARD` cho nhóm thẻ Trung lập/Combo và 4 màu Hệ cho nhóm thẻ Nguyên tố) trên cả Khay bài trên tay lẫn màn hình Deckbuilder 40 lá.

### 3. Danh Sách File Thay Đổi
- `styles.css` — Hệ thống biến màu Neon tương phản cao + bộ class `.tcg-top-header`, `.tcg-art-shell`, `.side-energy-rail`, `.stepped-tags`, `.tcg-bottom-hud`, `.hero-stat-box` và `.support-card` mới.
- `src/main.js` — Tái cấu trúc template render thẻ tại `renderLobby()`, `renderBoard()`, `renderHand()` và `renderDeckbuilder()`.
- `index.html` — Cập nhật nhãn phiên bản `VER 1.7` và cửa sổ tra cứu nhanh `📋 Nhật ký Update`.
- `BACKLOG_UPDATES.md` — Lưu trữ hồ sơ cập nhật `Ver 1.7.0`.

---

## 🚀 [Ver 1.6.0] — 2026-12-29 | Bản Mở Rộng Season 1 (+12 Core Mới & +20 Thẻ Hỗ Trợ Mới)

### 1. Tổng Quan Bản Cập Nhật
- Mở rộng gấp đôi kho tướng từ **12 → 24 Nhân vật Core** (mỗi cặp `Nguyên tố × Vai trò` hiện có **2 nhân vật** với lối chơi đối lập, tạo chiều sâu khắc chế đa dạng).
- Mở rộng kho bài chiến thuật từ **33 → 53 Thẻ Hỗ Trợ** (`+20` thẻ mới, mỗi hệ 9 thẻ + 17 thẻ Trung lập/Vai trò/Chiến thuật/Combo).
- Bổ sung cơ chế thẻ Hỗ trợ diện rộng lên đối phương **`ALL_ENEMIES`** (4 thẻ mới) và **5 điều kiện kích hoạt `★ SYNERGY!` mới**.
- Thiết kế bộ **12 Artwork Manga Chibi Cel-Shaded** riêng cho 12 tướng mới, thêm bộ lọc `★ Mới Season 1 (12)` tại Phòng chờ và nút **📋 Nhật ký Update** ngay trong game.
- Khởi tạo hệ thống lưu trữ cập nhật chuẩn hóa (`BACKLOG_UPDATES.md`).

### 2. Danh Sách 12 Nhân Vật Core Mới (Season 1)

| Mã ID | Tên & Danh hiệu | Hệ / Vai trò | Chỉ số (`HP/ATK/DEF/SPD`) | Đòn Cơ Bản (+1 Nộ) | Tuyệt Chiêu (3 Nộ — Ultimate) |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `core_fire_striker_2` | **Rekka** — *Kiếm Khách Diễm Dương* | 🔥 Lửa / ⚔️ Công | `23 / 14 / 3 / 15` | `1.0x ATK`; mục tiêu `<50% HP` nhận thêm `+4` sát thương | **Nhật Thực Trảm:** `[SNIPE]` `1.6x ATK` vào địch HP thấp nhất; nếu hạ gục (KO) tự hồi `6 HP` & `+1 Nộ` |
| `core_fire_tank_2` | **Kazan** — *Võ Sư Lò Rèn* | 🔥 Lửa / 🛡️ Thủ | `36 / 9 / 8 / 7` | `1.0x ATK`, tự tạo `4 Khiên` & Phản `2` sát thương turn này | **Giáp Lửa Phản Chấn:** Tạo `10 Khiên`, `+3 ATK (2T)`, Phản `4` sát thương + đánh `1.2x ATK` |
| `core_fire_tactician_2` | **Akari** — *Phù Thủy Pháo Hoa* | 🔥 Lửa / ✨ Hỗ trợ | `25 / 10 / 4 / 14` | Phá `4 Khiên`, gây `0.95x ATK` + `Thiêu đốt (2 dame, 2T)` | **Lễ Hội Pháo Hoa:** `[AOE]` Phá `5 Khiên` toàn sân địch, gây `0.85x ATK` lan & `-2 DEF (2T)` |
| `core_wind_striker_2` | **Hayate** — *Cung Thủ Ưng Tiễn* | 🌪️ Gió / ⚔️ Công | `22 / 12 / 3 / 17` | `1.0x ATK` & tự `+3 SPD (1T)` | **Mưa Tên Bão Táp:** `[AOE][PIERCE]` `0.9x ATK` toàn sân địch (xuyên `40% DEF`) & tự `+3 ATK (2T)` |
| `core_wind_tank_2` | **Fujin** — *Hộ Pháp Lôi Phong* | 🌪️ Gió / 🛡️ Thủ | `34 / 10 / 7 / 11` | `1.0x ATK`, tự tạo `4 Khiên` & `-2 SPD` mục tiêu `(1T)` | **Lồng Gió Phong Ấn:** Tạo `10 Khiên`, trừ `-1 Nộ` & gây `1.2x ATK` mục tiêu + `-3 ATK (2T)` địch ATK cao nhất |
| `core_wind_tactician_2` | **Rin** — *Điệp Viên Chuông Gió* | 🌪️ Gió / ✨ Hỗ trợ | `25 / 10 / 4 / 17` | `+3 ATK (1T)` & `+1 Nộ` (nếu `<2 Nộ`) cho đồng minh ATK cao nhất + `0.9x ATK` | **Mật Lệnh Tập Kích:** `[SNIPE]` Cả đội `+3 SPD & +2 ATK (1T)`, ám sát địch HP thấp nhất `1.25x ATK` |
| `core_earth_striker_2` | **Roku** — *Võ Sĩ Nham Quyền* | 🪨 Đất / ⚔️ Công | `26 / 12 / 5 / 10` | Tạo `3 Khiên` + đấm `1.0x ATK` (`+50%` Khiên đang có thành dame, tối đa `+5`) | **Thiên Thạch Giáng Thế:** `[PIERCE]` Tạo `6 Khiên` + nện `1.45x ATK` (`+50%` Khiên, tối đa `+8`) xuyên `50% DEF` |
| `core_earth_tank_2` | **Dogu** — *Thần Tượng Cổ Đại* | 🪨 Đất / 🛡️ Thủ | `35 / 9 / 8 / 7` | Tạo `4 Khiên` cho đồng minh `%HP` thấp nhất + `1.0x ATK` | **Hào Quang Cổ Thạch:** Hồi `5 HP`, tạo `4 Khiên` & xóa `1 Debuff` toàn đội + gây `1.0x ATK` |
| `core_earth_tactician_2` | **Kohaku** — *Giả Kim Sư Hổ Phách* | 🪨 Đất / ✨ Hỗ trợ | `27 / 11 / 5 / 13` | `1.0x ATK` + giảm `-2 ATK & -2 SPD` mục tiêu `(2T)` | **Phong Ấn Hổ Phách:** `[SNIPE]` Tạo `6 Khiên`, bắn địch HP thấp nhất `1.4x ATK` + `Choáng (1T)` |
| `core_water_striker_2` | **Yuki** — *Kiếm Nữ Tuyết Hoa* | 💧 Nước / ⚔️ Công | `23 / 13 / 3 / 15` | `1.0x ATK` + giảm `-3 SPD` mục tiêu `(1T)` | **Tuyệt Kỹ Băng Tinh:** `[PIERCE]` `1.55x ATK` (xuyên `60% DEF`); mục tiêu đang có Debuff nhận thêm `+5` sát thương |
| `core_water_tank_2` | **Shio** — *Vệ Binh Hải Lưu* | 💧 Nước / 🛡️ Thủ | `34 / 9 / 8 / 8` | `1.0x ATK`, tạo `4 Khiên` & gắn `1 tầng Độc (1T)` | **Xoáy Nước Đại Dương:** `[AOE]` Tự hồi `6 HP` & `5 Khiên`, đánh lan `0.75x ATK` & `-2 ATK (2T)` toàn sân địch |
| `core_water_tactician_2` | **Coral** — *Công Chúa San Hô* | 💧 Nước / ✨ Hỗ trợ | `28 / 10 / 5 / 15` | Tạo `5 Khiên` & `+3 ATK (1T)` cho đồng minh ATK cao nhất + `0.95x ATK` | **Vương Miện Đại Dương:** Hồi `4 HP`, tạo `5 Khiên` & `+1 Nộ` toàn đội + gây `0.9x ATK` |

### 3. Danh Sách 20 Thẻ Hỗ Trợ Mới (Nâng Tổng Lên 53 Thẻ)

| Mã ID | Tên Thẻ | Hệ | Bước Lật / Mục Tiêu | Hiệu Ứng Cơ Bản | Hiệu Ứng `★ SYNERGY!` |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `sup_fire_06` | **Huyết Hỏa Cuồng Nộ** | 🔥 | B1 / Phe mình | `+5 ATK (1T)`, mất `2 HP` cuối lượt | Core Lửa: Hồi ngay `4 HP` trước khi đánh |
| `sup_fire_07` | **Vòng Lửa Phản Kích** | 🔥 | B1 / Phe mình | Tạo `4 Khiên` & Phản `3` sát thương | Core Lửa: `+3 ATK (1T)` |
| `sup_fire_08` | **Mưa Tàn Tro** | 🔥 | B2 / **Toàn địch** | Phá `3 Khiên` toàn bộ địch | `≥2` Core Lửa: Gắn `Thiêu đốt (2 dame, 1T)` toàn sân địch |
| `sup_fire_09` | **Châm Ngòi Nổ** | 🔥 | B2 / Địch | `-3 DEF (1T)` lên địch | Địch đang dính `Thiêu đốt`: Kích nổ ngay `-4 HP` |
| `sup_wind_06` | **Lưỡi Gió Xuyên Tâm** | 🌪️ | B1 / Phe mình | `+3 SPD (1T)` & xuyên `50% DEF` | Core Gió: `+3 ATK (1T)` |
| `sup_wind_07` | **Áo Choàng Khinh Công** | 🌪️ | B1 / Phe mình | Tạo `5 Khiên` & `+3 SPD (1T)` | Core Gió: Giải toàn bộ Debuff |
| `sup_wind_08` | **Ngược Gió Trói Chân** | 🌪️ | B2 / **Toàn địch** | `-2 SPD (1T)` toàn bộ địch | `≥2` Core Gió: Tổng `-4 SPD (1T)` toàn sân địch |
| `sup_wind_09` | **Đoạt Khí Trảm** | 🌪️ | B2 / Địch | `-3 ATK (1T)` & trừ `-1 Nộ` địch | `≥2` Core Gió: Đồng minh SPD cao nhất `+1 Nộ` |
| `sup_earth_06` | **Nham Thạch Tụ Lực** | 🪨 | B1 / Phe mình | Tạo `5 Khiên` & `+2 ATK (2T)` | Core Đất: Nhận tổng `9 Khiên` |
| `sup_earth_07` | **Trọng Lực Ngàn Cân** | 🪨 | B2 / **Toàn địch** | `-2 DEF (1T)` toàn bộ địch | `≥2` Core Đất: Giảm thêm `-2 SPD (1T)` toàn sân địch |
| `sup_earth_08` | **Cọc Đá Phong Tỏa** | 🪨 | B2 / Địch | `-3 SPD & -2 DEF (1T)` lên địch | `≥2` Core Đất: Phá thêm `5 Khiên` địch |
| `sup_earth_09` | **Thành Trì Bất Động** | 🪨 | B1 / Phe mình | `+4 DEF (2T)` & Giải `1 Debuff` | Core Đất: Hồi thêm `5 HP` |
| `sup_water_06` | **Giọt Sương Tĩnh Tâm** | 💧 | B1 / Phe mình | Hồi `5 HP` & `+2 DEF (2T)` | Core Nước: `+1 Nộ` ngay |
| `sup_water_07` | **Băng Phong Tê Cóng** | 💧 | B2 / Địch | `-4 SPD (1T)` lên địch | Địch đang có Debuff: Trừ `-1 Nộ` & `-2 ATK (1T)` |
| `sup_water_08` | **Sương Độc Lan Tỏa** | 💧 | B2 / **Toàn địch** | `-2 ATK (1T)` toàn bộ địch | `≥2` Core Nước: Gắn `1 tầng Độc (2T)` lên địch HP cao nhất |
| `sup_water_09` | **Thủy Kính Hộ Thân** | 💧 | B1 / Phe mình | Tạo `5 Khiên` & hồi `3 HP` | Core Nước: Phản `3` sát thương turn này |
| `sup_role_09` | **Ấn Ký Truy Sát** | ✨ | B1 / Phe mình | `+3 ATK (1T)` & đòn tới có `[SNIPE]` | Vai trò Hỗ trợ: `+1 Nộ & +3 SPD (1T)` |
| `sup_tac_03` | **Tinh Binh Cộng Hưởng** | ✨ | B1 / Phe mình | `+3 ATK (1T)` & tạo `3 Khiên` | Đội `≤4 Core`: Cộng thêm `+2 ATK & +3 SPD (1T)` |
| `sup_tac_04` | **Lật Kèo Sinh Tử** | ✨ | B1 / Phe mình | Hồi `5 HP` & tạo `5 Khiên` | HP Người chơi `≤25`: `+1 Nộ & +4 ATK (1T)` |
| `sup_combo_03` | **Tam Tinh Trận** | ✨ | B1 / Cả đội | `+1 ATK (1T)` & `2 Khiên` toàn đội | Lá Hỗ trợ thứ `3+` trong turn: Cả đội `+2 SPD` & hồi `3 HP` |

### 4. Tinh Chỉnh Cân Bằng & Kết Quả Kiểm Định 1.000 Ván (Ver 1.6)
- **Tăng nhẹ `Tsubasa`** (`ATK 10 → 11`, hệ số `0.9x → 0.95x`) và **`Mina`** (`ATK 9 → 10`, cơ bản `1.0x`, Ult `0.8x`) để đồng bộ sức mạnh nhóm Hỗ trợ cũ với thế hệ Season 1.
- **Kết quả kiểm định 1.000 trận (`simulate_1000_games.mjs`):**
  - **Công bằng hai phe:** `P1 51.2%` – `P2 48.7%`, thời lượng trung bình **`6.71 Turn`**.
  - **Tam giác 3 Vai trò cân bằng tuyệt đối:** `STRIKER 50.3%` • `TANK 50.8%` • `TACTICIAN 50.0%`.
  - **Vòng 4 Nguyên tố cân bằng chặt:** `FIRE 49.7%` • `WIND 49.4%` • `WATER 49.1%` • `EARTH 53.3%`.
  - **Quy mô đội hình chuẩn (`3–6 Core`):** `3 Core (40.9%)`, `4 Core (56.1%)`, `5 Core (58.0%)`, `6 Core (45.0%)`.
  - **53/53 thẻ Hỗ trợ** đều được sử dụng tích cực với tỷ lệ kích hoạt **Synergy đạt `63.9%`**.

### 5. Danh Sách File Thay Đổi
- `src/data/cards.js` — Nâng cấp lên 24 Core Cards, 53 Support Cards và 5 Preset Teams.
- `src/engine/gameEngine.js` — Hỗ trợ `ALL_ENEMIES`, 5 điều kiện Synergy mới và 11 thuộc tính kỹ năng mới của Season 1.
- `src/engine/botAI.js` — Cập nhật AI 3 cấp độ biết sắp thứ tự thẻ `Tam Tinh Trận`, kích nổ Thiêu đốt và buff Khiên cho `Roku`.
- `src/ui/cardArt.js` — Bộ dựng Artwork Manga Chibi Cel-Shaded cho 12 nhân vật mới + Emblem bão xoáy cho thẻ `ALL_ENEMIES`.
- `index.html`, `styles.css`, `src/main.js` — Bộ lọc tướng theo Hệ / Season 1 Mới, hỗ trợ chọn nhanh thẻ `ALL_ENEMIES` và cửa sổ `📋 Nhật ký Update`.
- `BACKLOG_UPDATES.md` — File lưu trữ lịch sử cập nhật chính thức của dự án.

---

## ⚡ [Ver 1.5.0] — 2026-12-29 | Manga Chibi Art, Deckbuilder 40 Lá & Realtime PvP Room
- **Hình ảnh & Nghe nhìn (Phase 2):** Tích hợp bộ chân dung Manga Chibi (`assets/portraits/*.jpg`), dải băng **Ultimate Cut-in**, hiệu ứng chém theo Nguyên tố, bộ âm thanh Web Audio API (`src/ui/soundEngine.js`) và Hướng dẫn nhanh 60 giây.
- **Deckbuilder & Bot 3 Cấp (Phase 1):** Mở rộng từ 20 lên 33 lá Hỗ trợ, giao diện tự xây bộ bài 40 lá (`0–3` bản sao/tên), lưu 3 slot đội hình vào `localStorage`, Bot AI 3 cấp độ (`Dễ / Trung bình / Khó`).
- **Kiểm định 1.000 Game (Phase 3):** Cân bằng Patch `v1.0.3` (`P1 50.1% – P2 49.7%`, nâng Cộng hưởng Tinh gọn mỗi ô trống lên `+15% HP, +13.5% ATK, +9% DEF`).
- **Phòng PvP Thời gian thực (Phase 4 & 5):** Xây dựng WebSocket Server thuần Node.js (`src/server/wsServer.mjs`) + `PvpRoomManager` (`src/server/pvpRoomManager.mjs`) chống lộ bài 100% (Fog-of-War), hỗ trợ Mã phòng 6 ký tự, Ghép nhanh, Emote, Rematch và Reconnect.

---

## 🛠️ [Ver 1.0.0 → 1.0.1] — 2026-12-28 | Khởi Tạo Prototype & Luật Cốt Lõi
- Chốt thiết kế cốt lõi: Đấu thẻ bài `6v6` đồng thời tối đa `10 Turn` (`50s/turn`), `50 HP` mỗi người chơi, bộ bài `40` lá Hỗ trợ rút `5` lá/lượt (Turn 9–10 Pha Sinh Tử).
- Hoàn thiện hệ thống Khắc Kép (`+25%` Hệ + `+25%` Vai trò = `+50% SUPER COUNTER`), quy tắc Overkill tối đa `6 + 4 KO Bonus`, hồi sinh sau `2 turn` giữ nguyên thanh Nộ và bố cục Mobile-First.

---

## 📝 Mẫu Ghi Nhận Cho Các Bản Cập Nhật Tiếp Theo (Template)
```markdown
## 🚀 [Ver X.Y.Z] — YYYY-MM-DD | Tên Bản Cập Nhật
### 1. Tổng Quan
### 2. Nội Dung Mới (Core / Support / Chế Độ Chơi)
### 3. Tinh Chỉnh Cân Bằng & Số Liệu Kiểm Định
### 4. Danh Sách File Thay Đổi
```
