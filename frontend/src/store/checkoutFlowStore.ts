import { create } from 'zustand';

interface CheckoutFlowState {
    orderCompleted: boolean;
    setOrderCompleted: (value: boolean) => void;
    // Indica si el borrador del servidor ya terminó de hidratarse.
    draftHydrated: boolean;
    setDraftHydrated: (value: boolean) => void;
    // Última dirección predeterminada aplicada, para detectar cambios en el perfil.
    lastAppliedDefaultAddressId: string | null;
    setLastAppliedDefaultAddressId: (id: string | null) => void;
}

// Store en memoria (no persistido): evita redirecciones mientras se muestra
// la pantalla de confirmación del pedido y guarda estado efímero del checkout.
export const useCheckoutFlowStore = create<CheckoutFlowState>((set) => ({
    orderCompleted: false,
    setOrderCompleted: (value) => set({ orderCompleted: value }),
    draftHydrated: false,
    setDraftHydrated: (value) => set({ draftHydrated: value }),
    lastAppliedDefaultAddressId: null,
    setLastAppliedDefaultAddressId: (id) => set({ lastAppliedDefaultAddressId: id }),
}));
