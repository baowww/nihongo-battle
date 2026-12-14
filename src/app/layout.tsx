import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-vn",
});

const notoJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["500", "700", "900"],
  variable: "--font-jp",
});

export const metadata: Metadata = {
  title: "Nihongo Battle — Đấu trí từ vựng tiếng Nhật JLPT N5–N1",
  description:
    "Đấu trí từ vựng tiếng Nhật 1v1 thời gian thực theo trình độ JLPT N5 đến N1. Trả lời nhanh để tung đòn, tích combo và leo bảng xếp hạng tháng!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${notoJp.variable}`}>
      <body className="min-h-screen bg-[#fdf0d5] text-[#18181b] antialiased selection:bg-[#e63946] selection:text-white">
        {children}
      </body>
    </html>
  );
}
