import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ProductVariant } from '../shared/types';

export type CartItem = {
  productId: string;
  title: string;
  image: string;
  price: number;
  quantity: number;
  selected: boolean;
  variant?: ProductVariant;
};

type CartItemInput = Omit<CartItem, 'quantity' | 'selected'>;

type CartState = {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (productId: string, variantId?: string) => void;
  setQuantity: (
    productId: string,
    quantity: number,
    variantId?: string,
  ) => void;
  toggleItem: (productId: string, variantId?: string) => void;
  selectAll: (selected: boolean) => void;
  clearCart: () => void;
  clearSelectedItems: () => void;
};

function matchesVariant(item: CartItem, variantId?: string) {
  return item.variant?.id === variantId;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find(
            (cartItem) =>
              cartItem.productId === item.productId &&
              matchesVariant(cartItem, item.variant?.id),
          );

          if (existing) {
            return {
              items: state.items.map((cartItem) =>
                cartItem === existing
                  ? { ...cartItem, quantity: cartItem.quantity + 1 }
                  : cartItem,
              ),
            };
          }

          return {
            items: [
              ...state.items,
              { ...item, quantity: 1, selected: true },
            ],
          };
        }),
      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (item) =>
              item.productId !== productId ||
              !matchesVariant(item, variantId),
          ),
        })),
      setQuantity: (productId, quantity, variantId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId &&
            matchesVariant(item, variantId)
              ? { ...item, quantity: Math.max(1, quantity) }
              : item,
          ),
        })),
      toggleItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId &&
            matchesVariant(item, variantId)
              ? { ...item, selected: !item.selected }
              : item,
          ),
        })),
      selectAll: (selected) =>
        set((state) => ({
          items: state.items.map((item) => ({ ...item, selected })),
        })),
      clearCart: () => set({ items: [] }),
      clearSelectedItems: () =>
        set((state) => ({
          items: state.items.filter((item) => !item.selected),
        })),
    }),
    {
      name: 'e-commerce-cart',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
