import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { db, storage } from '@/lib/firebase';

import type {
  Order,
  OrderStatus,
  Product,
} from '../shared/types';

const ORDER_STATUSES: OrderStatus[] = [
  'Processing',
  'Shipped',
  'Delivered',
];

function ProductEditor({
  product,
  visible,
  onClose,
}: {
  product: Product | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('Fashion');
  const [imageUri, setImageUri] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTitle(product?.title ?? '');
    setDescription(product?.description ?? '');
    setPrice(product ? String(product.price) : '');
    setOriginalPrice(product ? String(product.originalPrice) : '');
    setStock(product ? String(product.stock) : '');
    setCategory(product?.category ?? 'Fashion');
    setImageUri(product?.images[0] ?? '');
    setError('');
  }, [product, visible]);

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  }

  async function uploadImage(uri: string) {
    if (uri.startsWith('http')) {
      return uri;
    }

    const response = await fetch(uri);
    const blob = await response.blob();
    const storageReference = ref(
      storage,
      `products/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`,
    );
    await uploadBytes(storageReference, blob);
    return getDownloadURL(storageReference);
  }

  async function saveProduct() {
    const parsedPrice = Number(price);
    const parsedOriginalPrice = Number(originalPrice);
    const parsedStock = Number(stock);

    setError('');

    if (
      !title.trim() ||
      !description.trim() ||
      !category.trim() ||
      !imageUri ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      !Number.isFinite(parsedOriginalPrice) ||
      parsedOriginalPrice <= 0 ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      setError('Complete all fields with valid values.');
      return;
    }

    setSaving(true);

    try {
      const imageUrl = await uploadImage(imageUri);
      const discountPercent = Math.round(
        (1 - parsedPrice / parsedOriginalPrice) * 100,
      );
      const productData = {
        title: title.trim(),
        description: description.trim(),
        price: parsedPrice,
        originalPrice: parsedOriginalPrice,
        discountPercent: Math.max(0, discountPercent),
        category: category.trim(),
        images: [imageUrl],
        variants: product?.variants ?? [],
        stock: parsedStock,
        soldCount: product?.soldCount ?? 0,
        rating: product?.rating ?? 0,
        reviewCount: product?.reviewCount ?? 0,
        isFlashDeal: product?.isFlashDeal ?? false,
        flashDealEndsAt:
          product?.flashDealEndsAt ??
          new Date(Date.now() + 6 * 60 * 60 * 1000),
      };

      if (product) {
        await updateDoc(doc(db, 'products', product.id), productData);
      } else {
        await addDoc(collection(db, 'products'), productData);
      }

      onClose();
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Product save failed.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
        <View className="flex-row items-center justify-between px-4 py-3">
          <Text className="text-xl font-black text-slate-900">
            {product ? 'Edit Product' : 'Add Product'}
          </Text>
          <Pressable onPress={onClose}>
            <Ionicons name="close" size={24} color="#64748b" />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <Pressable
            onPress={pickImage}
            className="h-44 items-center justify-center overflow-hidden rounded-2xl bg-slate-200">
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                resizeMode="cover"
                className="h-full w-full"
              />
            ) : (
              <>
                <Ionicons name="camera-outline" size={34} color="#64748b" />
                <Text className="mt-2 font-semibold text-slate-600">
                  Select product image
                </Text>
              </>
            )}
          </Pressable>

          {[
            ['title', 'Title', title, setTitle],
            ['description', 'Description', description, setDescription],
            ['price', 'Price', price, setPrice],
            ['originalPrice', 'Original price', originalPrice, setOriginalPrice],
            ['stock', 'Stock', stock, setStock],
            ['category', 'Category', category, setCategory],
          ].map(([field, placeholder, value, setter]) => (
            <TextInput
              key={field as string}
              value={value as string}
              onChangeText={setter as (text: string) => void}
              placeholder={placeholder as string}
              keyboardType={
                field === 'price' ||
                field === 'originalPrice' ||
                field === 'stock'
                  ? 'numeric'
                  : 'default'
              }
              multiline={field === 'description'}
              className="mt-3 rounded-xl bg-white px-4 py-3 text-slate-900"
            />
          ))}

          {error.length > 0 && (
            <Text className="mt-3 text-sm text-rose-600">{error}</Text>
          )}
          <Pressable
            disabled={saving}
            onPress={saveProduct}
            className="mt-5 items-center rounded-xl bg-rose-600 py-4">
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-bold text-white">Save Product</Text>
            )}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'settings'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'products'),
        (snapshot) => {
          setProducts(
            snapshot.docs.map((document) => ({
              id: document.id,
              ...(document.data() as Omit<Product, 'id'>),
            })),
          );
        },
        (snapshotError) => setError(snapshotError.message),
      ),
    [],
  );

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'orders'),
        (snapshot) => {
          setOrders(
            snapshot.docs.map((document) => ({
              id: document.id,
              ...(document.data() as Omit<Order, 'id'>),
            })),
          );
        },
        (snapshotError) => setError(snapshotError.message),
      ),
    [],
  );

  async function deleteProduct(product: Product) {
    Alert.alert(
      'Delete product',
      `Delete ${product.title}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'products', product.id));
            } catch (deleteError: unknown) {
              setError(
                deleteError instanceof Error
                  ? deleteError.message
                  : 'Product deletion failed.',
              );
            }
          },
        },
      ],
    );
  }

  async function updateStatus(order: Order, status: OrderStatus) {
    try {
      await updateDoc(doc(db, 'orders', order.id), { status });
    } catch (statusError: unknown) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : 'Order status update failed.',
      );
    }
  }

  const lowStock = products.filter((product) => product.stock <= 5).length;
  const pendingOrders = orders.filter((order) => order.status === 'Processing').length;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-[#F5F6F8]">
      <View className="flex-row items-center justify-between bg-white px-4 py-3">
        <View>
          <Text className="text-2xl font-black text-slate-900">Admin Panel</Text>
          <Text className="text-sm text-slate-500">Store Overview</Text>
        </View>
        <Pressable onPress={() => { setEditingProduct(null); setEditorVisible(true); }} className="min-h-[48px] items-center justify-center rounded-full bg-[#FB7701] px-4 py-2">
          <Text className="text-xs font-bold text-white">+ Add Product</Text>
        </Pressable>
      </View>

      {error.length > 0 && (
        <Text className="mx-4 mt-3 text-sm text-rose-600">{error}</Text>
      )}

      {tab === 'overview' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <View className="flex-row flex-wrap">
            {[
              ['Today’s Sales', 'GH₵12,450', '#138808', 'trending-up'],
              ['Pending Orders', String(pendingOrders), '#FB7701', 'time-outline'],
              ['Total Products', String(products.length), '#334155', 'cube-outline'],
              ['Low Stock Alerts', String(lowStock), '#C82027', 'alert-circle-outline'],
            ].map(([label, value, color, icon]) => (
              <View key={label} className="mb-3 w-1/2 px-1.5">
                <View className="min-h-[120px] rounded-xl bg-white p-[14px]">
                  <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={22} color={color} />
                  <Text className="mt-3 text-xs font-semibold text-slate-500">{label}</Text>
                  <Text className="mt-1 text-xl font-black text-slate-900">{value}</Text>
                </View>
              </View>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', gap: 8 }} className="mb-3">
            {['Add Product', 'Flash Deals', 'Create Coupon', 'Broadcast'].map((label) => (
              <Pressable key={label} onPress={() => label === 'Add Product' && (setEditingProduct(null), setEditorVisible(true))} className="min-h-[48px] items-center justify-center rounded-full border border-orange-200 bg-[#FFF5EE] px-4">
                <Text className="text-xs font-bold text-[#FB7701]">{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text className="mb-3 text-base font-black text-slate-900">Recent Orders</Text>
          {orders.slice(0, 5).map((order) => (
            <View key={order.id} className="mb-3 flex-row items-center rounded-2xl bg-white p-4">
              <View className="flex-1">
                <Text className="font-black text-slate-900">#{order.id.slice(-8)}</Text>
                <Text className="mt-1 text-xs text-slate-500">{order.items.length} items · GH₵{order.total.toFixed(2)}</Text>
              </View>
              <View className={`rounded-full px-3 py-1.5 ${order.status === 'Delivered' ? 'bg-green-100' : order.status === 'Shipped' ? 'bg-blue-100' : 'bg-orange-100'}`}>
                <Text className={`text-xs font-bold ${order.status === 'Delivered' ? 'text-[#138808]' : order.status === 'Shipped' ? 'text-blue-700' : 'text-[#FB7701]'}`}>{order.status}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : tab === 'products' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <View className="mb-3 flex-row items-center rounded-full border border-slate-200 bg-white px-4">
            <Ionicons name="search" size={19} color="#94a3b8" />
            <TextInput placeholder="Search by name or SKU" className="h-11 flex-1 px-2 text-slate-900" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
            {['All', 'Active', 'Out of Stock', 'Flash Deals', 'Drafts'].map((filter, index) => (
              <View key={filter} className={`mr-2 rounded-full px-3 py-2 ${index === 0 ? 'bg-[#FFF5EE]' : 'bg-white'}`}>
                <Text className={`text-xs font-bold ${index === 0 ? 'text-[#FB7701]' : 'text-slate-600'}`}>{filter}</Text>
              </View>
            ))}
          </ScrollView>

          {products.map((product) => (
            <Pressable key={product.id} onPress={() => { setEditingProduct(product); setEditorVisible(true); }} className="mb-3 flex-row rounded-2xl bg-white p-3">
              <Image
                source={{ uri: product.images[0] }}
                className="h-20 w-20 rounded-xl"
              />
              <View className="ml-3 flex-1">
                <Text numberOfLines={2} className="font-bold text-slate-800">
                  {product.title}
                </Text>
                <Text className="mt-1 text-sm text-[#C82027]">
                  GH₵{product.price.toFixed(2)}
                </Text>
                <View className="mt-2 flex-row">
                  <View className={`mr-2 rounded-full px-2.5 py-1 ${product.stock <= 5 ? 'bg-red-50' : 'bg-green-50'}`}>
                    <Text className={`text-[10px] font-bold ${product.stock <= 5 ? 'text-[#C82027]' : 'text-[#138808]'}`}>{product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`}</Text>
                  </View>
                  <Pressable
                    onPress={() => deleteProduct(product)}
                    className="h-12 w-12 items-center justify-center rounded-lg">
                    <Ionicons name="trash-outline" size={18} color="#C82027" />
                  </Pressable>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      ) : tab === 'orders' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
            {['All', 'Pending', 'Processing', 'Shipped', 'Delivered'].map((status, index) => (
              <View key={status} className={`mr-2 rounded-full px-3 py-2 ${index === 0 ? 'bg-[#FB7701]' : 'bg-white'}`}>
                <Text className={`text-xs font-bold ${index === 0 ? 'text-white' : 'text-slate-700'}`}>{status}</Text>
              </View>
            ))}
          </ScrollView>
          {orders.map((order) => (
            <View key={order.id} className="mb-3 rounded-2xl bg-white p-4">
              <Text className="font-bold text-slate-900">
                Order #{order.id.slice(-8)}
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                {order.items.length} items · GH₵{order.total.toFixed(2)}
              </Text>
              <View className="mt-3 flex-row flex-wrap gap-2">
                {ORDER_STATUSES.map((status) => (
                  <Pressable
                    key={status}
                    onPress={() => updateStatus(order, status)}
                    className={`rounded-lg px-3 py-2 ${
                      order.status === status
                        ? 'bg-rose-600'
                        : 'bg-slate-100'
                    }`}>
                    <Text
                      className={`text-xs font-bold ${
                        order.status === status
                          ? 'text-white'
                          : 'text-slate-700'
                      }`}>
                      {status}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <Text className="mb-3 text-base font-black text-slate-900">Store Control</Text>
          {[
            ['Store status', 'Accepting orders'],
            ['Free shipping threshold', 'GH₵350'],
            ['Flash deal countdown', '6 hours'],
            ['Default currency', 'GHS'],
            ['Payment gateway', 'Mobile Money / Card'],
          ].map(([label, value]) => (
            <View key={label} className="mb-2 flex-row items-center rounded-2xl bg-white px-4 py-4">
              <View className="flex-1">
                <Text className="font-bold text-slate-800">{label}</Text>
                <Text className="mt-1 text-xs text-slate-500">{value}</Text>
              </View>
              {label === 'Store status' ? (
                <View className="h-7 w-12 justify-center rounded-full bg-[#138808] px-1"><View className="h-5 w-5 self-end rounded-full bg-white" /></View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
              )}
            </View>
          ))}
          <Pressable onPress={() => router.push('/(tabs)')} className="mt-4 items-center rounded-xl border border-orange-200 bg-[#FFF5EE] py-4">
            <Text className="font-bold text-[#FB7701]">Back to Customer View</Text>
          </Pressable>
        </ScrollView>
      )}

      <View className="absolute bottom-0 left-0 right-0 h-[64px] flex-row items-center justify-around border-t border-slate-200 bg-white">
        {([
          ['overview', 'home', 'Overview'],
          ['products', 'cube', 'Products'],
          ['orders', 'receipt', 'Orders'],
          ['settings', 'options', 'Settings'],
        ] as const).map(([value, icon, label]) => (
          <Pressable key={value} onPress={() => setTab(value)} className="h-[64px] flex-1 items-center justify-center">
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={22} color={tab === value ? '#C82027' : '#64748b'} />
            <Text className={`mt-1 text-[11px] ${tab === value ? 'font-black text-[#C82027]' : 'font-semibold text-slate-500'}`}>{label}</Text>
            {value === 'orders' && pendingOrders > 0 && (
              <View className="absolute right-[18%] top-2 h-4 min-w-4 items-center justify-center rounded-full bg-[#FB7701] px-1">
                <Text className="text-[9px] font-bold text-white">{pendingOrders}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      <ProductEditor
        product={editingProduct}
        visible={editorVisible}
        onClose={() => setEditorVisible(false)}
      />
    </SafeAreaView>
  );
}

function AdminGate() {
  const { role, roleLoading, roleError } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!roleLoading && role !== 'admin') {
      router.replace('/(tabs)');
    }
  }, [role, roleLoading, router]);

  if (roleLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#e11d48" />
      </SafeAreaView>
    );
  }

  if (role !== 'admin') {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50 px-8">
        <Ionicons name="shield-outline" size={48} color="#94a3b8" />
        <Text className="mt-4 text-xl font-black text-slate-900">
          Admin access required
        </Text>
        {roleError.length > 0 && (
          <Text className="mt-2 text-center text-sm text-rose-600">
            {roleError}
          </Text>
        )}
      </SafeAreaView>
    );
  }

  return <AdminDashboard />;
}

export default function AdminScreen() {
  return (
    <ProtectedRoute>
      <AdminGate />
    </ProtectedRoute>
  );
}
