import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://cherrypicking-web-2.vercel.app'),
  title: '체리피킹 | 내 조건에 딱 맞는 청년 혜택 큐레이션',
  description:
    '20~30대를 위한 정부·지자체 복지 혜택과 학생 프로모션을 한눈에. 나이·지역·소득에 맞는 혜택을 쉽게 골라 담아보세요.',
  openGraph: {
    title: '체리피킹 | 내 조건에 딱 맞는 청년 혜택 큐레이션',
    description:
      '정부·지자체 복지부터 학생 프로모션까지, 내 조건에 맞는 혜택만 쏙쏙 골라보세요.',
    url: 'https://cherrypicking-web-2.vercel.app',
    siteName: '체리피킹',
    locale: 'ko_KR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: '체리피킹 | 내 조건에 딱 맞는 청년 혜택 큐레이션',
    description:
      '정부·지자체 복지부터 학생 프로모션까지, 내 조건에 맞는 혜택만 쏙쏙 골라보세요.',
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
