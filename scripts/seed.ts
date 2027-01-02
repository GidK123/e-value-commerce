import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import { Timestamp } from 'firebase-admin/firestore';

const envPath = resolve(process.cwd(), '.env');

const categories = [
  'Fashion',
  'Home',
  'Electronics',
  'Beauty',
  'Sports',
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
  'Smartphone Gimbal Stabilizer',
  'Foldable Silicone Food Container',
  'Ergonomic Office Chair Cushion',
  'Modern Ceramic Plant Pot',
  'Rechargeable Magnetic Flashlight',
  'Lightweight Running Jacket',
  'Professional Makeup Brush Set',
  'Digital Kitchen Food Scale',
] as const;

const sampleProducts = titles.map((title, index) => {
  const originalPrice = 20 + (index % 8) * 7;
  const discountPercent = 35 + (index % 5) * 8;
  const price = Number(
    (originalPrice * (1 - discountPercent / 100)).toFixed(2),
  );

  return {
    id: `product-${index + 1}`,
    title,
    description:
      'A practical, well-reviewed everyday product selected for the demo catalog.',
    price,
    originalPrice,
    discountPercent,
    category: categories[index % categories.length],
    images: [
      `https://picsum.photos/seed/ecommerce-${index + 1}/900/900`,
    ],
    variants: [
      {
        id: 'standard',
        type: 'size',
        label: 'Standard',
        value: 'Standard',
        stock: 25,
      },
    ],
    stock: 40 + (index % 7) * 12,
    soldCount: 120 + index * 37,
    rating: Number((4.2 + (index % 8) * 0.1).toFixed(1)),
    reviewCount: 18 + index * 11,
    isFlashDeal: index < 12,
    flashDealEndsAt: Timestamp.fromDate(
      new Date(Date.now() + (2 + (index % 6)) * 60 * 60 * 1000),
    ),
  };
});

async function seed() {
  if (existsSync(envPath)) {
    loadEnvFile(envPath);
  }

  const { getAdminDb } = await import('../lib/firebase-admin.js');
  const adminDb = getAdminDb();
  const batch = adminDb.batch();

  sampleProducts.forEach((product) => {
    const reference = adminDb.collection('products').doc(product.id);
    batch.set(reference, product, { merge: true });
  });

  await batch.commit();
  console.log(`Seeded ${sampleProducts.length} products.`);
}

seed().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
