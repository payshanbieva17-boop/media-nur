import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Медиа НУР — учёт заявок',
  description: 'Заявки на съёмку и статистика за месяц',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
