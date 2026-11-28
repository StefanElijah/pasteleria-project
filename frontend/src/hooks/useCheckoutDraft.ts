'use client';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useCheckoutStore } from '@/store/checkoutStore';
import { useCheckoutFlowStore } from '@/store/checkoutFlowStore';
import { useCartStore } from '@/store/cartStore';
import { getDraft, updateDraft } from '@/lib/checkout';

export function useCheckoutDraft() {
    const { user } = useAuthStore();
    const shippingInfo = useCheckoutStore((s) => s.shippingInfo);
    const shippingMethod = useCheckoutStore((s) => s.shippingMethod);
    const paymentMethod = useCheckoutStore((s) => s.paymentMethod);
    const setShippingInfo = useCheckoutStore((s) => s.setShippingInfo);
    const setShippingMethod = useCheckoutStore((s) => s.setShippingMethod);
    const setPaymentMethod = useCheckoutStore((s) => s.setPaymentMethod);
    const isCartHydrated = useCartStore((s) => s.isHydrated);
    const setDraftHydrated = useCheckoutFlowStore((s) => s.setDraftHydrated);
    const setLastAppliedDefaultAddressId = useCheckoutFlowStore(
        (s) => s.setLastAppliedDefaultAddressId
    );

    const hydratedRef = useRef(false);
    const hydratedDoneRef = useRef(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastSyncedRef = useRef<string>('');
    const mountedRef = useRef(true);

    // Al desmontar el layout de checkout, el borrador deja de estar hidratado.
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            setDraftHydrated(false);
            // Cada nuevo ingreso al checkout debe reaplicar la predeterminada.
            setLastAppliedDefaultAddressId(null);
        };
    }, [setDraftHydrated, setLastAppliedDefaultAddressId]);

    // Hidratar desde backend al montar (esperando a que el carrito esté listo)
    useEffect(() => {
        if (!isCartHydrated) return;

        if (!user) {
            hydratedDoneRef.current = true;
            setDraftHydrated(true);
            return;
        }
        if (hydratedDoneRef.current) {
            setDraftHydrated(true);
            return;
        }
        if (hydratedRef.current) return; // hidratación en curso

        const items = useCartStore.getState().items;
        if (items.length === 0) {
            hydratedDoneRef.current = true;
            setDraftHydrated(true);
            return;
        }
        hydratedRef.current = true;

        getDraft()
            .then((draft) => {
                if (!mountedRef.current) return;
                if (draft.address && typeof draft.address === 'object') {
                    setShippingInfo(draft.address as any);
                }
                if (draft.recipient && typeof draft.recipient === 'object') {
                    setShippingInfo(draft.recipient as any);
                }
                if (draft.shippingMethod) setShippingMethod(draft.shippingMethod);
                if (draft.paymentMethod) setPaymentMethod(draft.paymentMethod);

                // Marcar el snapshot como ya sincronizado para no reenviar inmediatamente
                lastSyncedRef.current = JSON.stringify({
                    shippingInfo: useCheckoutStore.getState().shippingInfo,
                    shippingMethod: draft.shippingMethod,
                    paymentMethod: draft.paymentMethod,
                });
                hydratedDoneRef.current = true;
                setDraftHydrated(true);
            })
            .catch(() => {
                /* ignorar errores de hidratación */
                hydratedDoneRef.current = true;
                if (mountedRef.current) setDraftHydrated(true);
            });
    }, [user, isCartHydrated, setShippingInfo, setShippingMethod, setPaymentMethod, setDraftHydrated]);

    // Auto-guardar con debounce
    useEffect(() => {
        if (!user || !hydratedRef.current) return;

        const snapshot = JSON.stringify({ shippingInfo, shippingMethod, paymentMethod });
        if (snapshot === lastSyncedRef.current) return;

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            updateDraft({
                recipient: shippingInfo as any,
                address: shippingInfo as any,
                shippingMethod,
                paymentMethod,
            })
                .then(() => {
                    lastSyncedRef.current = snapshot;
                })
                .catch(() => { /* ignorar errores de auto-save */ });
        }, 500);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [user, shippingInfo, shippingMethod, paymentMethod]);
}
