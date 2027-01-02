import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { auth, db } from '@/lib/firebase';
import {
  EmptyState,
  PillChip,
  PrimaryButton,
  SectionCard,
  SettingRow,
} from '@/components/ui/Primitives';

import type {
  Order,
  OrderStatus,
  Product,
} from '../shared/types';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
];

async function uploadImageToCloudinary(uri: string): Promise<string> {
  if (uri.startsWith('http')) {
    return uri;
  }

  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  const apiKey = process.env.EXPO_PUBLIC_CLOUDINARY_API_KEY;

  if (!cloudName || !uploadPreset || !apiKey) {
    throw new Error('Missing Cloudinary env vars');
  }

  const manipulated = await ImageManipulator.manipulate(uri)
    .resize({ width: 1000 })
    .renderAsync();
  const compressed = await manipulated.saveAsync({
    compress: 0.75,
    format: SaveFormat.JPEG,
  });

  let responseStatus = 0;
  let responseText = '';

  try {
    const parameters = {
      api_key: apiKey,
      upload_preset: uploadPreset,
      folder: 'e-value/products',
    };
    console.log('UPLOAD PARAMS:', JSON.stringify(parameters));

    const response = await FileSystem.uploadAsync(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      compressed.uri,
      {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.MULTIPART,
        fieldName: 'file',
        parameters,
      },
    );
    responseStatus = response.status;
    responseText = response.body;

    if (response.status < 200 || response.status >= 300) {
      console.error('[Cloudinary upload]', response.status, response.body);
      throw new Error(
        `Cloudinary upload failed (${response.status}): ${response.body}`,
      );
    }

    const data = JSON.parse(response.body) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!data.secure_url) {
      console.error('[Cloudinary upload]', response.status, response.body);
      throw new Error(
        data.error?.message || 'Cloudinary upload failed',
      );
    }

    console.log('[Cloudinary upload] success', data.secure_url);
    return data.secure_url;
  } catch (uploadError: unknown) {
    const errorText =
      uploadError instanceof Error ? uploadError.message : String(uploadError);
    console.error(
      '[Cloudinary upload]',
      responseStatus,
      responseText || errorText,
    );
    if (uploadError instanceof Error && uploadError.message.startsWith('Cloudinary upload failed')) {
      throw uploadError;
    }
    throw new Error(`Cloudinary upload failed: ${errorText}`);
  }
}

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
    setImageUri(product?.images[0] ?? product?.imageUrl ?? '');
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
      const imageUrl = await uploadImageToCloudinary(imageUri);
      const discountPercent = Math.round(
        (1 - parsedPrice / parsedOriginalPrice) * 100,
      );
      const productData = {
        name: title.trim(),
        title: title.trim(),
        description: description.trim(),
        price: parsedPrice,
        originalPrice: parsedOriginalPrice,
        discountPercent: Math.max(0, discountPercent),
        category: category.trim(),
        imageUrl,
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
        createdAt: serverTimestamp(),
      };

      if (product) {
        await updateDoc(doc(db, 'products', product.id), productData);
      } else {
        await addDoc(collection(db, 'products'), productData);
      }

      onClose();
    } catch (saveError: unknown) {
      const message =
        saveError instanceof Error
          ? saveError.message
          : 'Product save failed.';
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.editorScreen}>
        <View style={styles.editorHeader}>
          <Text style={styles.editorHeaderTitle}>
            {product ? 'Edit Product' : 'Add Product'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            style={({ pressed }) => [
              styles.editorCloseButton,
              pressed && styles.editorClosePressed,
            ]}>
            <Ionicons name="close" size={24} color="#64748b" />
          </Pressable>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.editorScrollContent}>
          <Pressable
            onPress={pickImage}
            style={({ pressed }) => [
              styles.editorImagePicker,
              pressed && styles.editorImagePickerPressed,
            ]}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                resizeMode="cover"
                style={styles.editorImagePreview}
              />
            ) : (
              <>
                <View style={styles.editorAddPhotoIcon}>
                  <Ionicons name="add" size={24} color="#FB7701" />
                </View>
                <Text style={styles.editorAddPhotoText}>
                  Add Photo
                </Text>
              </>
            )}
          </Pressable>

          <View style={styles.editorField}>
            <Text style={styles.editorLabel}>Product Name</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Enter product name"
              style={styles.editorInput}
            />
          </View>

          <View style={styles.editorField}>
            <Text style={styles.editorLabel}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Enter product description"
              multiline
              textAlignVertical="top"
              style={[styles.editorInput, styles.editorDescriptionInput]}
            />
          </View>

          <View style={styles.editorPriceRow}>
            <View style={styles.editorPriceField}>
              <Text style={styles.editorLabel}>Sale Price (GH₵)</Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                placeholder="0.00"
                keyboardType="decimal-pad"
                style={styles.editorInput}
              />
            </View>
            <View style={styles.editorPriceField}>
              <Text style={styles.editorLabel}>Original Price (GH₵)</Text>
              <TextInput
                value={originalPrice}
                onChangeText={setOriginalPrice}
                placeholder="0.00"
                keyboardType="decimal-pad"
                style={styles.editorInput}
              />
            </View>
          </View>

          <View style={styles.editorField}>
            <Text style={styles.editorLabel}>Stock</Text>
            <TextInput
              value={stock}
              onChangeText={setStock}
              placeholder="0"
              keyboardType="number-pad"
              style={styles.editorInput}
            />
          </View>

          <View style={styles.editorField}>
            <Text style={styles.editorLabel}>Category</Text>
            <TextInput
              value={category}
              onChangeText={setCategory}
              placeholder="Category"
              style={styles.editorInput}
            />
          </View>

          {error.length > 0 && (
            <Text style={styles.editorError}>{error}</Text>
          )}
        </ScrollView>

        <View style={styles.editorFooter}>
          <Pressable
            disabled={saving}
            onPress={saveProduct}
            style={({ pressed }) => [
              styles.editorSaveButton,
              pressed && !saving && styles.editorSaveButtonPressed,
              saving && styles.editorSaveButtonDisabled,
            ]}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.editorSaveButtonText}>Save Product</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'settings'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [productFilter, setProductFilter] = useState('All');
  const [orderFilter, setOrderFilter] = useState('All');
  const [updatingOrderId, setUpdatingOrderId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [shippingThreshold, setShippingThreshold] = useState(350);
  const [thresholdDraft, setThresholdDraft] = useState('350');
  const [thresholdEditorVisible, setThresholdEditorVisible] = useState(false);
  const [thresholdSaving, setThresholdSaving] = useState(false);
  const [supportEmail, setSupportEmail] = useState('support@megstep.com');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportWhatsApp, setSupportWhatsApp] = useState('');
  const [supportDraftEmail, setSupportDraftEmail] = useState('support@megstep.com');
  const [supportDraftPhone, setSupportDraftPhone] = useState('');
  const [supportDraftWhatsApp, setSupportDraftWhatsApp] = useState('');
  const [supportEditorVisible, setSupportEditorVisible] = useState(false);
  const [supportSaving, setSupportSaving] = useState(false);
  const [messageEditorVisible, setMessageEditorVisible] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messageRecipientUid, setMessageRecipientUid] = useState('');
  const [messageRecipientName, setMessageRecipientName] = useState('');
  const [messageUsers, setMessageUsers] = useState<Array<{ uid: string; displayName: string; email: string }>>([]);
  const [messageSending, setMessageSending] = useState(false);
  const [adminMessages, setAdminMessages] = useState<Array<{
    id: string;
    text: string;
    senderRole: 'admin' | 'customer';
    senderName?: string;
    recipientName?: string;
  }>>([]);

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'products'),
        (snapshot) => {
          setProducts(
            snapshot.docs.map((document) => {
              const data = document.data() as Partial<Product> & {
                name?: string;
                imageUrl?: string;
              };
              return {
                id: document.id,
                ...data,
                title: data.title ?? data.name ?? 'Untitled product',
                images:
                  data.images?.length
                    ? data.images
                    : data.imageUrl
                      ? [data.imageUrl]
                      : [],
              } as Product;
            }),
          );
        },
        (snapshotError) => setError(snapshotError.message),
      ),
    [],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadStoreSettings() {
      try {
        const snapshot = await getDoc(doc(db, 'storeSettings', 'main'));
        const value = Number(snapshot.data()?.freeShippingThreshold);
        if (!cancelled && Number.isFinite(value) && value >= 0) {
          setShippingThreshold(value);
          setThresholdDraft(String(value));
        }
        setSupportEmail(
          typeof snapshot.data()?.supportEmail === 'string'
            ? snapshot.data()?.supportEmail
            : 'support@megstep.com',
        );
        setSupportPhone(
          typeof snapshot.data()?.supportPhone === 'string'
            ? snapshot.data()?.supportPhone
            : '',
        );
        setSupportWhatsApp(
          typeof snapshot.data()?.supportWhatsApp === 'string'
            ? snapshot.data()?.supportWhatsApp
            : '',
        );
      } catch (settingsError) {
        if (!cancelled) {
          setError(
            settingsError instanceof Error
              ? settingsError.message
              : 'Store settings could not be loaded.',
          );
        }
      }
    }

    void loadStoreSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadAdminMessages() {
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) throw new Error('Sign in again.');
      const response = await fetch(`${apiUrl}/api/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json() as {
        messages?: Array<{
          id: string;
          text: string;
          senderRole: 'admin' | 'customer';
          senderName?: string;
          recipientName?: string;
        }>;
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error || 'Messages could not be loaded.');
      setAdminMessages(Array.isArray(payload.messages) ? payload.messages : []);
    } catch (messageError) {
      setError(
        messageError instanceof Error
          ? messageError.message
          : 'Messages could not be loaded.',
      );
    }
  }

  useEffect(() => {
    void loadAdminMessages();
  }, []);

  async function saveShippingThreshold() {
    const nextValue = Number(thresholdDraft);
    if (!Number.isFinite(nextValue) || nextValue < 0) {
      Alert.alert('Invalid amount', 'Enter a valid shipping threshold.');
      return;
    }

    setThresholdSaving(true);
    try {
      await setDoc(
        doc(db, 'storeSettings', 'main'),
        { freeShippingThreshold: nextValue },
        { merge: true },
      );
      setShippingThreshold(nextValue);
      setThresholdEditorVisible(false);
      setStatusMessage(`Free shipping threshold changed to GH₵${nextValue.toFixed(2)}`);
      Alert.alert(
        'Threshold updated',
        `Free shipping now starts at GH₵${nextValue.toFixed(2)}.`,
      );
    } catch (settingsError) {
      setError(
        settingsError instanceof Error
          ? settingsError.message
          : 'Shipping threshold could not be updated.',
      );
    } finally {
      setThresholdSaving(false);
    }
  }

  async function saveSupportDetails() {
    const email = supportDraftEmail.trim();
    if (!email) {
      Alert.alert('Support email required', 'Enter an email address.');
      return;
    }

    setSupportSaving(true);
    try {
      await setDoc(
        doc(db, 'storeSettings', 'main'),
        {
          supportEmail: email,
          supportPhone: supportDraftPhone.trim(),
          supportWhatsApp: supportDraftWhatsApp.trim(),
        },
        { merge: true },
      );
      setSupportEmail(email);
      setSupportPhone(supportDraftPhone.trim());
      setSupportWhatsApp(supportDraftWhatsApp.trim());
      setSupportEditorVisible(false);
      Alert.alert('Support details updated', 'Customer support details were saved.');
    } catch (supportError) {
      setError(
        supportError instanceof Error
          ? supportError.message
          : 'Support details could not be updated.',
      );
    } finally {
      setSupportSaving(false);
    }
  }

  async function openMessageComposer() {
    setMessageText('');
    setMessageRecipientUid('');
    setMessageRecipientName('');
    setMessageEditorVisible(true);

    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) throw new Error('Sign in again.');
      const response = await fetch(`${apiUrl}/api/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json() as {
        users?: Array<{ uid: string; displayName: string; email: string }>;
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error || 'Customers could not be loaded.');
      setMessageUsers(Array.isArray(payload.users) ? payload.users : []);
    } catch (messageLoadError) {
      setError(
        messageLoadError instanceof Error
          ? messageLoadError.message
          : 'Customers could not be loaded.',
      );
    }
  }

  async function sendAdminMessage() {
    const text = messageText.trim();
    if (!text) {
      Alert.alert('Message required', 'Type a message before sending.');
      return;
    }

    setMessageSending(true);
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) throw new Error('Sign in again.');
      const response = await fetch(`${apiUrl}/api/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          recipientUid: messageRecipientUid || null,
          recipientName: messageRecipientName,
        }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error || 'Message could not be sent.');
      setMessageText('');
      setMessageEditorVisible(false);
      await loadAdminMessages();
      Alert.alert(
        'Message sent',
        messageRecipientUid
          ? `Sent to ${messageRecipientName || 'customer'}.`
          : 'Sent to all clients.',
      );
    } catch (messageError) {
      setError(
        messageError instanceof Error
          ? messageError.message
          : 'Message could not be sent.',
      );
    } finally {
      setMessageSending(false);
    }
  }

  async function loadOrders() {
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) throw new Error('Sign in again.');
      const response = await fetch(`${apiUrl}/api/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json() as { orders?: Order[]; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Orders fetch failed.');
      const nextOrders = Array.isArray(payload.orders) ? payload.orders : [];
      console.log('ADMIN ORDERS got:', nextOrders.length);
      setOrders(nextOrders);
      setOrdersLoaded(true);
      setError('');
    } catch (ordersError) {
      const message =
        ordersError instanceof Error
          ? ordersError.message
          : 'Orders fetch failed.';
      console.error('ADMIN ORDERS fetch failed:', message);
      setOrders([]);
      setOrdersLoaded(false);
      setError(message);
    }
  }

  useEffect(() => {
    void loadOrders();
  }, []);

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
    setUpdatingOrderId(order.id);
    setStatusMessage('');
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      const token = await auth.currentUser?.getIdToken(true);
      if (!token) throw new Error('Sign in again.');
      const response = await fetch(`${apiUrl}/api/orders`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ orderId: order.id, status }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error || 'Order status update failed.');
      await loadOrders();
      setStatusMessage(`Status changed to ${status}`);
      Alert.alert('Status updated', `Order moved to ${status}.`);
    } catch (statusError: unknown) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : 'Order status update failed.',
      );
    } finally {
      setUpdatingOrderId('');
    }
  }

  const lowStock = products.filter((product) => product.stock <= 5).length;
  const pendingOrders = orders.filter((order) => order.status === 'Processing').length;
  const filteredAdminOrders =
    orderFilter === 'All'
      ? orders
      : orders.filter((order) => {
          if (orderFilter === 'Pending') {
            return order.status === 'Pending';
          }
          return order.status === orderFilter;
        });
  const filteredProducts = products.filter((product) => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      normalizedQuery.length === 0 ||
      product.title.toLowerCase().includes(normalizedQuery) ||
      product.id.toLowerCase().includes(normalizedQuery);
    const matchesFilter =
      productFilter === 'All' ||
      (productFilter === 'Active' && product.stock > 0) ||
      (productFilter === 'Out of Stock' && product.stock <= 0) ||
      (productFilter === 'Flash Deals' && product.isFlashDeal);

    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.adminHeader}>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Admin Panel</Text>
          <Text style={styles.headerSubtitle}>Store Overview</Text>
        </View>
        <Pressable
          onPress={() => { setEditingProduct(null); setEditorVisible(true); }}
          style={({ pressed }) => [
            styles.addProductButton,
            pressed && styles.addProductButtonPressed,
          ]}>
          <Text style={styles.addProductButtonText}>+ Add Product</Text>
        </Pressable>
      </View>

      {error.length > 0 && (
        <Text className="mx-4 mt-3 text-sm text-rose-600">{error}</Text>
      )}

      {tab === 'overview' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          <View style={styles.metricsGrid}>
            {[
              ['Today’s Sales', 'GH₵12,450', '#138808', 'trending-up'],
              ['Pending Orders', String(pendingOrders), '#FB7701', 'time-outline'],
              ['Total Products', String(products.length), '#334155', 'cube-outline'],
              ['Low Stock Alerts', String(lowStock), '#C82027', 'alert-circle-outline'],
            ].map(([label, value, color, icon]) => (
              <View key={label} style={styles.metricWrapper}>
                <SectionCard style={styles.metricCard}>
                  <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={22} color={color} />
                  <Text style={styles.metricLabel}>{label}</Text>
                  <Text style={styles.metricValue}>{value}</Text>
                </SectionCard>
              </View>
            ))}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickActionsRow}
            style={styles.quickActionsScroll}>
            {['Add Product', 'Flash Deals', 'Create Coupon', 'Broadcast'].map((label) => (
              <PillChip
                key={label}
                label={label}
                active={false}
                onPress={() => {
                  if (label === 'Add Product') {
                    setEditingProduct(null);
                    setEditorVisible(true);
                  } else if (label === 'Broadcast') {
                    void openMessageComposer();
                  }
                }}
              />
            ))}
          </ScrollView>
          <Text className="mb-3 text-base font-black text-slate-900">Recent Orders</Text>
          {orders.slice(0, 5).map((order) => (
            <SectionCard key={order.id} style={{ marginBottom: 12, padding: 16, flexDirection: 'row', alignItems: 'center' }}>
              <View className="flex-1">
                <Text className="font-black text-slate-900">#{order.id.slice(-8)}</Text>
                <Text className="mt-1 text-xs text-slate-500">{order.items.length} items · GH₵{order.total.toFixed(2)}</Text>
              </View>
              <View className={`rounded-full px-3 py-1.5 ${order.status === 'Delivered' ? 'bg-green-100' : order.status === 'Shipped' ? 'bg-blue-100' : 'bg-orange-100'}`}>
                <Text className={`text-xs font-bold ${order.status === 'Delivered' ? 'text-[#138808]' : order.status === 'Shipped' ? 'text-blue-700' : 'text-[#FB7701]'}`}>{order.status}</Text>
              </View>
            </SectionCard>
          ))}
        </ScrollView>
      ) : tab === 'products' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <View className="mb-3 h-11 flex-row items-center rounded-full border border-[#E5E7EB] bg-white px-[14px]">
            <Ionicons name="search" size={19} color="#94a3b8" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by name or SKU"
              placeholderTextColor="#94a3b8"
              className="h-11 flex-1 px-3 text-sm text-slate-900"
            />
            {searchQuery ? (
              <Pressable
                accessibilityLabel="Clear search"
                onPress={() => setSearchQuery('')}
                className="h-10 w-10 items-center justify-center">
                <Ionicons name="close-circle" size={20} color="#94a3b8" />
              </Pressable>
            ) : null}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
            {['All', 'Active', 'Out of Stock', 'Flash Deals', 'Drafts'].map((filter) => (
              <PillChip
                key={filter}
                label={filter}
                active={productFilter === filter}
                onPress={() => setProductFilter(filter)}
              />
            ))}
          </ScrollView>

          {filteredProducts.map((product) => (
            <SectionCard key={product.id} style={{ marginBottom: 10, minHeight: 80, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 }}>
              <View className="min-w-0 flex-1 flex-row items-center">
              {(product.images[0] ?? product.imageUrl) ? (
                <Image
                  source={{ uri: product.images[0] ?? product.imageUrl }}
                  className="h-14 w-14 rounded-lg"
                />
              ) : (
                <View className="h-14 w-14 items-center justify-center rounded-lg bg-slate-100">
                  <Ionicons name="image-outline" size={24} color="#94a3b8" />
                </View>
              )}
              <View className="ml-3 flex-1 pr-2">
                <Text numberOfLines={1} className="text-sm font-bold text-slate-800">
                  {product.title}
                </Text>
                <Text className="mt-1 text-[11px] text-slate-400">
                  SKU #{product.id.slice(-8).toUpperCase()}
                </Text>
                <Text className="mt-1 text-sm font-black text-[#C82027]">
                  GH₵{product.price.toFixed(2)}
                </Text>
              </View>
              </View>
              <View className="ml-2 items-end">
                <View className={`mb-2 rounded-full px-2 py-1 ${product.stock <= 5 ? 'bg-red-50' : 'bg-green-50'}`}>
                  <Text className={`text-[10px] font-bold ${product.stock <= 5 ? 'text-[#C82027]' : 'text-[#138808]'}`}>
                    {product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`}
                  </Text>
                </View>
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => { setEditingProduct(product); setEditorVisible(true); }}
                    className="h-10 items-center justify-center rounded-full border border-slate-200 px-3">
                    <Text className="text-xs font-bold text-slate-700">Edit</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel={`Delete ${product.title}`}
                    onPress={() => deleteProduct(product)}
                    className="h-10 w-10 items-center justify-center rounded-full border border-red-100 bg-red-50">
                    <Ionicons name="trash-outline" size={17} color="#C82027" />
                  </Pressable>
                </View>
              </View>
            </SectionCard>
          ))}
        </ScrollView>
      ) : tab === 'orders' ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
            {['All', 'Pending', 'Processing', 'Shipped', 'Delivered'].map((status) => (
              <PillChip
                key={status}
                label={status}
                active={orderFilter === status}
                onPress={() => setOrderFilter(status)}
              />
            ))}
          </ScrollView>
          {ordersLoaded && filteredAdminOrders.length === 0 ? (
            <SectionCard style={{ marginTop: 12 }}>
              <EmptyState title="No orders yet" subtitle="Paid orders will appear here." icon="receipt-outline" />
            </SectionCard>
          ) : filteredAdminOrders.map((order) => (
            <SectionCard key={order.id} style={{ marginBottom: 12, padding: 16 }}>
              {statusMessage.length > 0 ? (
                <Text className="mb-2 text-xs font-bold text-[#138808]">
                  {statusMessage}
                </Text>
              ) : null}
              <Text className="font-bold text-slate-900">
                Order #{order.id.slice(-8)}
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                {order.items.length} items · GH₵{order.total.toFixed(2)}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                {ORDER_STATUSES.map((status) => (
                  <PillChip
                    key={status}
                    label={status}
                    active={order.status === status}
                    onPress={() => updateStatus(order, status)}
                  />
                ))}
              </ScrollView>
            </SectionCard>
          ))}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
          <Text className="mx-4 mb-3 mt-4 text-base font-black text-slate-900">Store Control</Text>
          <SectionCard style={{ marginHorizontal: 16, overflow: 'hidden' }}>
            {[
              ['Free shipping threshold', `GH₵${shippingThreshold.toFixed(2)}`],
              ['Flash deal countdown', '6 hours'],
              ['Default currency', 'GHS'],
              ['Payment gateway', 'Mobile Money / Card'],
            ].map(([label, value], index) => (
              <SettingRow
                key={label}
                label={label}
                value={value}
                onPress={
                  label === 'Free shipping threshold'
                    ? () => {
                        setThresholdDraft(String(shippingThreshold));
                        setThresholdEditorVisible(true);
                      }
                    : undefined
                }
                border={index < 3}
              />
            ))}
          </SectionCard>
          <Text className="mx-4 mb-3 mt-5 text-base font-black text-slate-900">Customer Support</Text>
          <SectionCard style={{ marginHorizontal: 16, overflow: 'hidden' }}>
            <SettingRow
              label="Support email"
              value={supportEmail}
              onPress={() => {
                setSupportDraftEmail(supportEmail);
                setSupportDraftPhone(supportPhone);
                setSupportDraftWhatsApp(supportWhatsApp);
                setSupportEditorVisible(true);
              }}
              border
            />
            <SettingRow
              label="Support phone"
              value={supportPhone || 'Not set'}
              onPress={() => {
                setSupportDraftEmail(supportEmail);
                setSupportDraftPhone(supportPhone);
                setSupportDraftWhatsApp(supportWhatsApp);
                setSupportEditorVisible(true);
              }}
              border
            />
            <SettingRow
              label="WhatsApp"
              value={supportWhatsApp || 'Not set'}
              onPress={() => {
                setSupportDraftEmail(supportEmail);
                setSupportDraftPhone(supportPhone);
                setSupportDraftWhatsApp(supportWhatsApp);
                setSupportEditorVisible(true);
              }}
              border={false}
            />
          </SectionCard>
          <View className="mx-4 mb-3 mt-5 flex-row items-center justify-between">
            <Text className="text-base font-black text-slate-900">Messages</Text>
            <PillChip
              label="Broadcast"
              active={false}
              onPress={() => void openMessageComposer()}
            />
          </View>
          <SectionCard style={{ marginHorizontal: 16, padding: 16 }}>
            {adminMessages.length === 0 ? (
              <EmptyState
                title="No messages yet"
                subtitle="Customer and admin messages will appear here."
                icon="chatbubble-outline"
              />
            ) : (
              adminMessages.slice(0, 20).map((message) => (
                <View
                  key={message.id}
                  className="mb-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-black text-slate-700">
                      {message.senderRole === 'admin'
                        ? 'Admin'
                        : message.senderName || 'Customer'}
                    </Text>
                    {message.recipientName ? (
                      <Text className="text-[10px] text-slate-400">
                        To {message.recipientName}
                      </Text>
                    ) : null}
                  </View>
                  <Text className="mt-2 text-sm leading-5 text-slate-800">
                    {message.text}
                  </Text>
                </View>
              ))
            )}
          </SectionCard>
          <PrimaryButton
            label="Back to Customer View"
            onPress={() => router.push('/(tabs)')}
            style={{ marginHorizontal: 16, marginTop: 20, backgroundColor: '#FFF5EE', borderWidth: 1, borderColor: '#FED7AA' }}
          />
        </ScrollView>
      )}

      <View style={styles.bottomNav}>
        {([
          ['overview', 'home', 'Overview'],
          ['products', 'cube', 'Products'],
          ['orders', 'receipt', 'Orders'],
          ['settings', 'options', 'Settings'],
        ] as const).map(([value, icon, label]) => (
          <Pressable
            key={value}
            onPress={() => setTab(value)}
            style={({ pressed }) => [
              styles.navItem,
              pressed && styles.navItemPressed,
            ]}>
            <Ionicons
              name={icon as keyof typeof Ionicons.glyphMap}
              size={22}
              color={tab === value ? '#C82027' : '#64748B'}
            />
            <Text style={[
              styles.navLabel,
              tab === value && styles.navLabelActive,
            ]}>{label}</Text>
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
      <Modal
        visible={thresholdEditorVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setThresholdEditorVisible(false)}>
        <SafeAreaView edges={['bottom']} style={styles.thresholdBackdrop}>
          <Pressable
            accessibilityLabel="Close threshold editor"
            onPress={() => setThresholdEditorVisible(false)}
            style={styles.thresholdBackdropPressable}
          />
          <SectionCard style={styles.thresholdSheet}>
            <View style={styles.thresholdHeader}>
              <View style={styles.thresholdHeaderCopy}>
                <Text style={styles.thresholdTitle}>
                  Free shipping threshold
                </Text>
                <Text style={styles.thresholdSubtitle}>
                  Set the minimum cart amount for free shipping.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={() => setThresholdEditorVisible(false)}
                style={styles.thresholdCloseButton}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.thresholdLabel}>Threshold amount</Text>
            <View style={styles.thresholdInputRow}>
              <Text style={styles.thresholdCurrency}>GH₵</Text>
              <TextInput
                value={thresholdDraft}
                onChangeText={setThresholdDraft}
                keyboardType="decimal-pad"
                placeholder="350.00"
                placeholderTextColor="#94A3B8"
                style={styles.thresholdInput}
              />
            </View>

            <View style={styles.thresholdActions}>
              <Pressable
                onPress={() => setThresholdEditorVisible(false)}
                style={styles.thresholdCancelButton}>
                <Text style={styles.thresholdCancelText}>Cancel</Text>
              </Pressable>
              <PrimaryButton
                label={thresholdSaving ? 'Saving...' : 'Save'}
                disabled={thresholdSaving}
                loading={thresholdSaving}
                onPress={() => void saveShippingThreshold()}
                style={{ flex: 1, height: 48, borderRadius: 12 }}
              />
            </View>
          </SectionCard>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={supportEditorVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSupportEditorVisible(false)}>
        <SafeAreaView edges={['bottom']} style={styles.thresholdBackdrop}>
          <Pressable
            accessibilityLabel="Close support details editor"
            onPress={() => setSupportEditorVisible(false)}
            style={styles.thresholdBackdropPressable}
          />
          <SectionCard style={styles.thresholdSheet}>
            <View style={styles.thresholdHeader}>
              <View style={styles.thresholdHeaderCopy}>
                <Text style={styles.thresholdTitle}>Customer support details</Text>
                <Text style={styles.thresholdSubtitle}>
                  Update how customers contact your store.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Close"
                onPress={() => setSupportEditorVisible(false)}
                style={styles.thresholdCloseButton}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.thresholdLabel}>Support email</Text>
            <TextInput
              value={supportDraftEmail}
              onChangeText={setSupportDraftEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="support@example.com"
              style={[styles.thresholdInput, { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, width: '100%' }]}
            />
            <Text style={[styles.thresholdLabel, { marginTop: 12 }]}>Support phone</Text>
            <TextInput
              value={supportDraftPhone}
              onChangeText={setSupportDraftPhone}
              keyboardType="phone-pad"
              placeholder="+233..."
              style={[styles.thresholdInput, { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, width: '100%' }]}
            />
            <Text style={[styles.thresholdLabel, { marginTop: 12 }]}>WhatsApp number</Text>
            <TextInput
              value={supportDraftWhatsApp}
              onChangeText={setSupportDraftWhatsApp}
              keyboardType="phone-pad"
              placeholder="233..."
              style={[styles.thresholdInput, { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, width: '100%' }]}
            />

            <View style={styles.thresholdActions}>
              <Pressable
                onPress={() => setSupportEditorVisible(false)}
                style={styles.thresholdCancelButton}>
                <Text style={styles.thresholdCancelText}>Cancel</Text>
              </Pressable>
              <PrimaryButton
                label={supportSaving ? 'Saving...' : 'Save'}
                disabled={supportSaving}
                loading={supportSaving}
                onPress={() => void saveSupportDetails()}
                style={{ flex: 1, height: 48, borderRadius: 12 }}
              />
            </View>
          </SectionCard>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={messageEditorVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMessageEditorVisible(false)}>
        <SafeAreaView edges={['bottom']} style={styles.thresholdBackdrop}>
          <Pressable
            accessibilityLabel="Close message composer"
            onPress={() => setMessageEditorVisible(false)}
            style={styles.thresholdBackdropPressable}
          />
          <SectionCard style={[styles.thresholdSheet, { maxHeight: '82%' }]}>
            <View style={styles.thresholdHeader}>
              <View style={styles.thresholdHeaderCopy}>
                <Text style={styles.thresholdTitle}>Compose message</Text>
                <Text style={styles.thresholdSubtitle}>
                  Send to everyone or one client.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Close"
                onPress={() => setMessageEditorVisible(false)}
                style={styles.thresholdCloseButton}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.thresholdLabel}>Recipients</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
              <PillChip
                label="All clients"
                active={!messageRecipientUid}
                onPress={() => {
                  setMessageRecipientUid('');
                  setMessageRecipientName('');
                }}
              />
              {messageUsers.map((customer) => (
                <PillChip
                  key={customer.uid}
                  label={customer.displayName || customer.email}
                  active={messageRecipientUid === customer.uid}
                  onPress={() => {
                    setMessageRecipientUid(customer.uid);
                    setMessageRecipientName(
                      customer.displayName || customer.email || 'Customer',
                    );
                  }}
                />
              ))}
            </ScrollView>

            <Text style={styles.thresholdLabel}>Message</Text>
            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              multiline
              textAlignVertical="top"
              placeholder="Type an announcement or private message..."
              style={[
                styles.thresholdInput,
                {
                  height: 120,
                  width: '100%',
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                  borderRadius: 12,
                  paddingTop: 12,
                },
              ]}
            />

            <View style={styles.thresholdActions}>
              <Pressable
                onPress={() => setMessageEditorVisible(false)}
                style={styles.thresholdCancelButton}>
                <Text style={styles.thresholdCancelText}>Cancel</Text>
              </Pressable>
              <PrimaryButton
                label={messageSending ? 'Sending...' : 'Send'}
                disabled={messageSending}
                loading={messageSending}
                onPress={() => void sendAdminMessage()}
                style={{ flex: 1, height: 48, borderRadius: 12 }}
              />
            </View>
          </SectionCard>
        </SafeAreaView>
      </Modal>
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F6F8' },
  thresholdBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
  },
  thresholdBackdropPressable: {
    ...StyleSheet.absoluteFill,
  },
  thresholdSheet: {
    zIndex: 2,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  thresholdHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  thresholdHeaderCopy: { flex: 1, paddingRight: 12 },
  thresholdTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  thresholdSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#64748B',
  },
  thresholdCloseButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#F8FAFC',
  },
  thresholdLabel: {
    marginTop: 8,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '800',
    color: '#475569',
  },
  thresholdInputRow: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  thresholdCurrency: {
    height: 52,
    width: 64,
    textAlign: 'center',
    textAlignVertical: 'center',
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
    fontSize: 15,
    fontWeight: '900',
    color: '#FB7701',
  },
  thresholdInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  thresholdActions: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 12,
  },
  thresholdCancelButton: {
    height: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  thresholdCancelText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#475569',
  },
  adminHeader: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerCopy: { flexShrink: 1 },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: '#64748B',
  },
  addProductButton: {
    minHeight: 48,
    marginLeft: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#FB7701',
    paddingHorizontal: 16,
  },
  addProductButtonPressed: { backgroundColor: '#D95F00' },
  addProductButtonText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metricWrapper: {
    width: '50%',
    marginBottom: 12,
    paddingHorizontal: 6,
  },
  metricCard: {
    minHeight: 120,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 14,
  },
  metricLabel: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  metricValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  quickActionsScroll: {
    height: 60,
    marginBottom: 12,
  },
  quickActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickAction: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 24,
    backgroundColor: '#FFF5EE',
    paddingHorizontal: 16,
  },
  quickActionPressed: { backgroundColor: '#FFEDD5' },
  quickActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FB7701',
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  navItem: {
    height: 64,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemPressed: { backgroundColor: '#F8FAFC' },
  navLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  navLabelActive: {
    fontWeight: '900',
    color: '#C82027',
  },
  editorScreen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  editorHeader: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  editorHeaderTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  editorCloseButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  editorClosePressed: {
    backgroundColor: '#F1F5F9',
  },
  editorScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  editorImagePicker: {
    height: 176,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  editorImagePickerPressed: {
    backgroundColor: '#FFF7F2',
  },
  editorImagePreview: {
    width: '100%',
    height: '100%',
  },
  editorAddPhotoIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#FFF1E6',
  },
  editorAddPhotoText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '800',
    color: '#FB7701',
  },
  editorField: {
    marginBottom: 14,
  },
  editorLabel: {
    marginBottom: 7,
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
  },
  editorInput: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  editorDescriptionInput: {
    height: 112,
    paddingTop: 12,
  },
  editorPriceRow: {
    marginBottom: 14,
    flexDirection: 'row',
    gap: 12,
  },
  editorPriceField: {
    flex: 1,
  },
  editorError: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 19,
    color: '#C82027',
  },
  editorFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  editorSaveButton: {
    width: '100%',
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FB7701',
  },
  editorSaveButtonPressed: {
    backgroundColor: '#D95F00',
  },
  editorSaveButtonDisabled: {
    opacity: 0.75,
  },
  editorSaveButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
