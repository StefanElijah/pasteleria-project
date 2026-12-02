import type { Metadata } from 'next';
import { Inter, Lato, Parisienne, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { Providers } from '@/components/providers';
import ThemeScope from '@/components/layout/ThemeScope';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700', '900'],
  variable: '--font-lato',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
});

const parisienne = Parisienne({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-parisienne',
});

export const metadata: Metadata = {
  title: 'Pastelería Mil Sabores',
  description: 'Los mejores pasteles artesanales',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body
        className={`${inter.variable} ${lato.variable} ${playfair.variable} ${parisienne.variable} store-theme`}
      >
        <ThemeScope />
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
