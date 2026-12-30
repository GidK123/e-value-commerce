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
