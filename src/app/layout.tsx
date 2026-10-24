import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'WeduLab 教学工具集 — 交互式教学实验平台',
  description:
    'WeduLab 交互式教学工具集：涵盖物理、化学、生物、地理、数学与历史 34 个可动手探究的 3D/2D 课堂实验。',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/assets/index-DSYFP3J2.css" />
      </head>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
