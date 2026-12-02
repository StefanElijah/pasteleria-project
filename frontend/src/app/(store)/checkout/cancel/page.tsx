'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { AlertCircle, Loader2, RefreshCw, ShoppingBag, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createStripeCheckoutSession } from '@/lib/payments';
import { useCheckoutStore } from '@/store/checkoutStore';

export default function CheckoutCancelPage() {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" /> Cargando...
                </div>
            }
        >
            <CheckoutCancelContent />
        </Suspense>
    );
}

function CheckoutCancelContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const pedidoQuery = searchParams.get('pedido');
    const tokenQuery = searchParams.get('token');
    const totalQuery = searchParams.get('total');
    const numeroQuery = searchParams.get('numero');

    const {
        pendingOrderId,
        pendingOrderToken,
        pendingOrderTotal,
        setPendingOrder,
    } = useCheckoutStore();

    const [retrying, setRetrying] = useState(false);
    const [error, setError] = useState('');

    const orderId = pedidoQuery || pendingOrderId;
    const token = tokenQuery || pendingOrderToken;
    const parsedTotal = totalQuery ? Number(totalQuery) : pendingOrderTotal;
    const total = typeof parsedTotal === 'number' && Number.isFinite(parsedTotal) ? parsedTotal : null;

    const handleRetry = async () => {
        if (!orderId) {
            router.push('/checkout/review');
            return;
        }

        setRetrying(true);
        setError('');
        try {
            if (pendingOrderId !== orderId) {
                setPendingOrder(orderId, token, total);
            }
            const session = await createStripeCheckoutSession(orderId, token);
            window.location.href = session.url;
        } catch (err: unknown) {
            let message = '';
            if (typeof err === 'object' && err !== null && 'response' in err) {
                const response = (err as { response?: { data?: { message?: string } } }).response;
                message = response?.data?.message || '';
            }
            setError(
                message ||
                'No se pudo reintentar el pago. Intenta nuevamente desde el checkout.',
            );
            setRetrying(false);
        }
    };

    return (
        <div className="text-center py-8">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blush/60">
                <XCircle className="h-10 w-10 text-gold-dark" />
            </div>
            <h1 className="mb-2 text-2xl font-semibold text-chocolate">Pago cancelado</h1>
            <p className="mb-2 text-muted-foreground">
                No se realizó ningún cobro. Tu pedido{numeroQuery ? ` ${numeroQuery}` : ''} quedó
                pendiente y puedes reintentar el pago.
            </p>
            {total !== null && (
                <p className="mb-6 text-sm text-muted-foreground">
                    Total a pagar: <strong className="text-wine">${total.toLocaleString('es-CL')}</strong>
                </p>
            )}

            {error && (
                <div className="mx-auto mb-6 flex max-w-md items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-left text-sm text-destructive">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="flex gap-3 justify-center flex-wrap">
                {orderId ? (
                    <Button
                        onClick={handleRetry}
                        disabled={retrying}
                    >
                        {retrying ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Redirigiendo...
                            </>
                        ) : (
                            <>
                                <RefreshCw className="w-4 h-4 mr-2" /> Reintentar pago
                            </>
                        )}
                    </Button>
                ) : (
                    <Button onClick={() => router.push('/checkout/review')}>
                        Volver al checkout
                    </Button>
                )}
                <Button variant="outline" onClick={() => router.push('/cart')}>
                    <ShoppingBag className="w-4 h-4 mr-2" /> Volver al carrito
                </Button>
            </div>
        </div>
    );
}
