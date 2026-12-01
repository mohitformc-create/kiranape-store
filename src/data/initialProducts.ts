import { Product, StoreSettings, PromoBanner } from '../types';

export const INITIAL_PRODUCTS: Product[] = [];
export const DEFAULT_CATALOG: Product[] = [];
export const initialProducts: Product[] = [];

export const STORE_DEFAULTS: StoreSettings = {
  name: 'Chaurasia Kirana Store',
  tagline: 'Ghar tak taaza kirana, sabse tezi se!',
  phone: '9424316081',
  whatsapp: '9424316081',
  address: 'थाना रोड, बैढ़न',
  serviceArea: 'बैढ़न, सिंगरौली',
  deliveryTime: 'Bharosemand Delivery',
  deliveryTagline: 'Shuddh Samaan, Bharosemand Delivery - Waidhan Store',
  minOrderForFreeDelivery: 499,
  deliveryCharge: 30,
  adminPin: '@2508',
  telegramBotToken: '9114137658:AAGUWLhcv_ihDIRhZz_F4BrMjI_i3CpdT8M',
  telegramChatId: '-1006032349820',
};

export const CUSTOM_PARCHI_BANNER: PromoBanner = {
  id: 'banner-custom-parchi-request',
  title: 'कोई सामान ऐप में नहीं दिख रहा? चिंता न करें!',
  subtitle:
    "अपनी ज़रूरत का हर सामान 'पर्ची टाइप करें' में लिख दें — हम आपको सबसे बेहतरीन क्वालिटी और किफ़ायती दाम पर घर बैठे पहुँचा देंगे।",
  badge: '✍️ कस्टम राशन पर्ची',
  imageUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=600&q=80',
  linkCategory: 'All',
  gradient: 'from-emerald-700 via-teal-700 to-emerald-900',
  buttonText: '✍️ अभी अपनी पर्ची लिखें →',
  actionType: 'parchi',
  targetType: 'parchi',
  isActive: true,
  order: 0,
};

export const DEFAULT_BANNERS: PromoBanner[] = [
  CUSTOM_PARCHI_BANNER,
  {
    id: 'banner-festive-dhamaka',
    title: 'किरानापे उत्सव धमाका - Get Heavy Discounts & Gift Offers!',
    subtitle: 'Taaza kirana, Fortune oil, Chakki Atta aur Daily Essentials par bhari bachat!',
    badge: '🎉 FESTIVE SPECIAL',
    imageUrl: '/src/assets/images/festive_grocery_collage_1794205029244.jpg',
    linkCategory: 'All',
    gradient: 'from-amber-600 via-orange-600 to-rose-700',
    buttonText: 'ORDER NOW ➔',
    actionType: 'shop_now',
    targetType: 'category',
    isActive: true,
    order: 1,
  },
  {
    id: 'banner-parle-50off',
    title: 'FLAT 50% OFF on Selected Parle Biscuits!',
    subtitle: 'Parle-G, Monaco, Krackjack aur Hide & Seek par aadhe daam ki chhoot.',
    badge: '🍪 CRAZY BISCUIT OFFER',
    imageUrl: 'https://images.openfoodfacts.org/images/products/890/171/910/1018/front_en.10.400.jpg',
    linkCategory: 'Snacks & Biscuits',
    gradient: 'from-amber-500 via-orange-500 to-orange-600',
    buttonText: 'Grab Biscuits ➔',
    actionType: 'parle_deal',
    targetType: 'category',
    isActive: true,
    order: 1,
  },
  {
    id: 'banner-free-delivery',
    title: 'FREE Doorstep Delivery on Orders Above ₹999!',
    subtitle: 'No minimum surge charges. Pure Kirana delivered directly to your home.',
    badge: '⚡ FAST & FREE DELIVERY',
    imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
    linkCategory: 'All',
    gradient: 'from-emerald-600 via-teal-600 to-teal-700',
    buttonText: 'Shop Daily Kirana ➔',
    actionType: 'free_delivery',
    targetType: 'category',
    isActive: true,
    order: 3,
  },
  {
    id: 'banner-parchi-upload',
    title: 'Ghar Baithe Parchi Bhejein ya Type Karein!',
    subtitle: 'Handwritten parchi photo upload karein ya digital list likhein, hum pack karke bhej denge.',
    badge: '📝 QUICKEST ORDERING',
    imageUrl: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=600&q=80',
    linkCategory: 'All',
    gradient: 'from-amber-600 via-amber-700 to-orange-700',
    buttonText: 'Upload / Type Parchi ➔',
    actionType: 'parchi',
    targetType: 'parchi',
    isActive: true,
    order: 4,
  },
  {
    id: 'banner-stationery-whatsapp',
    title: 'School Stationery & WhatsApp Direct Order',
    subtitle: 'Copies, Pens, Registers & WhatsApp order assistance on 9424316081.',
    badge: '🎒 SCHOOL & DIRECT SUPPORT',
    imageUrl: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80',
    linkCategory: 'Copies & Registers',
    gradient: 'from-indigo-600 via-purple-600 to-violet-700',
    buttonText: 'Chat on WhatsApp ➔',
    actionType: 'whatsapp',
    targetType: 'whatsapp',
    isActive: true,
    order: 5,
  },
];

export const GROCERY_CATEGORIES = [
  'All',
  'Snacks & Biscuits',
  'Tea, Coffee & Drinks',
  'Health & Nutrition',
  'Personal Care',
  'Household Essentials',
  'Packaged Foods',
  'Atta & Flours',
  'Rice & Dal',
  'Oil & Ghee',
  'Spices & Salt',
  'Dairy & Bakery',
] as const;

export const STATIONERY_CATEGORIES = [
  'All',
  'Copies & Registers',
  'Pens, Pencils & Geometry',
  'Art, Craft & Fevicol',
  'Office & Daily Stationery',
] as const;

export const CATEGORIES = [
  ...GROCERY_CATEGORIES,
  'Copies & Registers',
  'Pens, Pencils & Geometry',
  'Art, Craft & Fevicol',
  'Office & Daily Stationery',
] as const;
