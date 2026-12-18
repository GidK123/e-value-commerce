import type { Product } from '../shared/types';

export const CATEGORIES = [
  'All',
  'Fashion',
  'Home',
  'Electronics',
  'Beauty',
  'Sports',
] as const;

export const PROMOS = [
  {
    id: 'flash',
    title: 'Flash Deals',
    subtitle: 'Up to 70% off selected favorites',
    image:
      'https://picsum.photos/seed/flash-deals/1200/600',
  },
  {
    id: 'home',
    title: 'Refresh Your Home',
    subtitle: 'Smart picks for every room',
    image:
      'https://picsum.photos/seed/home-refresh/1200/600',
  },
  {
    id: 'style',
    title: 'New Season Style',
    subtitle: 'Fresh looks at everyday prices',
    image:
      'https://picsum.photos/seed/new-style/1200/600',
  },
] as const;

const titles = [
  'Minimal Everyday Sneakers',
  'Soft Cotton Lounge Set',
  'Portable Bluetooth Speaker',
  'Multi-Function Kitchen Organizer',
  'LED Desk Lamp with Dimmable Light',
  'Waterproof Travel Backpack',
  'Wireless Noise-Canceling Earbuds',
  'Stainless Steel Insulated Bottle',
  'Ultra-Soft Microfiber Bedding Set',
  'Compact Cordless Hand Vacuum',
  'Hydrating Vitamin C Serum',
  'Adjustable Fitness Resistance Bands',
] as const;

export const PRODUCTS: Product[] = titles.map((title, index) => {
  const originalPrice = 28 + (index % 7) * 9;
  const discountPercent = 40 + (index % 5) * 7;

  return {
    id: `product-${index + 1}`,
    title,
    description: 'A practical everyday favorite selected for the demo catalog.',
    price: Number(
      (originalPrice * (1 - discountPercent / 100)).toFixed(2),
    ),
    originalPrice,
    discountPercent,
    category: CATEGORIES[(index % (CATEGORIES.length - 1)) + 1],
    images: [0, 1, 2].map(
      (imageIndex) =>
        `https://picsum.photos/seed/mobile-product-${index + 1}-${imageIndex}/900/900`,
    ),
    variants: [
      {
        id: 'standard',
        type: 'size',
        label: 'Standard',
        value: 'Standard',
        stock: 25,
      },
      {
        id: 'large',
        type: 'size',
        label: 'Size',
        value: 'Large',
        stock: 18,
      },
      {
        id: 'black',
        type: 'color',
        label: 'Color',
        value: 'Black',
        stock: 12,
      },
    ],
    stock: 45 + index * 7,
    soldCount: 180 + index * 43,
    rating: Number((4.2 + (index % 8) * 0.1).toFixed(1)),
    reviewCount: 24 + index * 17,
    isFlashDeal: index < 10,
    flashDealEndsAt: new Date(
      Date.now() + (3 + (index % 5)) * 60 * 60 * 1000,
    ),
  };
});
