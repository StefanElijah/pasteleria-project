'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Applies the storefront palette to <body> so that portaled UI
 * (sheets, dropdowns, selects, dialogs) also receives the theme.
 * The admin keeps the original neutral shadcn palette.
 */
export default function ThemeScope() {
  const pathname = usePathname();

  useEffect(() => {
    const isAdmin = pathname.startsWith('/admin');
    document.body.classList.toggle('admin-theme', isAdmin);
    document.body.classList.toggle('store-theme', !isAdmin);
  }, [pathname]);

  return null;
}
