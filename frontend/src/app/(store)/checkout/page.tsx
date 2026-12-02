'use client';
import { useCartStore } from '@/store/cartStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Minus, Plus, Trash2, Tag, X, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCheckoutFlowStore } from '@/store/checkoutFlowStore';

export default function CartReviewStep() {
    const { items, updateQuantity, removeItem, applyDiscount, removeDiscount, discount } = useCartStore();
    const setOrderCompleted = useCheckoutFlowStore((s) => s.setOrderCompleted);

    // Nueva compra: permitir que el layout vuelva a validar el carrito
    useEffect(() => {
        if (items.length > 0) setOrderCompleted(false);
    }, [items.length, setOrderCompleted]);
    const [couponCode, setCouponCode] = useState('');
    const [couponError, setCouponError] = useState('');
    const [applying, setApplying] = useState(false);
    const router = useRouter();

    const handleApplyDiscount = async () => {
        if (!couponCode.trim()) return;
        setCouponError('');
        setApplying(true);
        try {
            await applyDiscount(couponCode.trim().toUpperCase());
            setCouponCode('');
        } catch (err: any) {
            setCouponError(err.response?.data?.message || 'Cupón no válido');
        } finally {
            setApplying(false);
        }
    };

    return (
        <div>
            <p className="font-accent text-2xl text-gold-dark">Paso 1</p>
            <h2 className="mb-6 mt-1 text-2xl font-semibold text-chocolate">Revisa tu pedido</h2>
            <div className="mb-6 space-y-3">
                {items.map((item) => (
                    <div key={item.productId} className="flex gap-4 rounded-2xl border border-sand/70 bg-warm-white p-3">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                            {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="80px" />}
                        </div>
                        <div className="flex-1">
                            <p className="font-heading text-base font-medium text-chocolate">{item.name}</p>
                            <p className="text-sm text-muted-foreground">${item.price.toLocaleString()}</p>
                            <div className="mt-2 flex items-center gap-2">
                                <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Disminuir">
                                    <Minus className="w-3 h-3" />
                                </Button>
                                <span className="w-6 text-center text-sm">{item.quantity}</span>
                                <Button size="icon" variant="outline" className="h-7 w-7 border-sand" onClick={() => updateQuantity(item.productId, item.quantity + 1)} aria-label="Aumentar">
                                    <Plus className="w-3 h-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="ml-2 h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeItem(item.productId)} aria-label="Eliminar">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                        <p className="font-heading text-lg font-semibold text-wine">${(item.price * item.quantity).toLocaleString()}</p>
                    </div>
                ))}
            </div>

            <div className="mb-6 rounded-2xl border border-sand/70 bg-warm-white p-4">
                <p className="mb-2 text-sm font-semibold text-chocolate">¿Tienes un cupón de descuento?</p>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Input
                            value={couponCode}
                            onChange={(e) => { setCouponCode(e.target.value); setCouponError(''); }}
                            placeholder="Ingresa tu código"
                            disabled={!!discount}
                            className="pr-8"
                        />
                        {couponCode && (
                            <button onClick={() => setCouponCode('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    {discount ? (
                        <Button variant="outline" onClick={() => removeDiscount()} className="text-destructive hover:text-destructive">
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
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-sage/30 bg-sage/10 px-3 py-2 text-sm text-sage">
                        <Tag className="w-4 h-4" />
                        <span className="font-medium">{discount.codigo}</span>
                        <span>- {discount.tipo === 'PORCENTAJE' ? `${discount.valor}%` : `$${discount.valor.toLocaleString()}`}</span>
                    </div>
                )}
            </div>

            <div className="flex justify-end">
                <Button onClick={() => router.push('/checkout/shipping')} disabled={items.length === 0}>
                    Siguiente: Envío <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
            </div>
        </div>
    );
}
