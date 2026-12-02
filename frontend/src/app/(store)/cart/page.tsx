'use client';
import { useCartStore } from '@/store/cartStore';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Minus, Plus, Tag, X } from 'lucide-react';
import { useState } from 'react';

export default function CartPage() {
    const { items, total, subtotal, discount, updateQuantity, removeItem, clearCart, applyDiscount, removeDiscount } = useCartStore();
    const [couponCode, setCouponCode] = useState('');
    const [couponError, setCouponError] = useState('');
    const [applying, setApplying] = useState(false);

    const handleApplyDiscount = async () => {
        if (!couponCode.trim()) return;
        setCouponError('');
        setApplying(true);
        try {
            await applyDiscount(couponCode.trim().toUpperCase());
            setCouponCode('');
        } catch (err: unknown) {
            const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setCouponError(apiMessage || 'Cupón no válido');
        } finally {
            setApplying(false);
        }
    };

    if (items.length === 0) {
        return (
            <div className="container mx-auto px-4 sm:px-8 md:px-16 lg:px-24 xl:px-28 2xl:px-32 py-16 text-center">
                <h1 className="text-3xl font-semibold text-chocolate">Tu carrito está vacío</h1>
                <p className="mt-3 text-muted-foreground">Aún no has agregado ninguna delicia.</p>
                <Link href="/" className="mt-6 inline-block">
                    <Button>Ir a comprar</Button>
                </Link>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12 md:px-16 lg:px-24 xl:px-28 2xl:px-32">
            <div className="mb-8">
                <p className="font-accent text-2xl text-gold-dark">Tu selección</p>
                <h1 className="mt-1 text-3xl font-semibold text-chocolate sm:text-4xl">Mi Carrito</h1>
                <span className="mt-4 block h-px w-16 bg-gold/70" />
            </div>
            <div className="space-y-4">
                {items.map((item) => (
                    <div key={item.productId} className="flex flex-col gap-4 rounded-2xl border border-sand/70 bg-warm-white p-4 sm:flex-row sm:items-center">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                            {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />}
                        </div>
                        <div className="flex-1">
                            <h3 className="font-heading text-lg font-medium text-chocolate">{item.name}</h3>
                            <p className="text-sm text-muted-foreground">${item.price.toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Disminuir">
                                <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity + 1)} aria-label="Aumentar">
                                <Plus className="w-3 h-3" />
                            </Button>
                        </div>
                        <p className="w-24 text-right font-heading text-lg font-semibold text-wine">${(item.price * item.quantity).toLocaleString()}</p>
                        <button onClick={() => removeItem(item.productId)} className="self-start text-muted-foreground transition-colors hover:text-destructive sm:self-center" aria-label="Eliminar">
                            <Trash2 className="w-5 h-5" />
                        </button>
                    </div>
                ))}
            </div>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
                <div className="rounded-2xl border border-sand/70 bg-warm-white p-4">
                    <p className="text-sm font-semibold text-chocolate">¿Tienes un cupón de descuento?</p>
                    <div className="mt-3 flex gap-2">
                        <div className="relative flex-1">
                            <Input
                                type="text"
                                value={couponCode}
                                onChange={(e) => { setCouponCode(e.target.value); setCouponError(''); }}
                                placeholder="Código de cupón"
                                disabled={!!discount}
                                className="pr-8"
                            />
                            {couponCode && (
                                <button
                                    onClick={() => setCouponCode('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        {discount ? (
                            <Button variant="outline" onClick={removeDiscount} className="text-destructive hover:text-destructive">
                                Quitar
                            </Button>
                        ) : (
                            <Button variant="outline" onClick={handleApplyDiscount} disabled={applying || !couponCode.trim()}>
                                {applying ? '...' : 'Aplicar'}
                            </Button>
                        )}
                    </div>
                    {couponError && <p className="mt-1 text-xs text-destructive">{couponError}</p>}
                    {discount && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-sage/30 bg-sage/10 px-3 py-2 text-sm text-sage">
                            <Tag className="w-4 h-4" />
                            <span className="font-medium">{discount.codigo}</span>
                            <span>- {discount.tipo === 'PORCENTAJE' ? `${discount.valor}%` : `$${discount.valor.toLocaleString()}`}</span>
                        </div>
                    )}
                </div>

                <div className="rounded-2xl border border-gold/30 bg-warm-white p-5 shadow-[0_6px_20px_rgb(58_42_36/0.05)]">
                    <h2 className="font-heading text-xl font-semibold text-chocolate">Resumen</h2>
                    <div className="mt-4 space-y-2 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                            <span>Subtotal:</span>
                            <span>${(subtotal || total).toLocaleString()}</span>
                        </div>
                        {discount && (
                            <div className="flex justify-between text-sage">
                                <span>Descuento:</span>
                                <span>-${discount.amount.toLocaleString()}</span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-sand pt-3 font-heading text-xl font-semibold text-wine">
                            <span>Total:</span>
                            <span>${total.toLocaleString()}</span>
                        </div>
                    </div>
                    <div className="mt-5 flex flex-col gap-2">
                        <Link href="/checkout">
                            <Button className="w-full">Proceder al pago</Button>
                        </Link>
                        <Link href="/">
                            <Button variant="outline" className="w-full">Seguir comprando</Button>
                        </Link>
                        <Button onClick={clearCart} variant="ghost" className="w-full text-destructive hover:text-destructive">
                            Vaciar carrito
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
