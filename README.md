# Nihongo Battle (日本語バトル)

Game đấu trí từ vựng tiếng Nhật 1v1 thời gian thực theo trình độ **JLPT N5 – N1** (Next.js App Router + Native WebSocket Server).

## Chạy nhanh trên máy cá nhân

Click đúp file `start.bat` hoặc chạy:

```powershell
npm.cmd run dev
```

Mở trình duyệt tại `http://localhost:3000/battle`.

---

## Deploy miễn phí 24/7 (Render + Vercel)

### Bước 1: Đẩy code lên GitHub
Tạo 1 repository mới trên [github.com/new](https://github.com/new) (ví dụ `nihongo-battle`), sau đó chạy trong thư mục dự án:

```powershell
git remote add origin https://github.com/<ten-github-cua-ban>/nihongo-battle.git
git branch -M main
git push -u origin main
```

### Bước 2: Deploy WebSocket Server lên Render (Free)
1. Vào [dashboard.render.com](https://dashboard.render.com) → chọn **New +** → **Blueprint**.
2. Chọn repository `nihongo-battle` của bạn → Render sẽ tự đọc file `render.yaml` và cấu hình sẵn gói **Free**, Node `22.19.0`, lệnh `npm run start:ws` và health check `/api/v1/health`.
3. Bấm **Apply** và chờ deploy xong → copy URL dạng:
   `https://nihongo-battle-ws.onrender.com`

### Bước 3: Deploy Frontend lên Vercel (Free)
1. Vào [vercel.com/new](https://vercel.com/new) → Import repository `nihongo-battle`.
2. Ở mục **Environment Variables**, thêm 2 biến sau (thay bằng URL Render của bạn ở Bước 2):
   - `NEXT_PUBLIC_BATTLE_API_URL` = `https://nihongo-battle-ws.onrender.com`
   - `NEXT_PUBLIC_BATTLE_WS_URL` = `wss://nihongo-battle-ws.onrender.com`
3. Bấm **Deploy** → xong là bạn có link `https://<ten-du-an>.vercel.app/battle` gửi cho bất kỳ ai chơi 24/7!

> **Lưu ý gói Free của Render:** Nếu 15 phút không có người chơi, Render sẽ tự tạm ngủ. Người đầu tiên vào lại sẽ chờ ~30–50 giây để server thức dậy.
