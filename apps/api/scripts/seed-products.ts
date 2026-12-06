import type { Product } from '../src/modules/products/domain/product';

/** Images are served by the web app from `public/images/products`. */
export const SEED_PRODUCTS: Product[] = [
  {
    id: '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e01',
    name: 'Audífonos inalámbricos',
    description: 'Audífonos over-ear con cancelación de ruido y 30 horas de batería.',
    priceInCents: 34_990_000,
    currency: 'COP',
    stock: 8,
    imageUrl: '/images/products/headphones.webp',
  },
  {
    id: '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e02',
    name: 'Reloj inteligente',
    description: 'Monitor de ritmo cardiaco, GPS y resistencia al agua 5 ATM.',
    priceInCents: 52_900_000,
    currency: 'COP',
    stock: 5,
    imageUrl: '/images/products/smartwatch.webp',
  },
  {
    id: '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e03',
    name: 'Parlante portátil',
    description: 'Sonido 360°, Bluetooth 5.3 y 12 horas de reproducción.',
    priceInCents: 18_990_000,
    currency: 'COP',
    stock: 12,
    imageUrl: '/images/products/speaker.webp',
  },
  {
    id: '6f1c2a0e-8a4b-4f61-9a3e-1d2b3c4d5e04',
    name: 'Teclado mecánico',
    description: 'Switches táctiles, retroiluminación RGB y conexión USB-C.',
    priceInCents: 27_500_000,
    currency: 'COP',
    stock: 3,
    imageUrl: '/images/products/keyboard.webp',
  },
];
