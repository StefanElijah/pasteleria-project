'use client';
import { useCheckoutStore } from '@/store/checkoutStore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, CreditCard, Banknote, QrCode, Truck } from 'lucide-react';
import { useRouter } from 'next/navigation';

const PAYMENT_METHODS = [
    { value: 'EFECTIVO', label: 'Efectivo', description: 'Paga al recibir tu pedido', icon: Banknote },
    { value: 'TARJETA', label: 'Tarjeta', description: 'Débito o crédito', icon: CreditCard },
    { value: 'TRANSFERENCIA', label: 'Transferencia', description: 'Transferencia bancaria', icon: QrCode },
    { value: 'PAGO_ENTREGA', label: 'Pago contra entrega', description: 'Pagas cuando recibas', icon: Truck },
];

export default function PaymentStep() {
    const { paymentMethod, setPaymentMethod } = useCheckoutStore();
    const router = useRouter();

    return (
        <div>
            <p className="font-accent text-2xl text-gold-dark">Paso 3</p>
            <h2 className="mb-6 mt-1 text-2xl font-semibold text-chocolate">Método de pago</h2>

            <div className="space-y-3">
                {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    return (
                        <button
                            key={method.value}
                            type="button"
                            onClick={() => setPaymentMethod(method.value)}
                            className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${paymentMethod === method.value ? 'border-wine bg-blush/35' : 'border-sand/70 bg-warm-white hover:border-gold/60 hover:bg-muted/40'}`}
                        >
                            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${paymentMethod === method.value ? 'bg-wine text-cream' : 'bg-muted text-muted-foreground'}`}>
                                <Icon className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="font-semibold text-chocolate">{method.label}</p>
                                <p className="text-sm text-muted-foreground">{method.description}</p>
                            </div>
                            <div className="ml-auto">
                                <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${paymentMethod === method.value ? 'border-wine' : 'border-border'}`}>
                                    {paymentMethod === method.value && <div className="h-2.5 w-2.5 rounded-full bg-wine" />}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>

            {paymentMethod === 'TARJETA' && (
                <div className="mt-4 rounded-2xl border border-gold/30 bg-blush/25 p-4 text-sm text-chocolate">
                    <p className="mb-1 font-semibold text-wine">Pago seguro con Stripe (modo prueba)</p>
                    <p className="text-muted-foreground">
                        Serás redirigido a la página de Stripe para ingresar los datos de tu tarjeta.
                        Usa la tarjeta de prueba <strong className="text-chocolate">4242 4242 4242 4242</strong>, cualquier fecha
                        futura y cualquier CVC. No se realizará ningún cobro real.
                    </p>
                </div>
            )}

            <div className="mt-8 flex justify-between">
                <Button variant="outline" onClick={() => router.push('/checkout/shipping')}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Anterior
                </Button>
                <Button onClick={() => router.push('/checkout/review')}>
                    Siguiente: Confirmar <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
            </div>
        </div>
    );
}
