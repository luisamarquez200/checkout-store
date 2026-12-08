export const PRODUCTS_TEXT = {
  title: 'Productos',
  loading: 'Cargando productos',
  loadError: 'No pudimos cargar los productos. Revisa tu conexión e inténtalo de nuevo.',
  retry: 'Reintentar',
  empty: 'No hay productos disponibles por ahora.',
  quantity: 'Cantidad',
  buy: 'Pagar con tarjeta de crédito',
  outOfStock: 'Agotado',
  lowStock: (stock: number) => `¡Solo quedan ${stock}!`,
  available: (stock: number) => `${stock} disponibles`,
} as const;
