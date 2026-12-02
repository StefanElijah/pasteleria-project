// Mantener sincronizado con frontend/src/lib/contact.ts
export const CONTACT_REASONS = [
  'Pedido o reserva',
  'Producto personalizado',
  'Envío y entrega',
  'Devolución o reembolso',
  'Facturación',
  'Otro',
] as const;

export type ContactReason = (typeof CONTACT_REASONS)[number];
