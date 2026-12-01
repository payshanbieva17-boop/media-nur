import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Медиа НУР — учёт заявок',
  description: 'Заявки на съёмку и статистика за месяц',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="icon" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon-w.png`} />
      </head>
      <body>{children}</body>
    </html>
  );
}
