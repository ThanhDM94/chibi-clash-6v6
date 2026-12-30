# ⚔️ Chibi Clash 6v6 — Cyber-Manga Tactical Card Battler (Ver 1.9)

**Chibi Clash 6v6** là webgame đấu thẻ bài chiến thuật đồng thời tốc độ cao (`2–4 phút/ván`, tối đa `10 Turn`), thiết kế chuẩn **Mobile-First Cyber-Manga Tech-TCG**, hỗ trợ cả **Đấu Bot AI (3 cấp độ)** và **Phòng Đấu PvP Thời Gian Thực (Server-Authoritative WebSocket)**.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/ThanhDM94/chibi-clash-6v6)

---

## 🌟 Tính Năng Cốt Lõi
- **24 Nhân vật Core (4 Nguyên tố × 3 Vai trò × 2 Lối chơi):** Đầy đủ chân dung Manga Chibi sắc nét, thanh đèn 3 Nộ kích hoạt **Ultimate Cut-in** và quy tắc *Hồi sinh giữ nguyên Nộ* giúp lật kèo kịch tính.
- **53 Thẻ Hỗ Trợ & Deckbuilder 40 Lá:** Miễn phí 100% Mana, rút 5 lá mới mỗi lượt, kích hoạt **★ SYNERGY!** theo Hệ / Vai trò / Chuỗi Combo (Turn 9–10 bước vào *Pha Sinh Tử*).
- **Khắc Kép Cộng Dồn (`+50% SUPER COUNTER`):**
  - Vòng Nguyên tố (`+25%`): `🔥 Lửa > 🌪️ Gió > 🪨 Đất > 💧 Nước > 🔥 Lửa`
  - Tam giác Vai trò (`+25%`): `🛡️ Phòng thủ > ⚔️ Tấn công > ✨ Hỗ trợ > 🛡️ Phòng thủ`
- **Cộng Hưởng Tinh Gọn (1–6 Core):** Mỗi ô trống tăng `+15% HP, +13.5% ATK, +9% DEF & +SPD` cho toàn đội ra sân.
- **Realtime WebSocket PvP Room (`/ws`):** Tạo Mã Phòng 6 ký tự mời bạn bè, Ghép trận nhanh, Giấu bài tuyệt đối trên Server (**Fog-of-War 100%**), Biểu cảm nhanh và tự động kết nối lại (`Reconnect`).

---

## 🚀 Triển Khai Cloud 24/7 (1-Click Render / Railway / Docker)

### Cách 1: 1-Click Deploy miễn phí lên Render.com (Khuyên dùng)
1. Bấm nút **Deploy to Render** ở đầu trang (hoặc mở: `https://render.com/deploy?repo=https://github.com/ThanhDM94/chibi-clash-6v6`).
2. Đăng nhập Render → bấm **Apply** (Render tự động đọc file `render.yaml` và cấp link `https://chibi-clash-6v6.onrender.com` hỗ trợ sẵn cả Web lẫn WebSocket PvP 24/7!).

### Cách 2: Chạy trực tiếp trên máy cá nhân (Zero Dependencies — Chỉ cần Node.js 18+)
```bash
node server.mjs
# Mở trình duyệt tại http://127.0.0.1:4173
```
*(Trên Windows, có thể nhấp đúp `start-public.bat` để tự động mở kèm link Public `trycloudflare.com`.)*

### Cách 3: Chạy bằng Docker
```bash
docker build -t chibi-clash-6v6 .
docker run -p 4173:4173 chibi-clash-6v6
```

---

## 📋 Lịch Sử Cập Nhật (Backlog)
Xem chi tiết toàn bộ lịch sử phát triển và cân bằng 1.000 trận tại [BACKLOG_UPDATES.md](./BACKLOG_UPDATES.md).
