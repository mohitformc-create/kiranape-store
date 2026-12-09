/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Truck,
  ShieldCheck,
  PhoneCall,
  MapPin,
  Clock,
  Store,
  ChevronRight,
  Search,
  MessageCircle,
  Key,
  PenLine,
  X,
  ShoppingBasket,
  Lock,
} from 'lucide-react';
import { Product, ProductVariant, CartItem, ProductCategory, Order, OrderItemSummary, OrderStatus, AppUser, DeliverySlot, StoreSettings, PromoBanner, CustomCategory } from './types';
import {
  getProducts,
  saveProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  resetProductsToDefault,
  clearAllProducts,
  getOrders,
  createOrder,
  updateOrderStatus,
  deleteOrder,
  getAdminPin,
  setAdminPin,
  getSavedCart,
  saveCart,
  subscribeToSync,
  getSavedStoreSettings,
  saveStoredSettings,
  getSavedBanners,
  saveStoredBanners,
  getCustomCategories,
  getCustomerSelectedLocation,
} from './services/storageService';
import {
  sendOrderToCentralServer,
  fetchCentralOrders,
  fetchCentralInventory,
  updateCentralOrderStatus,
  saveProductToCentralInventory,
  deleteProductFromCentralInventory,
  clearAllProductsFromCentralServer,
} from './services/orderApiService';
import {
  insertProductToSupabase,
  updateProductInSupabase,
  deleteProductFromSupabase,
  wipeAllProductsFromSupabase,
  syncProductsFromSupabase,
} from './services/supabaseClient';
import { dispatchOrderInBackground } from './services/orderQueueService';
import { sendTelegramOrderNotification } from './services/telegramNotificationService';
import {
  isFirebaseConfigured,
  subscribeToAuth,
  getStoredUser,
  logoutUser,
  signInAdminDirectly,
  subscribeToStoreConfig,
  saveStoreSettingsToFirestore,
  saveBannersToFirestore,
  subscribeToFirestoreProducts,
  subscribeToFirestoreCategories,
  addProductToFirestore,
  updateProductInFirestore,
  deleteProductFromFirestore,
  createOrderInFirestore,
  purgeAllFirestoreProducts,
  updateProductDirectlyInFirestore,
} from './services/firebase';
import { STORE_DEFAULTS, DEFAULT_BANNERS, INITIAL_PRODUCTS } from './data/initialProducts';
import {
  STAYFREE_REWARD_PRODUCT_ID,
  STAYFREE_REGULAR_PRICE,
  STAYFREE_REWARD_PRICE,
  STAYFREE_UNLOCK_THRESHOLD,
  SPECIAL_DEAL_PRODUCTS,
} from './data/specialDealsCatalog';
import { HomeBannerCarousel } from './components/HomeBannerCarousel';
import { CustomerHeader } from './components/CustomerHeader';
import { DailyEssentialsTray } from './components/DailyEssentialsTray';
import { ProductCard } from './components/ProductCard';
import { ProductQuickEditModal } from './components/ProductQuickEditModal';
import { CategoryTileGrid } from './components/CategoryTileGrid';
import { CategoriesScreen } from './components/CategoriesScreen';
import { CategoryDetailView } from './components/CategoryDetailView';
import { BottomNavBar } from './components/BottomNavBar';
import { CartDrawer, SavedCartAddress, getSavedCartAddress, saveCartAddress } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { ConfirmedDeliverySlot, DeliveryMode } from './components/DeliverySlotModal';
import { NewArrivalsShelf } from './components/NewArrivalsShelf';
import { BestDealsShelf } from './components/BestDealsShelf';
import { DeliveryAreaSheet } from './components/DeliveryAreaSheet';
import { OffersBottomSheet } from './components/OffersBottomSheet';
import { OrderConfirmationModal } from './components/OrderConfirmationModal';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { SplashScreen } from './components/SplashScreen';
import { ParchiUploadModal } from './components/ParchiUploadModal';
import { DigitalParchiModal } from './components/DigitalParchiModal';
import { VoiceGroceryModal } from './components/VoiceGroceryModal';
import { QuickOrderActionBar } from './components/QuickOrderActionBar';
import { CreatorCredits } from './components/CreatorCredits';
import { AdminPinModal } from './components/AdminPinModal';
import { playOrderChime } from './utils/sound';
import { deleteOrderFromCentralServer } from './services/orderApiService';
import { API_BASE_URL } from './config/api';
import { filterProductsUniversally } from './utils/universalSearch';
import { insertSupabaseOrder } from './services/supabaseOrderService';
import { UPSELL_PRODUCTS } from './data/upsellCatalog';
import { LaunchOfferModal } from './components/LaunchOfferModal';
import { calculateCartFinancials } from './utils/rewardsEngine';
import { ADMIN_SECRET_PIN, isMasterAdminPin } from './config/adminConfig';
import {
  DeliveryZone,
  getDeliveryZones,
  resolveSelectedDeliveryZone,
  syncDeliveryZonesFromSupabase,
  subscribeToDeliveryZones,
} from './services/deliveryZonesService';

export default function App() {
  // Navigation View: 'customer' (default) vs 'admin'
  const [currentView, setCurrentView] = useState<'customer' | 'admin'>('customer');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => getStoredUser());

  // Store Settings & Promotional Banners State
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => getSavedStoreSettings());
  const [banners, setBanners] = useState<PromoBanner[]>(() => getSavedBanners());

  // Custom Categories State (Dynamic Super-Store)
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(() => getCustomCategories());

  // Core Data State - Initial product list defaults to empty array []
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>(() => getOrders());
  const [adminPin, setAdminPinState] = useState<string>(() => getAdminPin());

  // Customer UI State
  const [selectedDepartment, setSelectedDepartment] = useState<'grocery' | 'stationery'>('grocery');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [isCategoriesScreenOpen, setIsCategoriesScreenOpen] = useState(false);
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(() => getSavedCart());

  // Auto-sync products state safely to permanent storage on state changes
  useEffect(() => {
    if (typeof window !== 'undefined' && products) {
      saveProducts(products);
    }
  }, [products]);

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isParchiModalOpen, setIsParchiModalOpen] = useState(false);
  const [isDigitalParchiOpen, setIsDigitalParchiOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isLaunchModalOpen, setIsLaunchModalOpen] = useState(false);
  const [isAreaSelectorOpen, setIsAreaSelectorOpen] = useState(false);
  const [isOffersSheetOpen, setIsOffersSheetOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Cart & Checkout Slot / Coupon / Delivery Zones State
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('delivery');
  const [confirmedDeliverySlot, setConfirmedDeliverySlot] = useState<ConfirmedDeliverySlot | null>(null);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(() => getDeliveryZones());
  const [cartSavedAddress, setCartSavedAddress] = useState<SavedCartAddress>(() => getSavedCartAddress());
  const supabaseProductsRef = useRef<Product[]>([]);

  const selectedDeliveryZone = useMemo(
    () => resolveSelectedDeliveryZone(deliveryZones, cartSavedAddress.locality),
    [deliveryZones, cartSavedAddress.locality]
  );

  const handleSelectDeliveryZone = useCallback((zone: DeliveryZone) => {
    setCartSavedAddress((prev) => {
      const updated: SavedCartAddress = { ...prev, locality: zone.name };
      saveCartAddress(updated);
      return updated;
    });
  }, []);

  // Admin PIN verification and Direct Link (#admin) state
  const [isAdminPinModalOpen, setIsAdminPinModalOpen] = useState(false);
  // Strict Admin Authentication State: defaults strictly to false (locks automatically on page refresh)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminAuthSource, setAdminAuthSource] = useState<'search' | 'footer' | 'hash'>('search');

  // Dedicated lightweight toast for Stayfree & Admin notifications (auto-clears in 2.8s)
  const [rewardToast, setRewardToast] = useState<string | null>(null);
  const showRewardToast = useCallback((msg: string) => {
    setRewardToast(msg);
    setTimeout(() => {
      setRewardToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Direct In-App Inline Quick-Edit State
  const [quickEditProduct, setQuickEditProduct] = useState<Product | null>(null);
  const [isQuickEditOpen, setIsQuickEditOpen] = useState(false);

  const handleOpenQuickEdit = useCallback((p: Product) => {
    if (!isAdminAuthenticated) return;
    setQuickEditProduct(p);
    setIsQuickEditOpen(true);
  }, [isAdminAuthenticated]);

  const handleOpenPrivacy = useCallback(() => {
    setIsPrivacyOpen(true);
    window.location.hash = '#privacy';
  }, []);

  const handleClosePrivacy = useCallback(() => {
    setIsPrivacyOpen(false);
    if (window.location.hash === '#privacy' || window.location.hash === '#/privacy') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const handleAdminPinSuccess = useCallback(async () => {
    setIsAdminAuthenticated(true);
    setIsAdminPinModalOpen(false);
    showRewardToast('एडमिन पोर्टल अनलॉक हो गया!');
    setCurrentView('admin');
    window.location.hash = '#admin';
    try {
      const adminUser = await signInAdminDirectly();
      setCurrentUser(adminUser);
    } catch {
      const fallbackAdmin: AppUser = {
        uid: 'admin-store-owner',
        displayName: 'Store Owner (Admin)',
        email: 'admin@chaurasiakirana.local',
        phone: '+91 98765 43210',
        role: 'admin',
      };
      setCurrentUser(fallbackAdmin);
    }
  }, [showRewardToast]);

  const handleExitAdminMode = useCallback(() => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem('kiranape_admin_auth');
      sessionStorage.removeItem('kiranape_admin_authenticated');
      localStorage.removeItem('kiranape_admin_authenticated');
    } catch {
      // ignore
    }
    showRewardToast('एडमिन मोड बंद हो गया');
    setCurrentView('customer');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [showRewardToast]);

  const handleCloseAdminPin = useCallback(() => {
    setIsAdminPinModalOpen(false);
    if (!isAdminAuthenticated && currentView === 'admin') {
      setCurrentView('customer');
      if (window.location.hash === '#admin') {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, [isAdminAuthenticated, currentView]);

  // Secret direct access exclusively via search bar keyword "2508"
  const handleSecretAdminAccess = useCallback(async () => {
    setSearchQuery('');
    setIsAdminAuthenticated(true);
    setCurrentView('admin');
    window.location.hash = '#admin';
    showRewardToast('एडमिन पोर्टल अनलॉक हो गया!');
    try {
      const adminUser = await signInAdminDirectly();
      setCurrentUser(adminUser);
    } catch {
      const fallbackAdmin: AppUser = {
        uid: 'admin-store-owner',
        displayName: 'Store Owner (Admin)',
        email: 'admin@chaurasiakirana.local',
        phone: '+91 98765 43210',
        role: 'admin',
      };
      setCurrentUser(fallbackAdmin);
    }
  }, [showRewardToast]);

  // Handle customer search input with instant intercept for master PIN "2508"
  const handleSearchChange = useCallback((query: string) => {
    if (isMasterAdminPin(query)) {
      handleSecretAdminAccess();
      return;
    }
    setSearchQuery(query);
  }, [handleSecretAdminAccess]);

  // URL route listener for #admin or ?view=admin, #tracker, #privacy
  useEffect(() => {
    const handleRoute = async () => {
      const hash = window.location.hash;
      const search = window.location.search;

      if (hash === '#admin' || search.includes('view=admin')) {
        if (isAdminAuthenticated) {
          setCurrentView('admin');
        } else {
          // Completely conceal admin access from unauthorized URL visits
          setCurrentView('customer');
          if (hash === '#admin') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }
      } else if (hash === '#tracker') {
        setIsTrackerOpen(true);
      } else if (hash === '#privacy' || hash === '#/privacy' || search.includes('view=privacy')) {
        setIsPrivacyOpen(true);
      } else {
        // For regular customer visits (without the #admin hash), always show normal customer storefront
        setCurrentView('customer');
      }
    };

    handleRoute();
    window.addEventListener('hashchange', handleRoute);
    return () => window.removeEventListener('hashchange', handleRoute);
  }, [isAdminAuthenticated]);

  // Android Back Button Interceptor (Prevents WebIntoApp Exit Interstitial Ad)
  useEffect(() => {
    // Keep an internal history state active so WebIntoApp webview has history to go back to
    window.history.pushState({ app: 'kiranape', page: 'home' }, '');

    const handlePopState = () => {
      // 1. If any drawer/modal is open, close it cleanly and prevent exiting
      if (isCartOpen) {
        setIsCartOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isCheckoutOpen) {
        setIsCheckoutOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isTrackerOpen) {
        setIsTrackerOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isPrivacyOpen) {
        handleClosePrivacy();
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isAuthModalOpen) {
        setIsAuthModalOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isParchiModalOpen) {
        setIsParchiModalOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isDigitalParchiOpen) {
        setIsDigitalParchiOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (isLaunchModalOpen) {
        setIsLaunchModalOpen(false);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (placedOrder) {
        setPlacedOrder(null);
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
      if (currentView === 'admin') {
        setCurrentView('customer');
        window.history.pushState({ app: 'kiranape', page: 'home' }, '');
        return;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [
    isCartOpen,
    isCheckoutOpen,
    isTrackerOpen,
    isPrivacyOpen,
    isAuthModalOpen,
    isParchiModalOpen,
    isDigitalParchiOpen,
    isLaunchModalOpen,
    placedOrder,
    currentView,
    handleClosePrivacy,
  ]);

  // Listen to Auth State
  useEffect(() => {
    const unsubAuth = subscribeToAuth((user) => {
      setCurrentUser(user);
    });
    return () => unsubAuth();
  }, []);

  // Sync state reactively across any admin changes, storage events, and Firestore
  useEffect(() => {
    // 1. Local storage sync listener (always active as fallback)
    const unsubscribeLocal = subscribeToSync(() => {
      const currentStored = getProducts();
      setProducts(currentStored || []);
      setOrders(getOrders());
      setAdminPinState(getAdminPin());
      setStoreSettings(getSavedStoreSettings());
      setBanners(getSavedBanners());
      setCustomCategories(getCustomCategories());
    });

    // 2. Real-time store settings & promo banners listener (local store settings)
    const unsubscribeStoreConfig = subscribeToStoreConfig(({ settings, banners: newBanners }) => {
      setStoreSettings(settings);
      setBanners(newBanners);
    });

    // Helper to merge live Supabase products & Firestore products without losing categories or timestamps
    const mergeCatalogSources = (firestoreList: Product[], supabaseList: Product[]): Product[] => {
      if (!supabaseList || supabaseList.length === 0) return firestoreList;
      if (!firestoreList || firestoreList.length === 0) return supabaseList;

      const byKey = new Map<string, Product>();
      const makeKey = (p: Product) =>
        `${(p.name || '').trim().toLowerCase()}::${(p.unit || '').trim().toLowerCase()}`;

      // Seed with Supabase live rows first (authoritative for Excel uploads, categories & createdAt)
      for (const sp of supabaseList) {
        byKey.set(makeKey(sp), sp);
      }

      // Overlay Firestore items only if missing in Supabase (or to carry richer fields like variants)
      for (const fp of firestoreList) {
        const key = makeKey(fp);
        const existing = byKey.get(key);
        if (!existing) {
          byKey.set(key, fp);
        } else {
          byKey.set(key, {
            ...fp,
            ...existing,
            variants: existing.variants && existing.variants.length > 0 ? existing.variants : fp.variants,
            isCartRecommended: Boolean(existing.isCartRecommended || fp.isCartRecommended),
          });
        }
      }

      return Array.from(byKey.values());
    };

    // 3. Real-Time Cloud Firestore products and categories listeners across all devices
    const unsubscribeFirestoreProducts = subscribeToFirestoreProducts((liveProducts) => {
      if (Array.isArray(liveProducts)) {
        const merged = mergeCatalogSources(liveProducts, supabaseProductsRef.current);
        setProducts(merged);
      }
    });

    // 3.5. Hydrate live Supabase 'products' table so ALL dynamic categories & New Arrivals are always up-to-date
    syncProductsFromSupabase()
      .then((sbProducts) => {
        if (Array.isArray(sbProducts) && sbProducts.length > 0) {
          supabaseProductsRef.current = sbProducts as Product[];
          setProducts((prev) => mergeCatalogSources(prev, sbProducts as Product[]));
        }
      })
      .catch((err) => {
        console.warn('[App] Live Supabase products sync warning:', err);
      });

    const unsubscribeFirestoreCategories = subscribeToFirestoreCategories((liveCategories) => {
      if (Array.isArray(liveCategories) && liveCategories.length > 0) {
        setCustomCategories(liveCategories);
      }
    });

    // 4. Initial load of orders from Central Server Database
    fetchCentralOrders().then((serverOrders) => {
      if (serverOrders && serverOrders.length > 0) {
        setOrders(serverOrders);
      }
    }).catch(console.warn);

    // 4.5. Hydrate & subscribe to live Delivery Zones (Supabase + localStorage)
    syncDeliveryZonesFromSupabase()
      .then((liveZones) => {
        if (Array.isArray(liveZones) && liveZones.length > 0) {
          setDeliveryZones(liveZones);
        }
      })
      .catch(() => {});

    const unsubscribeDeliveryZones = subscribeToDeliveryZones((updatedZones) => {
      setDeliveryZones(updatedZones);
      setCartSavedAddress(getSavedCartAddress());
    });

    const handleOrdersUpdated = () => {
      setOrders(getOrders());
    };
    window.addEventListener('kiranape_orders_updated', handleOrdersUpdated);

    return () => {
      unsubscribeLocal();
      unsubscribeStoreConfig();
      unsubscribeFirestoreProducts();
      unsubscribeFirestoreCategories();
      unsubscribeDeliveryZones();
      window.removeEventListener('kiranape_orders_updated', handleOrdersUpdated);
    };
  }, []);

  // Save cart whenever it changes
  useEffect(() => {
    saveCart(cartQuantities);
  }, [cartQuantities]);

  // Derived Cart Items with current products data & variants + Smart Stayfree Reward Discount
  const cartItems: CartItem[] = useMemo(() => {
    const items: CartItem[] = [];
    const productMap = new Map<string, Product>();
    // Pre-populate with special deal products and upsell catalog to guarantee instant resolution
    SPECIAL_DEAL_PRODUCTS.forEach((dp) => productMap.set(dp.id, dp));
    UPSELL_PRODUCTS.forEach((up) => productMap.set(up.id, up));
    products.forEach((p) => productMap.set(p.id, p));

    for (const [key, qty] of Object.entries(cartQuantities)) {
      const quantity = Number(qty);
      if (quantity > 0) {
        if (key.includes('::')) {
          const [productId, variantId] = key.split('::');
          const product = productMap.get(productId);
          if (product) {
            const variant = product.variants?.find((v) => v.id === variantId);
            items.push({
              product,
              quantity,
              selectedVariant: variant,
              itemKey: key,
            });
          }
        } else {
          let product = productMap.get(key);
          if (!product && key === STAYFREE_REWARD_PRODUCT_ID) {
            product = SPECIAL_DEAL_PRODUCTS.find((p) => p.id === STAYFREE_REWARD_PRODUCT_ID);
          }
          if (product) {
            items.push({
              product,
              quantity,
              itemKey: key,
            });
          }
        }
      }
    }

    // Check if subtotal qualifies for Stayfree reward discount (>= ₹1999) using regular prices
    const regularSubtotal = items.reduce((sum, item) => {
      const regularPrice =
        item.product.id === STAYFREE_REWARD_PRODUCT_ID && !item.selectedVariant
          ? STAYFREE_REGULAR_PRICE
          : item.selectedVariant
          ? item.selectedVariant.price
          : item.product.finalPrice;
      return sum + regularPrice * item.quantity;
    }, 0);

    const isRewardUnlocked = regularSubtotal >= STAYFREE_UNLOCK_THRESHOLD;

    return items.map((item) => {
      if (item.product.id === STAYFREE_REWARD_PRODUCT_ID && !item.selectedVariant) {
        if (isRewardUnlocked) {
          return {
            ...item,
            isRewardItem: true,
            product: {
              ...item.product,
              finalPrice: STAYFREE_REWARD_PRICE,
              originalPrice: STAYFREE_REGULAR_PRICE,
              discountPercent: 10,
              isRewardItem: true,
            },
          };
        } else {
          return {
            ...item,
            isRewardItem: false,
            product: {
              ...item.product,
              finalPrice: STAYFREE_REGULAR_PRICE,
              originalPrice: 270,
              discountPercent: 26,
              isRewardItem: false,
            },
          };
        }
      }
      return item;
    });
  }, [products, cartQuantities]);

  const activeDeliveryZone = useMemo(
    () => resolveSelectedDeliveryZone(deliveryZones, cartSavedAddress.locality),
    [deliveryZones, cartSavedAddress.locality]
  );

  const cartFinancials = useMemo(
    () =>
      calculateCartFinancials(cartItems, {
        deliveryMode,
        couponCode: appliedCouponCode,
        deliveryZone: activeDeliveryZone,
      }),
    [cartItems, deliveryMode, appliedCouponCode, activeDeliveryZone]
  );

  const totalCartCount = useMemo(
    () => cartFinancials.itemsCount,
    [cartFinancials]
  );

  const cartTotalAmount = useMemo(
    () => cartFinancials.totalPayable,
    [cartFinancials]
  );

  // Check whether cart qualifies for Stayfree reward discount
  const isStayfreeRewardUnlocked = useMemo(() => {
    const regularSubtotal = cartItems.reduce((sum, item) => {
      const reg =
        item.product.id === STAYFREE_REWARD_PRODUCT_ID && !item.selectedVariant
          ? STAYFREE_REGULAR_PRICE
          : item.selectedVariant
          ? item.selectedVariant.price
          : item.product.finalPrice;
      return sum + reg * item.quantity;
    }, 0);
    return regularSubtotal >= STAYFREE_UNLOCK_THRESHOLD;
  }, [cartItems]);

  // Reverse Cart Total Protection: Notify when subtotal drops below ₹1999 or unlocks back
  const prevRewardUnlockedRef = useRef<boolean>(false);
  const prevStayfreeInCartRef = useRef<boolean>(false);

  useEffect(() => {
    const isStayfreeInCart = Boolean(
      cartQuantities[STAYFREE_REWARD_PRODUCT_ID] &&
      cartQuantities[STAYFREE_REWARD_PRODUCT_ID] > 0
    );

    if (isStayfreeInCart && prevStayfreeInCartRef.current) {
      if (prevRewardUnlockedRef.current && !isStayfreeRewardUnlocked) {
        showRewardToast(
          `Cart total dropped below ₹${STAYFREE_UNLOCK_THRESHOLD}. Stayfree XL reverted to regular price ₹${STAYFREE_REGULAR_PRICE}.`
        );
      } else if (!prevRewardUnlockedRef.current && isStayfreeRewardUnlocked) {
        showRewardToast(
          `Stayfree XL unlocked at reward price ₹${STAYFREE_REWARD_PRICE}! 🎉`
        );
      }
    }

    prevRewardUnlockedRef.current = isStayfreeRewardUnlocked;
    prevStayfreeInCartRef.current = isStayfreeInCart;
  }, [isStayfreeRewardUnlocked, cartQuantities, showRewardToast]);

  // Cart Handlers
  const handleAddToCart = useCallback((product: Product, variant?: ProductVariant) => {
    const itemKey = variant ? `${product.id}::${variant.id}` : product.id;
    setCartQuantities((prev) => ({
      ...prev,
      [itemKey]: (prev[itemKey] || 0) + 1,
    }));
  }, []);

  // Quick 1-tap add Stayfree deal reward directly to cart with instant feedback
  const handleAddStayfreeReward = useCallback(() => {
    setCartQuantities((prev) => ({
      ...prev,
      [STAYFREE_REWARD_PRODUCT_ID]: (prev[STAYFREE_REWARD_PRODUCT_ID] || 0) + 1,
    }));
    showRewardToast('Stayfree XL added at reward price ₹180! 🎉');
  }, [showRewardToast]);

  // Banner Action: Claim Stayfree Deal
  const handleClaimStayfreeDeal = useCallback(() => {
    const stayfreeProd =
      products.find((p) => p.id === STAYFREE_REWARD_PRODUCT_ID) ||
      SPECIAL_DEAL_PRODUCTS.find((p) => p.id === STAYFREE_REWARD_PRODUCT_ID);
    if (stayfreeProd) {
      handleAddToCart(stayfreeProd);
      showRewardToast(
        isStayfreeRewardUnlocked
          ? 'Stayfree XL added at reward price ₹180! 🎉'
          : 'Stayfree XL added to cart! Add orders above ₹1999 to get it at ₹180.'
      );
      setIsCartOpen(true);
    } else {
      setSelectedCategory('Personal Care');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [products, handleAddToCart, isStayfreeRewardUnlocked, showRewardToast]);

  // Banner Action: Filter Parle 50% Off Biscuits
  const handleFilterParleBiscuits = useCallback(() => {
    setSearchQuery('Parle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateQuantity = useCallback((itemKey: string, newQuantity: number) => {
    setCartQuantities((prev) => {
      const next = { ...prev };
      if (newQuantity <= 0) {
        delete next[itemKey];
      } else {
        next[itemKey] = newQuantity;
      }
      return next;
    });
  }, []);

  const handleClearCart = useCallback(() => {
    setCartQuantities({});
  }, []);

  const handleRepeatOrder = useCallback(
    (orderToRepeat: Order) => {
      const nextQuantities = { ...cartQuantities };
      orderToRepeat.items.forEach((item) => {
        const prod = products.find(
          (p) => p.id === item.productId || p.name.toLowerCase() === item.name.toLowerCase()
        );
        if (prod) {
          const itemKey = prod.id;
          nextQuantities[itemKey] = (nextQuantities[itemKey] || 0) + (item.quantity || 1);
        }
      });
      setCartQuantities(nextQuantities);
      setIsCartOpen(true);
    },
    [products, cartQuantities]
  );

  // Checkout & Order Placement Handler:
  // Pushes customer details, cart items, delivery slot, total amount, and order ID to 'orders' collection in Firestore
  // BEFORE showing the success message
  // Checkout & Order Placement Handler:
  // Pushes customer details, cart items, delivery slot, total amount, and order ID
  // Protected with try-catch-finally and payload sanitization
  const handleCheckoutSubmit = useCallback(
    async (customerDetails: {
      fullName: string;
      phoneNumber: string;
      fullAddress: string;
      deliveryLocation?: string;
      deliverySlot: DeliverySlot;
      deliveryMode?: DeliveryMode;
      couponCode?: string | null;
    }) => {
      try {
        const effectiveMode = customerDetails.deliveryMode || deliveryMode;
        const effectiveCoupon =
          customerDetails.couponCode !== undefined ? customerDetails.couponCode : appliedCouponCode;
        const resolvedZone = resolveSelectedDeliveryZone(
          deliveryZones,
          customerDetails.deliveryLocation || cartSavedAddress.locality || getCustomerSelectedLocation()
        );

        // Strict mathematical calculations via centralized rewardsEngine using selected area zone
        const financials = calculateCartFinancials(cartItems, {
          deliveryMode: effectiveMode,
          couponCode: effectiveCoupon,
          deliveryZone: resolvedZone,
        });
        const subtotal = Number(financials.subtotal) || 0;
        const subtotalOriginal = Number(financials.subtotalOriginalMRP) || subtotal;
        const totalSavings = Number(financials.totalSavings) || 0;
        const deliveryFee = Number(financials.deliveryCharge) || 0;
        const couponDiscount = Number(financials.couponDiscount) || 0;
        const finalPayableAmount =
          Number(financials.totalPayable) >= 0
            ? Number(financials.totalPayable)
            : Math.max(0, subtotal + deliveryFee - couponDiscount);

        // Sanitize customer details with string fallbacks
        const sanitizedName = String(customerDetails?.fullName || '').trim() || 'Valued Customer';
        const sanitizedPhone = String(customerDetails?.phoneNumber || '').trim() || '9424316081';
        const sanitizedAddress = String(customerDetails?.fullAddress || '').trim() || 'Waidhan, Singrauli';
        const sanitizedSlot = String(customerDetails?.deliverySlot || 'Bharosemand Doorstep Delivery');

        const orderItems: OrderItemSummary[] = cartItems.map((item) => {
          const price = Number(item.selectedVariant ? item.selectedVariant.price : item.product.finalPrice) || 0;
          const unit = String(item.selectedVariant ? item.selectedVariant.weight_unit : item.product.unit || '1 Unit');
          const qty = Number(item.quantity) || 1;
          return {
            productId: String(item.product.id),
            variantId: item.selectedVariant ? String(item.selectedVariant.id) : undefined,
            name: String(item.product.name),
            unit,
            price,
            quantity: qty,
            total: price * qty,
            isFreeGift: false,
          };
        });

        // Itemize strictly ONE unlocked free gift at ₹0 if eligible under single-slab rule
        if (financials.activeGift) {
          const gift = financials.activeGift;
          orderItems.push({
            productId: String(gift.id),
            variantId: `gift-${String(gift.id)}`,
            name: `${String(gift.name)} (FREE GIFT)`,
            unit: String(gift.pack || '1 Unit'),
            price: 0,
            quantity: 1,
            total: 0,
            isFreeGift: true,
          });
        }

        // Generate the official unique Order ID
        const orderId = 'CK-' + Math.floor(1000 + Math.random() * 9000);
        const selectedLoc = resolvedZone.name;

        // 1. Instant Haptic Feedback & Audio Chime (0 milliseconds feedback)
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate([50, 50, 50]);
          } catch {
            // ignore if unsupported
          }
        }
        playOrderChime();

        // 2. Register in local storage engine for instant offline fallback
        const localOrder = createOrder({
          id: orderId,
          customerName: sanitizedName,
          phone: sanitizedPhone,
          address: sanitizedAddress,
          deliverySlot: sanitizedSlot,
          deliveryMode: effectiveMode,
          deliveryLocation: selectedLoc,
          couponCode: financials.couponCode || undefined,
          couponDiscount: couponDiscount || undefined,
          items: orderItems,
          itemsCount: orderItems.length,
          subtotal: subtotal,
          subtotalOriginal: subtotalOriginal,
          totalSavings: totalSavings,
          deliveryFee: deliveryFee,
          deliveryCharge: deliveryFee,
          finalPayableAmount: finalPayableAmount,
          totalPayable: finalPayableAmount,
          paymentMethod: 'Cash on Delivery (COD)',
          unlockedRewards: financials.activeGift ? [financials.activeGift.name] : [],
        });

        // 3. OPTIMISTIC CONFIRMATION: Instantly clear Cart, reset coupon/slot, close checkout modal, and show Order Placed screen
        setCartQuantities({});
        setAppliedCouponCode(null);
        setConfirmedDeliverySlot(null);
        setDeliveryMode('delivery');
        setIsCheckoutOpen(false);
        setIsCartOpen(false);
        setPlacedOrder(localOrder);
        setOrders(getOrders());

        // 4. Asynchronous Background Dispatch to Supabase Cloud & Central Server
        insertSupabaseOrder({
          id: orderId,
          customerName: sanitizedName,
          phone: sanitizedPhone,
          address: sanitizedAddress,
          deliveryLocation: selectedLoc,
          deliverySlot: sanitizedSlot,
          deliveryFee,
          deliveryMode: effectiveMode,
          items: orderItems || [],
          total: finalPayableAmount || 0,
          orderType: 'cart',
          voiceData: null,
          parchiData: null,
          status: 'Pending',
        }).catch((err) => {
          console.warn('[Supabase Cart Order Error]:', err);
        });

        dispatchOrderInBackground({
          id: orderId,
          customerName: sanitizedName,
          phone: sanitizedPhone,
          address: sanitizedAddress,
          deliverySlot: sanitizedSlot,
          deliveryLocation: selectedLoc,
          items: orderItems,
          itemsCount: orderItems.length,
          subtotalOriginal,
          totalSavings,
          deliveryFee,
          finalPayableAmount,
          isParchi: false,
        });

        // 5. Silent Cloud Firestore Order Persistence
        createOrderInFirestore({
          orderId,
          fullName: sanitizedName,
          phoneNumber: sanitizedPhone,
          fullAddress: sanitizedAddress,
          deliverySlot: sanitizedSlot,
          deliveryLocation: selectedLoc,
          cartItems: orderItems,
          itemsCount: orderItems.length,
          subtotalOriginal,
          totalSavings,
          deliveryFee,
          finalTotal: finalPayableAmount,
        }).catch((err) => {
          console.warn('[Firestore Order Silent Catch]:', err);
        });

        // 6. Silent Telegram Instant Admin Alert
        sendTelegramOrderNotification(localOrder, storeSettings).catch((err) => {
          console.warn('[Telegram Order Alert Silent Catch]:', err);
        });
      } catch (orderErr) {
        console.error('[Order Placement Critical Error]:', orderErr);
        throw orderErr;
      }
    },
    [cartItems, storeSettings, deliveryMode, appliedCouponCode, deliveryZones, cartSavedAddress.locality]
  );

  // Admin Operations with Cloud Firestore, Central Server, and Supabase synchronization
  const handleAddProduct = useCallback((data: any) => {
    const created = addProduct(data);
    setProducts(getProducts());
    // Sync to Cloud Firestore
    addProductToFirestore(data).catch((err) => {
      console.warn('Could not add product to Firestore:', err);
    });
    // Sync to Central Express Server
    saveProductToCentralInventory(created).catch((err) => {
      console.warn('Could not add product to central inventory:', err);
    });
    // Sync to Supabase Database
    insertProductToSupabase(created).catch((err) => {
      console.warn('Could not add product to Supabase:', err);
    });
  }, []);

  const handleUpdateProduct = useCallback((id: string, updates: Partial<Product>) => {
    updateProduct(id, updates);
    const updatedList = getProducts();
    setProducts(updatedList);
    const updatedItem = updatedList.find((p) => p.id === id);

    // Sync to Cloud Firestore
    updateProductInFirestore(id, updates).catch((err) => {
      console.warn('Could not update product in Firestore:', err);
    });

    // Save persistent backup to localStorage.chaurasia_custom_products
    try {
      const stored = localStorage.getItem('chaurasia_custom_products');
      const customMap = stored ? JSON.parse(stored) : {};
      customMap[id] = {
        ...(customMap[id] || {}),
        ...updates,
      };
      localStorage.setItem('chaurasia_custom_products', JSON.stringify(customMap));
    } catch (e) {
      console.warn('Notice saving custom products backup:', e);
    }

    if (updatedItem) {
      saveProductToCentralInventory(updatedItem).catch((err) => {
        console.warn('Could not update product in central inventory:', err);
      });
      updateProductInSupabase(id, updates).catch((err) => {
        console.warn('Could not update product in Supabase:', err);
      });
    }
  }, []);

  const handleDeleteProduct = useCallback((id: string) => {
    deleteProduct(id);
    setProducts(getProducts());
    // Delete from Cloud Firestore
    deleteProductFromFirestore(id).catch((err) => {
      console.warn('Could not delete product from Firestore:', err);
    });
    // Delete from Central Server
    deleteProductFromCentralInventory(id).catch((err) => {
      console.warn('Could not delete product from central inventory:', err);
    });
    // Delete from Supabase Database
    deleteProductFromSupabase(id).catch((err) => {
      console.warn('Could not delete product from Supabase:', err);
    });

    // Also remove from cart if present
    setCartQuantities((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return prev;
    });
  }, []);

  const handleResetDefaults = useCallback(async () => {
    try {
      localStorage.removeItem('kirana_products');
      localStorage.removeItem('chaurasia_kirana_products_v1');
      localStorage.removeItem('chaurasia_custom_products');
      clearAllProducts();
      setProducts([]);
      setCartQuantities({});
      // Wipe all products from Firebase Firestore
      await purgeAllFirestoreProducts();
      // Wipe all products from Supabase and Central Server
      await wipeAllProductsFromSupabase().catch(() => {});
      await clearAllProductsFromCentralServer().catch(() => {});
    } catch (err) {
      console.warn('Error wiping catalog:', err);
    }
  }, []);

  const handleSyncToFirestore = useCallback(async () => {
    try {
      for (const p of products) {
        await saveProductToCentralInventory(p);
      }
      alert(`Success! ${products.length} grocery items have been synchronized to your Central Server database.`);
    } catch (err: any) {
      alert(`Error syncing to central inventory: ${err?.message || 'Unknown error'}`);
    }
  }, [products]);

  const handleUpdateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    updateOrderStatus(orderId, status);
    setOrders(getOrders());
    updateCentralOrderStatus(orderId, status).catch(console.warn);
  }, []);

  const handleDeleteOrder = useCallback(async (orderId: string) => {
    deleteOrder(orderId);
    setOrders(getOrders());
    try {
      await deleteOrderFromCentralServer(orderId);
    } catch (e) {
      console.warn('Central server delete order error:', e);
    }
  }, []);

  const handleChangePin = useCallback((newPin: string) => {
    setAdminPin(newPin);
    setAdminPinState(newPin);
  }, []);

  const handleSaveStoreSettings = useCallback(async (updates: Partial<StoreSettings>) => {
    const updated = await saveStoreSettingsToFirestore(updates);
    setStoreSettings(updated);
  }, []);

  const handleSaveBanners = useCallback(async (newBanners: PromoBanner[]) => {
    setBanners(newBanners);
    await saveBannersToFirestore(newBanners);
  }, []);

  // Filter products for customer catalog using Universal Bilingual Search Engine
  const filteredProducts = useMemo(() => {
    return filterProductsUniversally(products, searchQuery, selectedCategory);
  }, [products, searchQuery, selectedCategory]);

  // If currently in Admin View, render Store Owner Panel ONLY if authenticated
  if (currentView === 'admin' && isAdminAuthenticated) {
    return (
      <AdminPanel
        products={products}
        orders={orders}
        onAddProduct={handleAddProduct}
        onUpdateProduct={handleUpdateProduct}
        onDeleteProduct={handleDeleteProduct}
        onResetDefaultProducts={handleResetDefaults}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onDeleteOrder={handleDeleteOrder}
        adminPin={adminPin}
        onChangePin={handleChangePin}
        onExitAdmin={() => {
          setCurrentView('customer');
          if (window.location.hash === '#admin') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
        onLogoutAdmin={handleExitAdminMode}
        isFirebaseConnected={isFirebaseConfigured()}
        onSyncToFirestore={handleSyncToFirestore}
        storeSettings={storeSettings}
        banners={banners}
        onSaveSettings={handleSaveStoreSettings}
        onSaveBanners={handleSaveBanners}
        onRefreshProducts={(newProds) => {
          setProducts(newProds);
          saveProducts(newProds);
        }}
      />
    );
  }

  // Otherwise, render Customer View (Default App)
  return (
    <div className="min-h-screen bg-white flex flex-col selection:bg-[#0E7A35] selection:text-white pb-32 sm:pb-36 w-full max-w-full overflow-x-hidden">
      {/* Lightweight Stayfree Reward Notification (Auto-clears in 2.8s) */}
      {rewardToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] max-w-md w-[92%] sm:w-auto px-4 py-2.5 rounded-2xl bg-pink-700/95 text-white backdrop-blur-md shadow-2xl border border-pink-500/60 flex items-center justify-between gap-3 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
            <span>{rewardToast}</span>
          </div>
          <button
            onClick={() => setRewardToast(null)}
            className="p-1 rounded-full hover:bg-white/20 text-pink-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* CONDITIONAL RENDERING: 3D BLINKIT/ZEPTO CATEGORIES SCREEN OR HOME EXPERIENCE */}
      {isCategoriesScreenOpen && selectedCategory === 'All' && !searchQuery ? (
        <CategoriesScreen
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setIsCategoriesScreenOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
          onGlobalSearch={(q) => {
            if (isMasterAdminPin(q)) {
              handleSecretAdminAccess();
              return;
            }
            setSearchQuery(q);
            setIsCategoriesScreenOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSecretAdminTrigger={handleSecretAdminAccess}
          products={products}
        />
      ) : (
        <>
          {/* Customer Header with brand, search, category pills */}
          <CustomerHeader
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            selectedCategory={selectedCategory}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              setIsCategoriesScreenOpen(false);
            }}
            selectedDepartment={selectedDepartment}
            onSelectDepartment={(dept) => {
              setSelectedDepartment(dept);
              setSelectedCategory('All');
              setIsCategoriesScreenOpen(false);
            }}
            totalCartItems={totalCartCount}
            cartTotalAmount={cartTotalAmount}
            onOpenCart={() => setIsCartOpen(true)}
            onSecretAdminTrigger={handleSecretAdminAccess}
            currentUser={currentUser}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onLogout={async () => {
              await logoutUser();
              setCurrentUser(null);
            }}
            onOpenTracker={() => setIsTrackerOpen(true)}
            hasActiveOrders={orders.some(
              (o) => o.status !== 'delivered' && o.status !== 'Delivered' && o.status !== 'cancelled' && o.status !== 'Cancelled'
            )}
            storeSettings={storeSettings}
            categories={customCategories}
            products={products}
            onOpenParchiModal={() => setIsParchiModalOpen(true)}
            onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            onOpenDigitalParchiModal={() => setIsDigitalParchiOpen(true)}
            onOpenLaunchPoster={() => setIsLaunchModalOpen(true)}
            selectedAreaName={selectedDeliveryZone.name}
            onOpenAreaSelector={() => setIsAreaSelectorOpen(true)}
            isAdminAuthenticated={isAdminAuthenticated}
            onOpenAdminPortal={() => {
              setCurrentView('admin');
              window.location.hash = '#admin';
            }}
          />

          {/* Main Content Area */}
          <main className="max-w-5xl mx-auto w-full px-3.5 sm:px-5 pt-2 sm:pt-3 flex-1">

        {/* CONDITIONAL RENDERING: 
            1. Search Results (if user entered search text)
            2. Dedicated Category View (if customer tapped a category tile)
            3. Strict Category-First Home Experience (if selectedCategory === 'All')
        */}

        {/* 1. SEARCH RESULTS VIEW */}
        {searchQuery ? (
          <div className="pb-8">
            <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-heading font-extrabold text-base sm:text-lg text-stone-900 flex items-center gap-2">
                  <span>Search Results</span>
                  <span className="text-xs font-bold text-stone-500 bg-stone-100 px-2.5 py-0.5 rounded-full border border-stone-200">
                    {filteredProducts.length} items
                  </span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Showing matches for: <span className="font-semibold text-stone-800">"{searchQuery}"</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-all cursor-pointer"
              >
                <span>✕ Clear Search & Back to Home</span>
              </button>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-stone-200 shadow-xs my-4">
                <div className="w-14 h-14 rounded-2xl bg-stone-100 flex items-center justify-center mx-auto mb-3 text-stone-400">
                  <Search className="w-7 h-7" />
                </div>
                <h4 className="font-heading font-bold text-stone-800 text-base sm:text-lg">No items match "{searchQuery}"</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1">
                  Try searching for biscuits, tea, atta, oil, soap, shampoo, or browse through categories below.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {['Snacks & Biscuits', 'Tea, Coffee & Drinks', 'Household Essentials', 'Personal Care'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory(cat as ProductCategory);
                      }}
                      className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-5 px-5 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  Return to Home
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    quantityInCart={cartQuantities[product.id] || 0}
                    cartQuantities={cartQuantities}
                    onAddToCart={handleAddToCart}
                    onUpdateQuantity={handleUpdateQuantity}
                    isAdmin={isAdminAuthenticated}
                    isAdminAuthenticated={isAdminAuthenticated}
                    onQuickEdit={handleOpenQuickEdit}
                  />
                ))}
              </div>
            )}
          </div>
        ) : selectedCategory !== 'All' ? (
          /* 2. DEDICATED CATEGORY PRODUCT VIEW (DRILL-DOWN) */
          <CategoryDetailView
            categoryName={selectedCategory}
            categories={customCategories}
            products={products}
            cartQuantities={cartQuantities}
            onBackToCategories={() => {
              setSelectedCategory('All');
              setIsCategoriesScreenOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onSelectCategory={(cat) => setSelectedCategory(cat as ProductCategory)}
            isAdmin={isAdminAuthenticated}
            onQuickEdit={handleOpenQuickEdit}
            onSecretAdminTrigger={handleSecretAdminAccess}
          />
        ) : (
          /* 3. CLEAN AMAZON FRESH STYLE HOME EXPERIENCE */
          <div className="pb-8 space-y-6 sm:space-y-8">
            {/* Rounded-Square Auto-Sliding Hero Banner Carousel (full-bleed peek on mobile) */}
            <div className="-mx-3.5 sm:-mx-5">
              <HomeBannerCarousel
                banners={banners}
                products={products}
                cartQuantities={cartQuantities}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={handleUpdateQuantity}
                onOpenDigitalParchi={() => setIsDigitalParchiOpen(true)}
                onOpenParchiUpload={() => setIsParchiModalOpen(true)}
                onSelectCategory={(catName) => {
                  setSelectedCategory(catName as ProductCategory);
                  setIsCategoriesScreenOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSelectProduct={(prod) => {
                  if (prod.category) {
                    setSelectedCategory(prod.category as ProductCategory);
                    setIsCategoriesScreenOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                onClaimStayfreeDeal={handleClaimStayfreeDeal}
                onFilterParleBiscuits={handleFilterParleBiscuits}
                onQuickSearch={(q) => {
                  setSearchQuery(q);
                  setSelectedCategory('All');
                  setIsCategoriesScreenOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                whatsappNumber={storeSettings.phone || '9424316081'}
              />
            </div>

            {/* Easy Parchi Order Action Cards (Side-by-Side) */}
            <section aria-label="Quick Parchi Ordering" className="grid grid-cols-2 gap-3">
              <button
                type="button"
                id="home-digital-parchi-pill"
                onClick={() => setIsDigitalParchiOpen(true)}
                className="group text-left p-3.5 sm:p-4 rounded-[18px] bg-[#FFF9E6] hover:bg-[#FFF3CC] border border-[#F3E2AC] transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3 min-h-[76px]"
              >
                <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] bg-white text-lg sm:text-xl flex items-center justify-center shadow-2xs shrink-0">
                  📝
                </span>
                <div className="min-w-0 flex-1">
                  <span className="font-heading font-bold text-[13px] sm:text-sm text-[#1F2937] leading-snug block">
                    पर्ची टाइप करें
                  </span>
                  <span className="text-[11px] font-medium text-[#7A5600] block mt-0.5 truncate">
                    Type List
                  </span>
                </div>
              </button>

              <button
                type="button"
                id="home-parchi-photo-pill"
                onClick={() => setIsParchiModalOpen(true)}
                className="group text-left p-3.5 sm:p-4 rounded-[18px] bg-[#ECF9F1] hover:bg-[#DFF4E7] border border-[#CBEAD7] transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3 min-h-[76px]"
              >
                <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] bg-white text-lg sm:text-xl flex items-center justify-center shadow-2xs shrink-0">
                  📸
                </span>
                <div className="min-w-0 flex-1">
                  <span className="font-heading font-bold text-[13px] sm:text-sm text-[#1F2937] leading-snug block">
                    पर्ची फोटो भेजें
                  </span>
                  <span className="text-[11px] font-medium text-[#0E7A35] block mt-0.5 truncate">
                    Upload Parchi
                  </span>
                </div>
              </button>
            </section>

            {/* Horizontal Shelf 1: Best Deals */}
            <BestDealsShelf
              products={products}
              cartQuantities={cartQuantities}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              isAdmin={isAdminAuthenticated}
              onQuickEdit={handleOpenQuickEdit}
            />

            {/* 4-Column Minimal Category Grid (Grouped by Section) */}
            <div id="category-grid-section">
              <CategoryTileGrid
                department={selectedDepartment}
                categories={customCategories}
                products={products}
                onSelectCategory={(catName) => {
                  setSelectedCategory(catName as ProductCategory);
                  setIsCategoriesScreenOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onViewAllClick={() => {
                  setIsCategoriesScreenOpen(true);
                  setSelectedCategory('All');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>

            {/* Horizontal Shelf 2: New Arrivals */}
            <NewArrivalsShelf
              products={products}
              cartQuantities={cartQuantities}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              isAdmin={isAdminAuthenticated}
              onQuickEdit={handleOpenQuickEdit}
            />

            {/* Horizontal Shelf 3: Popular Items */}
            <div id="daily-essentials-section">
              <DailyEssentialsTray
                products={products}
                cartQuantities={cartQuantities}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={handleUpdateQuantity}
                isAdmin={isAdminAuthenticated}
                onQuickEdit={handleOpenQuickEdit}
              />
            </div>

            {/* Explore All Kirana Products Grid */}
            <div id="all-products-section" className="pt-2">
              <div className="flex items-end justify-between mb-3.5 px-0.5 gap-2">
                <div>
                  <h3 className="font-heading font-bold text-[17px] sm:text-lg text-[#111827] tracking-tight">
                    Explore All Groceries
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Fresh kirana &amp; daily essentials delivered to your doorstep
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6B7280] tabular-nums whitespace-nowrap">
                  {products.length} items
                </span>
              </div>

              {products.length === 0 ? (
                <div className="bg-[#FAFBF9] rounded-[20px] p-8 sm:p-12 text-center border border-[#E6EFE9] my-4 max-w-md mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-[#E8F8EE] text-[#0E7A35] flex items-center justify-center mx-auto mb-3.5">
                    <ShoppingBasket className="w-7 h-7 stroke-[1.8]" />
                  </div>
                  <h4 className="font-heading font-bold text-[#111827] text-base sm:text-lg">
                    इस कैटेगरी में नए प्रोडक्ट्स जल्द जोड़े जा रहे हैं!
                  </h4>
                  <p className="text-xs text-[#6B7280] max-w-sm mx-auto mt-1 leading-relaxed">
                    Fresh stocks arriving soon at Waidhan store.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-4">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantityInCart={cartQuantities[product.id] || 0}
                      cartQuantities={cartQuantities}
                      onAddToCart={handleAddToCart}
                      onUpdateQuantity={handleUpdateQuantity}
                      isAdmin={isAdminAuthenticated}
                      isAdminAuthenticated={isAdminAuthenticated}
                      onQuickEdit={handleOpenQuickEdit}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      </>
      )}

      {/* Fixed Bottom Free-Delivery Progress, Offers & Navigation Bar */}
      <BottomNavBar
        currentCategory={selectedCategory}
        isSearching={Boolean(searchQuery.trim())}
        cartItemCount={totalCartCount}
        cartTotalAmount={cartTotalAmount}
        cartItems={cartItems}
        selectedDeliveryZone={selectedDeliveryZone}
        deliveryMode={deliveryMode}
        appliedCouponCode={appliedCouponCode}
        isOrderAgainActive={isTrackerOpen}
        isCategoriesActive={isCategoriesScreenOpen || (selectedCategory !== 'All' && !searchQuery.trim() && !isTrackerOpen)}
        onGoHome={() => {
          setIsCategoriesScreenOpen(false);
          setSelectedCategory('All');
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOrderAgain={() => {
          setIsTrackerOpen(true);
        }}
        onOpenCategories={() => {
          setIsCategoriesScreenOpen(true);
          setSelectedCategory('All');
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenParchi={() => setIsParchiModalOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOffers={() => setIsOffersSheetOpen(true)}
      />

      {/* Customer Footer with dynamic store settings */}
      {!isCategoriesScreenOpen && (
      <footer className="mt-14 bg-[#F9FBF9] border-t border-[#E6EFE9] pt-8 pb-28 sm:pb-24 px-4 text-xs text-stone-500">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <div className="flex items-center justify-center md:justify-start gap-2 text-stone-900 font-heading font-extrabold text-base">
              <Store className="w-5 h-5 text-emerald-700" />
              <span>{storeSettings.name || 'Chaurasia Kirana Store'}</span>
            </div>
            <p className="mt-1 text-stone-500 text-xs max-w-lg">
              थाना रोड, बैढ़न • Daily Timings: 10:00 AM - 9:00 PM
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-stone-600 text-xs">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Cash on Delivery ONLY
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> {storeSettings.deliveryTime || 'Bharosemand Delivery'}
            </span>
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-[#c62828]" /> Free delivery above ₹{storeSettings.minOrderForFreeDelivery}
            </span>
            <a
              href={`tel:${storeSettings.phone || STORE_DEFAULTS.phone}`}
              className="flex items-center gap-1 text-[#c62828] hover:text-[#b71c1c] font-semibold"
            >
              <PhoneCall className="w-3.5 h-3.5" /> Call Store: {storeSettings.phone || STORE_DEFAULTS.phone}
            </a>
          </div>
        </div>

        {/* Play Store Compliance / Legal Links & Copyright */}
        <div className="max-w-6xl mx-auto mt-6 pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-stone-400 text-center sm:text-left">
          <p>© {new Date().getFullYear()} Chaurasia Kirana (Kiranape) • Fresh Groceries Delivered in Waidhan & Singrauli</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              id="footer-launch-offers-btn"
              onClick={() => setIsLaunchModalOpen(true)}
              className="text-amber-700 hover:text-amber-800 font-bold transition-colors cursor-pointer"
            >
              🔥 Launch Offers
            </button>
            <span>•</span>

            <button
              id="footer-privacy-policy-btn"
              onClick={handleOpenPrivacy}
              className="text-stone-600 hover:text-[#c62828] font-semibold underline underline-offset-2 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <a
              href={`tel:${storeSettings.phone || '9424316081'}`}
              className="text-stone-500 hover:text-stone-800 transition-colors"
            >
              Support: {storeSettings.phone || '9424316081'}
            </a>
          </div>
        </div>

        {/* Official Creator & Branding Credits */}
        <div className="max-w-6xl mx-auto mt-6 pt-5 border-t border-stone-100">
          <CreatorCredits />
        </div>
      </footer>
      )}

      {/* Floating Exit Admin Mode Controller (Strictly Visible Only When isAdminAuthenticated === true) */}
      {isAdminAuthenticated && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[95] flex items-center gap-2 max-w-sm w-auto px-2 pointer-events-auto animate-in fade-in slide-in-from-bottom-3 duration-200">
          <button
            type="button"
            id="floating-exit-admin-btn"
            onClick={handleExitAdminMode}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-900/95 hover:bg-stone-950 text-amber-300 font-heading font-extrabold text-xs shadow-2xl border-2 border-amber-400/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer ring-4 ring-black/10"
            title="Lock and hide product quick-edit pencil icons"
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Exit Admin Mode (एडमिन मोड बंद करें)</span>
          </button>
          <button
            type="button"
            id="floating-open-portal-btn"
            onClick={() => {
              setCurrentView('admin');
              window.location.hash = '#admin';
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-emerald-700/95 hover:bg-emerald-800 text-white font-heading font-extrabold text-xs shadow-2xl border border-emerald-500/80 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
            title="Open full store dashboard"
          >
            <span>एडमिन डैशबोर्ड ➔</span>
          </button>
        </div>
      )}

      {/* MODALS & SHEETS */}

      {/* 0. Delivery Area Selector Sheet */}
      <DeliveryAreaSheet
        isOpen={isAreaSelectorOpen}
        onClose={() => setIsAreaSelectorOpen(false)}
        deliveryZones={deliveryZones}
        selectedAreaName={selectedDeliveryZone.name}
        onSelectArea={handleSelectDeliveryZone}
      />

      {/* 0.5. Slide-Up Offers & Area Delivery Rules Sheet */}
      <OffersBottomSheet
        isOpen={isOffersSheetOpen}
        onClose={() => setIsOffersSheetOpen(false)}
        cartItems={cartItems}
        appliedCouponCode={appliedCouponCode}
        onApplyCoupon={setAppliedCouponCode}
        deliveryZones={deliveryZones}
        selectedAreaName={selectedDeliveryZone.name}
        onSelectArea={handleSelectDeliveryZone}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* 1. Customer Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
        }}
        onSuccess={(user) => {
          setCurrentUser(user);
        }}
      />

      {/* 3. Live Order Tracker Modal */}
      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
        recentOrders={orders}
        initialOrderId={placedOrder?.id}
        storeSettings={storeSettings}
      />

      {/* 4. Cart Drawer / Page */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={handleClearCart}
        onProceedToCheckout={(ctx) => {
          if (ctx) {
            setConfirmedDeliverySlot(ctx.deliverySlot);
            setDeliveryMode(ctx.deliverySlot.mode);
            setAppliedCouponCode(ctx.couponCode);
            setCartSavedAddress(ctx.savedAddress);
          }
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        storeSettings={storeSettings}
        orders={orders}
        onRepeatOrder={handleRepeatOrder}
        onAddStayfreeReward={handleAddStayfreeReward}
        onAddToCart={handleAddToCart}
        catalogProducts={products}
        appliedCouponCode={appliedCouponCode}
        onCouponChange={setAppliedCouponCode}
        deliveryMode={deliveryMode}
        onDeliveryModeChange={setDeliveryMode}
        deliveryZones={deliveryZones}
        onSelectedAreaChange={(areaName) => {
          setCartSavedAddress((prev) => ({ ...prev, locality: areaName }));
        }}
      />

      {/* 4.5. Handwritten Grocery List / Parchi Photo Upload Modal */}
      <ParchiUploadModal
        isOpen={isParchiModalOpen}
        onClose={() => setIsParchiModalOpen(false)}
        storeSettings={storeSettings}
        catalogProducts={products}
        onAddToCart={handleAddToCart}
        deliveryZones={deliveryZones}
      />

      {/* 4.55. Interactive Digital Parchi (Type Grocery List) Notepad Modal */}
      <DigitalParchiModal
        isOpen={isDigitalParchiOpen}
        onClose={() => setIsDigitalParchiOpen(false)}
        storeSettings={storeSettings}
        deliveryZones={deliveryZones}
      />

      {/* 4.6. Smart Voice-to-Note Grocery Ordering Modal */}
      <VoiceGroceryModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        storeSettings={storeSettings}
      />

      {/* 5. Checkout Modal with confirmed slot, coupon, and saved customer details */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        onSubmitOrder={handleCheckoutSubmit}
        storeSettings={storeSettings}
        onAddStayfreeReward={handleAddStayfreeReward}
        onAddToCart={handleAddToCart}
        onUpdateQuantity={handleUpdateQuantity}
        catalogProducts={products}
        selectedDeliverySlot={confirmedDeliverySlot}
        deliveryMode={deliveryMode}
        appliedCouponCode={appliedCouponCode}
        deliveryZones={deliveryZones}
        onSelectedAreaChange={(areaName) => {
          setCartSavedAddress((prev) => ({ ...prev, locality: areaName }));
        }}
        onUpdateDeliverySlot={(slot) => {
          setConfirmedDeliverySlot(slot);
          setDeliveryMode(slot.mode);
        }}
        initialCustomer={{
          fullName: cartSavedAddress.fullName || currentUser?.displayName || '',
          phoneNumber: cartSavedAddress.phoneNumber || currentUser?.phone || '',
          fullAddress: cartSavedAddress.fullAddress || currentUser?.address || '',
          locality: cartSavedAddress.locality || activeDeliveryZone.name,
        }}
      />

      {/* 6. Order Confirmation Modal with Live Firestore Status Tracking */}
      <OrderConfirmationModal
        order={placedOrder}
        onClose={() => setPlacedOrder(null)}
      />

      {/* 7. Play Store Compliant Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={isPrivacyOpen}
        onClose={handleClosePrivacy}
        storeSettings={storeSettings}
      />

      {/* 8. Exclusive Waidhan Launch Offer Poster Modal */}
      <LaunchOfferModal
        isOpen={isLaunchModalOpen}
        onClose={() => setIsLaunchModalOpen(false)}
        onExploreCatalog={() => {
          setIsLaunchModalOpen(false);
          window.scrollTo({ top: 350, behavior: 'smooth' });
        }}
      />

      {/* 7.5. Store Owner Admin Password Gate Modal */}
      <AdminPinModal
        isOpen={isAdminPinModalOpen}
        onClose={handleCloseAdminPin}
        onSuccess={handleAdminPinSuccess}
      />

      {/* 8. PWA Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* 9. Instant Brand Splash Screen */}
      <SplashScreen />

      {/* 10. Direct In-App Inline Product Quick Edit Controller */}
      <ProductQuickEditModal
        product={quickEditProduct}
        isOpen={isQuickEditOpen}
        onClose={() => {
          setIsQuickEditOpen(false);
          setQuickEditProduct(null);
        }}
        onProductUpdated={(updated) => {
          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          showRewardToast(`Product "${updated.name}" updated successfully in store!`);
        }}
      />
    </div>
  );
}
