import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "600"],
});

const notoKr = Noto_Sans_KR({
  variable: "--font-noto-kr",
  weight: ["400", "700", "900"],
  preload: false,
});

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "B.A. — Before AI | 100% 수공업 코드 증명서",
    template: "%s | B.A. Before AI",
  },
  description:
    "ChatGPT가 코드를 짜주기 전, 오직 스택오버플로우와 내 손가락으로 버텨낸 낭만의 시대를 증명합니다.",
  openGraph: {
    type: "website",
    siteName: "B.A. — Before AI",
    images: ["/api/og/~demo?era=ba"],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b0f0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${plexMono.variable} ${notoKr.variable} h-full antialiased`}>
      <body className="crt min-h-full flex flex-col">{children}</body>
    </html>
  );
}
