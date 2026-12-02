'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Search, User, LogOut, ShieldCheck, ChevronDown, ChevronLeft } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useSearch } from '@/hooks/useSearch';
import api from '@/lib/axios';
import CartSheet from '@/components/cart/CartSheet';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetClose,
} from '@/components/ui/sheet';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Category, User as AppUser } from '@/types';

function UserMenu({ user, onLogout }: { user: AppUser | null; onLogout: () => void }) {
    return user ? (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    <span className="text-sm sm:text-base hidden sm:inline">{user.primerNombre} {user.primerApellido?.charAt(0)}.</span>
                    {user.rol === 'ADMIN' && <ShieldCheck className="w-4 h-4 text-gold-dark" />}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {user.rol === 'ADMIN' ? (
                    <DropdownMenuItem asChild>
                        <Link href="/admin">Panel Administrador</Link>
                    </DropdownMenuItem>
                ) : (
                    <>
                        <DropdownMenuItem asChild>
                            <Link href="/account/profile">Mi Perfil</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/account/orders">Mis Pedidos</Link>
                        </DropdownMenuItem>
                    </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout} className="text-destructive">
                    <LogOut className="w-4 h-4 mr-2" /> Cerrar sesión
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    ) : (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                    <User className="w-5 h-5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/auth/login">Iniciar sesión</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/auth/register">Registrarse</Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function Navbar() {
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showMobileCategories, setShowMobileCategories] = useState(false);
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const pathname = usePathname();
    const router = useRouter();
    const { user, logout } = useAuthStore();
    const { searchTerm, setSearchTerm, suggestions, isSearching } = useSearch();
    const searchRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const { data } = await api.get('/categories?activo=true');
                setCategories(data);
            } catch (error) {
                console.error('Error cargando categorías:', error);
            } finally {
                setIsLoadingCategories(false);
            }
        };
        fetchCategories();
    }, [pathname]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            router.push(`/buscar?q=${encodeURIComponent(searchTerm.trim())}`);
            setSearchTerm('');
            setShowSuggestions(false);
        }
    };

    const handleSuggestionClick = (slug: string) => {
        router.push(`/products/${slug}`);
        setSearchTerm('');
        setShowSuggestions(false);
    };

    const handleLogout = () => {
        logout();
        router.push('/');
    };

    const navLinks = [
        { href: '/', label: 'Inicio' },
        { href: '/products', label: 'Productos' },
        { href: '/nosotros', label: 'Nosotros' },
        { href: '/contacto', label: 'Contacto' },
    ];

    return (
        <nav className="sticky top-0 z-50 border-b border-sand/70 bg-cream/90 backdrop-blur-md">
            <div className="container mx-auto px-3 sm:px-6 md:px-12 lg:px-20 xl:px-24 2xl:px-28">
                <div className="flex items-center h-[4.5rem] gap-3 sm:gap-4">
                    {/* Logo */}
                    <Link href="/" className="flex items-center shrink-0 transition-opacity hover:opacity-90">
                        <Image
                            src="https://res.cloudinary.com/dtkxwlj5g/image/upload/q_auto/f_auto/v1780357889/logo_pasteleria_sin_fondo_asbb6y.png"
                            alt="Pastelería Mil Sabores"
                            width={238}
                            height={253}
                            priority
                            className="h-12 sm:h-14 lg:h-16 w-auto"
                        />
                    </Link>

                    {/* Desktop Navigation (lg+) */}
                    <div className="hidden lg:flex items-center space-x-1 sm:space-x-3 lg:space-x-5 ml-4">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={`relative px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors after:absolute after:bottom-0 after:left-3 after:right-3 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:text-wine hover:after:scale-x-100 sm:text-xs ${pathname === link.href ? 'text-wine after:scale-x-100' : 'text-chocolate/75'}`}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="flex items-center gap-1 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-chocolate/75 hover:text-wine sm:text-xs">
                                    Categorías <ChevronDown className="w-4 h-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="w-56 border border-sand/80">
                                <DropdownMenuLabel className="font-heading text-sm text-wine">Todas las categorías</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {isLoadingCategories ? (
                                    <DropdownMenuItem disabled>Cargando...</DropdownMenuItem>
                                ) : categories.length === 0 ? (
                                    <DropdownMenuItem disabled>No hay categorías</DropdownMenuItem>
                                ) : (
                                    categories.map((cat) => (
                                        <DropdownMenuItem key={cat.id} asChild>
                                            <Link href={`/categoria/${cat.slug}`} className="cursor-pointer">
                                                {cat.nombre}
                                            </Link>
                                        </DropdownMenuItem>
                                    ))
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    {/* Spacer */}
                    <div className="flex-1" />

                    {/* Desktop Search (lg+) */}
                    <div className="hidden lg:flex relative" ref={searchRef}>
                        <form onSubmit={handleSearchSubmit} className="flex">
                            <Input
                                type="search"
                                placeholder="Buscar productos..."
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    if (e.target.value.length > 1) setShowSuggestions(true);
                                    else setShowSuggestions(false);
                                }}
                                className="w-40 rounded-r-none border-sand bg-warm-white/80 lg:w-80 xl:w-96"
                            />
                            <Button type="submit" variant="default" className="rounded-l-none px-4" aria-label="Buscar">
                                <Search className="w-4 h-4" />
                            </Button>
                        </form>
                        {showSuggestions && (
                            <div className="absolute top-full left-0 right-0 mt-2 z-50 max-h-80 min-w-[200px] overflow-y-auto rounded-2xl border border-sand/80 bg-popover shadow-xl">
                                {isSearching ? (
                                    <div className="p-3 text-center text-sm text-muted-foreground">Buscando...</div>
                                ) : suggestions.length > 0 ? (
                                    <>
                                        {suggestions.map((product) => (
                                            <div
                                                key={product.id}
                                                className="flex cursor-pointer items-center gap-3 p-2.5 transition-colors hover:bg-blush/35"
                                                onClick={() => handleSuggestionClick(product.slug)}
                                            >
                                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                                                    {(() => {
                                                        const img = product.imagenPrincipal || product.imagenes?.[0];
                                                        return img ? (
                                                            <Image
                                                                src={img}
                                                                alt={product.nombre}
                                                                fill
                                                                className="object-cover"
                                                                sizes="40px"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                                                <Search className="w-4 h-4" />
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium text-foreground">{product.nombre}</p>
                                                    <p className="text-xs text-muted-foreground">${product.precio.toLocaleString()}</p>
                                                </div>
                                            </div>
                                        ))}
                                        <div
                                            className="cursor-pointer border-t border-border/70 p-2.5 text-center text-sm font-medium text-wine transition-colors hover:bg-blush/35"
                                            onClick={() => router.push(`/buscar?q=${encodeURIComponent(searchTerm)}`)}
                                        >
                                            Ver todos los resultados
                                        </div>
                                    </>
                                ) : searchTerm.length > 1 ? (
                                    <div className="p-3 text-center text-sm text-muted-foreground">No se encontraron productos</div>
                                ) : null}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5 ml-2 lg:ml-6">
                        <CartSheet />
                        <UserMenu user={user} onLogout={handleLogout} />
                    </div>

                    {/* Mobile menu drawer (lg-) */}
                    <Sheet onOpenChange={(open) => { if (!open) setShowMobileCategories(false); }}>
                        <SheetTrigger asChild>
                            <button className="lg:hidden rounded-full p-2 text-chocolate transition-colors hover:bg-blush/40" aria-label="Abrir menú">
                                <Menu className="w-6 h-6" />
                            </button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-4/5 max-w-sm border-sand bg-cream">
                            {showMobileCategories ? (
                                <>
                                    <SheetHeader>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => setShowMobileCategories(false)}
                                            >
                                                <ChevronLeft className="w-5 h-5" />
                                            </Button>
                                            <SheetTitle className="text-xl text-wine">Categorías</SheetTitle>
                                        </div>
                                    </SheetHeader>
                                    <div className="px-6 py-4 space-y-1">
                                        {isLoadingCategories ? (
                                            <p className="py-2 text-sm text-muted-foreground">Cargando...</p>
                                        ) : categories.length === 0 ? (
                                            <p className="py-2 text-sm text-muted-foreground">No hay categorías</p>
                                        ) : (
                                            categories.map((cat) => (
                                                <SheetClose key={cat.id} asChild>
                                                    <Link
                                                        href={`/categoria/${cat.slug}`}
                                                        className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40"
                                                    >
                                                        {cat.nombre}
                                                    </Link>
                                                </SheetClose>
                                            ))
                                        )}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <SheetHeader>
                                        <SheetTitle className="text-2xl text-wine">Menú</SheetTitle>
                                    </SheetHeader>
                                    <div className="px-6 py-4 space-y-1">
                                        <form onSubmit={handleSearchSubmit} className="flex mb-3">
                                            <Input
                                                type="search"
                                                placeholder="Buscar productos..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="flex-1 rounded-r-none border-sand"
                                            />
                                            <SheetClose asChild>
                                                <Button type="submit" className="rounded-l-none px-4">
                                                    <Search className="w-4 h-4" />
                                                </Button>
                                            </SheetClose>
                                        </form>

                                        <div className="mb-2 border-t border-border/70 pt-2" />

                                        {navLinks.map((link) => (
                                            <SheetClose key={link.href} asChild>
                                                <Link
                                                    href={link.href}
                                                    className={`block rounded-xl px-3 py-2.5 text-sm font-medium tracking-wide transition-colors hover:bg-blush/40 ${pathname === link.href ? 'bg-blush/45 text-wine' : 'text-foreground'}`}
                                                >
                                                    {link.label}
                                                </Link>
                                            </SheetClose>
                                        ))}

                                        <button
                                            onClick={() => setShowMobileCategories(true)}
                                            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-blush/40"
                                        >
                                            Categorías
                                            <ChevronDown className="w-4 h-4 -rotate-90" />
                                        </button>

                                        <div className="mt-2 border-t border-border/70 pt-2" />

                                        {user ? (
                                            <>
                                                <p className="px-3 py-2 text-xs uppercase tracking-widest text-muted-foreground">Hola, {user.primerNombre}</p>
                                                {user.rol === 'ADMIN' ? (
                                                    <SheetClose asChild>
                                                        <Link href="/admin" className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40">
                                                            Panel Administrador
                                                        </Link>
                                                    </SheetClose>
                                                ) : (
                                                    <>
                                                        <SheetClose asChild>
                                                            <Link href="/account/profile" className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40">
                                                                Mi Perfil
                                                            </Link>
                                                        </SheetClose>
                                                        <SheetClose asChild>
                                                            <Link href="/account/orders" className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40">
                                                                Mis Pedidos
                                                            </Link>
                                                        </SheetClose>
                                                    </>
                                                )}
                                                <button onClick={handleLogout} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm text-destructive transition-colors hover:bg-destructive/10">
                                                    Cerrar sesión
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <SheetClose asChild>
                                                    <Link href="/auth/login" className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40">
                                                        Iniciar sesión
                                                    </Link>
                                                </SheetClose>
                                                <SheetClose asChild>
                                                    <Link href="/auth/register" className="block rounded-xl px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-blush/40">
                                                        Registrarse
                                                    </Link>
                                                </SheetClose>
                                            </>
                                        )}
                                    </div>
                                </>
                            )}
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </nav>
    );
}
