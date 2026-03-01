// src/app/layout.tsx
// ルートレイアウト

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Physique AI Coach',
  description: 'フィジーク大会特化 AIコーチ',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&family=DM+Mono:wght@300;400&family=Outfit:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{
        margin: 0,
        background: '#0A0806',
        color: '#F4EFE6',
        fontFamily: "'Outfit', sans-serif",
        fontWeight: 300,
      }}>
        {children}
      </body>
    </html>
  );
}
