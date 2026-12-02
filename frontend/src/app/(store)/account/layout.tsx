'use client';
import { useRequireAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Package, User as UserIcon, MapPin, Ticket, Coins } from 'lucide-react';

const NAV_ITEMS = [
    { label: 'Mis pedidos', href: '/account/orders', icon: Package },
    { label: 'Direcciones', href: '/account/addresses', icon: MapPin },
    { label: 'Mis cupones', href: '/account/cupones', icon: Ticket },
    { label: 'Mis puntos', href: '/account/puntos', icon: Coins },
    { label: 'Perfil', href: '/account/profile', icon: UserIcon },
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
    const { user, isLoading } = useRequireAuth();
    const pathname = usePathname();

    if (isLoading) {
        return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;
    }

    if (!user) return null;

    return (
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12 md:px-16 lg:px-24 xl:px-28 2xl:px-32">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
                <aside className="md:col-span-1">
                    <nav className="space-y-1">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold-dark">
                            Mi cuenta
                        </p>
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${isActive ? 'bg-blush/50 text-wine font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                </aside>
                <main className="md:col-span-3">{children}</main>
            </div>
        </div>
    );
}
