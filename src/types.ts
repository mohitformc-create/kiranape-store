/**
 * Chaurasia Kirana App - Core Data Models
 */

export interface ProductVariant {
  id: string;
  weight_unit: string; // e.g. "500ml", "1L", "1kg", "5kg"
  price: number; // selling price
  mrp: number; // original price (MRP)
  stock?: number;
}

export type StoreDepartment = 'grocery' | 'stationery';

export interface Product {
  id: string;
  name: string;
  hindiName?: string; // Bilingual Hindi Product Name (e.g. आशीर्वाद आटा)
  category: string;
  department?: StoreDepartment;
  unit: string; // e.g., '1 kg', '5 kg', '1 Litre', '500 g', 'Pack of 4'
  originalPrice: number; // MRP in ₹
  discountPercent: number; // e.g., 15 for 15%
  finalPrice: number; // Calculated discounted selling price in ₹
  imageUrl: string;
  image?: string;
  image_url?: string;
  thumbnail?: string;
  isAvailable: boolean;
  stock?: number; // In-stock unit count
  stockCount?: number; // Alias for inventory count
  description?: string;
  barcode?: string;
  sku?: string;
  variants?: ProductVariant[];
  updatedAt: number;
  createdAt?: string | number;
  isRewardItem?: boolean;
  martBasePrice?: number;
  isMartItem?: boolean;
  isCartRecommended?: boolean; // When true, featured in Cart 'You Might Also Like'
  featuredInCart?: boolean; // Alias for cart suggestion
}

export interface ScannedBillItem {
  id: string;
  name: string;
  hindiName?: string;
  packSize: string;
  category: string;
  mrp: number;
  nrate: number; // Landed rate / purchase cost with GST
  autoSellingPrice: number; // Smart discounted selling price strictly lower than MRP
  quantity: number; // Packs received
  imageUrl: string;
  isExistingProduct?: boolean;
  existingProductId?: string;
  selected: boolean; // whether admin chooses to import it
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
  itemKey: string;
  isRewardItem?: boolean;
}

export interface OrderItemSummary {
  productId: string;
  variantId?: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
  total: number;
  isFreeGift?: boolean;
}

export type OrderStatus =
  | 'received'
  | 'processing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'New Order'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type DeliverySlot =
  | 'Morning (10:00 AM - 2:00 PM)'
  | 'Evening (7:00 PM - 9:00 PM)'
  | 'Bharosemand Doorstep Delivery'
  | 'Today Evening (5:00 PM - 8:00 PM)'
  | 'Tomorrow Morning (7:30 AM - 10:30 AM)'
  | 'Tomorrow Evening (5:00 PM - 8:00 PM)'
  | (string & {});

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  customerPhone?: string;
  customerDeviceId?: string;
  address: string;
  deliveryAddress?: string;
  deliverySlot?: string;
  deliveryMode?: 'delivery' | 'pickup';
  deliveryLocation?: string;
  couponCode?: string;
  couponDiscount?: number;
  items: OrderItemSummary[];
  itemsCount: number;
  subtotal?: number;
  subtotalOriginal: number;
  totalSavings: number;
  deliveryFee: number;
  deliveryCharge?: number;
  deliveryChargeRule?: string;
  totalPayable?: number;
  finalPayableAmount: number;
  totalAmount?: number;
  total?: number;
  unlockedRewards?: string[];
  paymentMethod: 'Cash on Delivery (COD)';
  status: OrderStatus;
  statusLabel?: string;
  createdAt: string;
  timestamp: number;
  userId?: string;
  slipPhoto?: string; // Captured customer ration slip photo (Base64 JPEG)
  parchiImageUrl?: string; // Handwritten parchi photo preview if order placed via Parchi
  slipImageUrl?: string; // Alias for ration slip photo preview
  voiceAudio?: string; // Customer recorded voice note audio (Base64 data URL)
  voiceNoteBase64?: string; // Recorded voice note audio (base64 data URI)
  voiceAudioUrl?: string; // Alias for recorded voice note audio
  isParchi?: boolean;
  orderType?: 'voice' | 'parchi' | 'cart';
  notes?: string;
}

export type UserRole = 'customer' | 'admin';

export interface AppUser {
  uid: string;
  email?: string;
  displayName?: string;
  phone?: string;
  address?: string;
  role: UserRole;
  isAnonymous?: boolean;
}

export type ProductCategory =
  | 'All'
  | 'Atta & Flours'
  | 'Rice & Dal'
  | 'Oil & Ghee'
  | 'Spices & Salt'
  | 'Dairy & Bakery'
  | 'Snacks & Biscuits'
  | 'Tea, Coffee & Drinks'
  | 'Household Essentials'
  | (string & {});

export interface CustomCategory {
  id: string;
  name: string; // English Name (e.g. "Pooja Samagri", "Baby Care", "Cold Drinks")
  hindiName?: string; // Hindi Name (e.g. "पूजा सामग्री")
  icon?: string; // Emoji or Icon identifier (e.g. "🪔", "🍼", "🥤")
  imageUrl?: string; // Custom 3D packshot or photo URL for the category
  image_url?: string; // Alias for Supabase schema
  department?: StoreDepartment;
  isSystem?: boolean;
  order?: number;
}

export interface ParchiOrder {
  id: string;
  customerName: string;
  phone?: string;
  customerPhone?: string;
  customerDeviceId?: string;
  address?: string;
  deliveryAddress?: string;
  deliveryLocation?: string;
  deliverySlot?: string;
  deliveryMode?: 'delivery' | 'pickup';
  deliveryFee?: number;
  deliveryChargeRule?: string;
  notes?: string;
  items?: any[];
  imageUrl?: string;
  imageBase64?: string;
  slipPhoto?: string;
  voiceAudio?: string;
  voiceNoteBase64?: string;
  createdAt: string;
  timestamp: number;
  status: 'Pending' | 'Pending Verification' | 'Order Created' | 'Packed' | 'Delivered' | 'Cancelled' | string;
}

export interface StoreSettings {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  address: string;
  serviceArea?: string; // Store Service Area / City (default: "Waidhan, Singrauli")
  deliveryTime: string;
  deliveryTagline?: string; // e.g. "Shuddh Samaan, Bharosemand Delivery - Waidhan Store"
  minOrderForFreeDelivery: number;
  deliveryCharge: number;
  adminPin: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  updatedAt?: number;
}

export type BannerTargetType = 'product' | 'category' | 'parchi' | 'whatsapp';

export interface PromoBanner {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  imageUrl: string;
  linkCategory?: string;
  isActive: boolean;
  order?: number;
  createdAt?: number;
  gradient?: string;
  buttonText?: string;
  actionType?: 'stayfree_deal' | 'parle_deal' | 'free_delivery' | 'parchi' | 'stationery' | 'category' | 'whatsapp' | 'product' | 'shop_now';
  actionPayload?: string;
  targetType?: BannerTargetType;
  productId?: string;
  showDirectAdd?: boolean;
}

export type StoreInfo = StoreSettings;


