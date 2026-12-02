'use client';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Trash2, Minus, Plus, Tag, X } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

export default function CartSheet() {
    const { items, total, subtotal, discount, updateQuantity, removeItem, applyDiscount, removeDiscount } = useCartStore();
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

    const handleRemoveDiscount = async () => {
        try {
            await removeDiscount();
        } catch {
            return;
        }
    };

    return (
        <Sheet modal={false}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="relative text-chocolate hover:text-wine" aria-label="Abrir carrito">
                    <ShoppingCart className="w-5 h-5" />
                    {items.length > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-chocolate shadow-sm">
                            {items.reduce((acc, i) => acc + i.quantity, 0)}
                        </span>
                    )}
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full overflow-y-auto border-sand bg-cream sm:max-w-md">
                <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-xl text-wine">
                        <ShoppingCart className="w-5 h-5 text-gold-dark" />
                        Mi Carrito
                    </SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4 px-6">
                    {items.length === 0 ? (
                        <div className="space-y-4 py-10 text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush/60 text-wine">
                                <ShoppingCart className="h-7 w-7" />
                            </div>
                            <p className="text-muted-foreground">No hay productos en el carrito</p>
                            <SheetClose asChild>
                                <Link href="/">
                                    <Button variant="outline">Ir a comprar</Button>
                                </Link>
                            </SheetClose>
                        </div>
                    ) : (
                        <>
                            {items.map((item) => (
                                <div key={item.productId} className="flex gap-3 rounded-xl border border-sand/70 bg-warm-white p-3">
                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                                        {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="64px" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-heading text-sm font-medium leading-snug text-chocolate">{item.name}</p>
                                        <p className="text-sm text-wine">${item.price.toLocaleString()}</p>
                                        <div className="mt-1.5 flex items-center gap-1.5">
                                            <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Quitar uno">
                                                <Minus className="w-3 h-3" />
                                            </Button>
                                            <span className="w-6 text-center text-sm">{item.quantity}</span>
                                            <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity + 1)} aria-label="Agregar uno">
                                                <Plus className="w-3 h-3" />
                                            </Button>
                                            <Button size="icon" variant="ghost" className="ml-1 h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeItem(item.productId)} aria-label="Eliminar producto">
                                                <Trash2 className="w-3 h-3" />
                                            </Button>
                                        </div>
                                    </div>
                                    <p className="font-semibold text-chocolate">${(item.price * item.quantity).toLocaleString()}</p>
                                </div>
                            ))}

                            <div className="border-t border-sand pt-3">
                                <div className="mb-2 flex gap-2">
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
                                        <Button variant="outline" size="sm" onClick={handleRemoveDiscount} className="text-destructive hover:text-destructive">
                                            Quitar
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" onClick={handleApplyDiscount} disabled={applying || !couponCode.trim()}>
                                            {applying ? '...' : 'Aplicar'}
                                        </Button>
                                    )}
                                </div>
                                {couponError && <p className="mb-2 text-xs text-destructive">{couponError}</p>}
                                {discount && (
                                    <div className="mb-2 flex items-center gap-2 rounded-lg border border-sage/30 bg-sage/10 px-3 py-2 text-sm text-sage">
                                        <Tag className="w-4 h-4" />
                                        <span className="font-medium">{discount.codigo}</span>
                                        <span>- {discount.tipo === 'PORCENTAJE' ? `${discount.valor}%` : `$${discount.valor.toLocaleString()}`}</span>
                                    </div>
                                )}
                            </div>

                            <div className="border-t border-sand pt-4 mt-2">
                                <div className="flex justify-between text-sm text-muted-foreground">
                                    <span>Subtotal:</span>
                                    <span>${(subtotal || total).toLocaleString()}</span>
                                </div>
                                {discount && (
                                    <div className="flex justify-between text-sm text-sage">
                                        <span>Descuento:</span>
                                        <span>-${discount.amount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="mt-2 flex justify-between border-t border-sand pt-2 font-heading text-xl font-semibold text-wine">
                                    <span>Total:</span>
                                    <span>${total.toLocaleString()}</span>
                                </div>
                                <div className="mt-4 flex flex-col gap-3">
                                    <SheetClose asChild>
                                        <Link href="/checkout">
                                            <Button className="w-full">Proceder al Pago</Button>
                                        </Link>
                                    </SheetClose>
                                    <SheetClose asChild>
                                        <Button variant="outline" className="w-full">Continuar Comprando</Button>
                                    </SheetClose>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
