export const CONTACT_REASONS = [
  'Pedido o reserva',
  'Producto personalizado',
  'Envío y entrega',
  'Devolución o reembolso',
  'Facturación',
  'Otro',
] as const;

export type ContactReason = (typeof CONTACT_REASONS)[number];

export const CONTACT_INFO = {
  phoneDisplay: '+56 9 1234 5678',
  phoneE164: '+56912345678',
  email: 'contacto@milsabores.cl',
  address: 'Calle Principal 123, Santiago',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Calle Principal 123, Santiago, Chile'),
  instagramHandle: '@pasteleriamilsaboresoficial',
  instagramUrl: 'https://www.instagram.com/pasteleriamilsaboresoficial/',
  whatsappUrl:
    'https://wa.me/56912345678?text=' +
    encodeURIComponent(
      'Hola, me gustaría hacer una consulta sobre los productos de Pastelería Mil Sabores.',
    ),
  schedule: 'Lunes a Sábado: 9:00 - 21:00 hrs',
} as const;
