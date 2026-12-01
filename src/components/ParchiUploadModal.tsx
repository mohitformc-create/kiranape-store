import React, { useState, useEffect } from 'react';
import {
  X,
  Camera,
  Phone,
  MapPin,
  User,
  CheckCircle,
  Sparkles,
  RefreshCw,
  Trash2,
  Image as ImageIcon,
  ShoppingBag,
  Check,
  Clock,
  ChevronDown,
  Truck,
  Store,
  Send,
} from 'lucide-react';
import { compressImageFile } from '../utils/imageUtils';
import {
  saveParchiOrder,
  saveCustomerPhone,
  getSavedCustomerPhone,
} from '../services/storageService';
import { dispatchOrderInBackground } from '../services/orderQueueService';
import { playOrderChime } from '../utils/sound';
import { StoreSettings, Product } from '../types';
import { STORE_DEFAULTS } from '../data/initialProducts';
import { CreatorCredits } from './CreatorCredits';
import { insertSupabaseOrder } from '../services/supabaseOrderService';
import { getSavedCartAddress, saveCartAddress } from './CartDrawer';
import {
  DeliveryZone,
  getDeliveryZones,
  getActiveDeliveryZones,
  formatDeliveryZoneOption,
  formatParchiDeliveryChargeRule,
  subscribeToDeliveryZones,
} from '../services/deliveryZonesService';
import {
  DeliverySlotModal,
  ConfirmedDeliverySlot,
} from './DeliverySlotModal';

interface ParchiUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeSettings?: StoreSettings;
  catalogProducts?: Product[];
  onAddToCart?: (product: Product, quantity?: number) => void;
  deliveryZones?: DeliveryZone[];
}

interface ParsedParchiItem {
  name: string;
  quantity: number;
  unit: string;
  matchedProduct?: Product;
  selected: boolean;
}

export const ParchiUploadModal: React.FC<ParchiUploadModalProps> = ({
  isOpen,
  onClose,
  storeSettings = STORE_DEFAULTS,
  catalogProducts = [],
  onAddToCart,
  deliveryZones: externalDeliveryZones,
}) => {
  const [internalZones, setInternalZones] = useState<DeliveryZone[]>(() => getDeliveryZones());

  useEffect(() => {
    const unsub = subscribeToDeliveryZones((updated) => {
      setInternalZones(updated);
    });
    return () => unsub();
  }, []);

  const activeDeliveryZones = getActiveDeliveryZones(
    externalDeliveryZones && externalDeliveryZones.length > 0
      ? externalDeliveryZones
      : internalZones
  );

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedAreaName, setSelectedAreaName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<ConfirmedDeliverySlot | null>(null);
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [submittedMeta, setSubmittedMeta] = useState<{
    area: string;
    slot: string;
    chargeRule: string;
  } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Smart AI handwritten slip parsing state
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [parsedItems, setParsedItems] = useState<ParsedParchiItem[]>([]);
  const [itemsAddedCount, setItemsAddedCount] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      const savedAddr = getSavedCartAddress();
      const savedPhone = getSavedCustomerPhone();
      setCustomerName((prev) => prev || savedAddr.fullName || '');
      setCustomerPhone((prev) => prev || savedAddr.phoneNumber || savedPhone || '');
      setDeliveryAddress((prev) => prev || savedAddr.fullAddress || '');
      setErrors({});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedZone =
    activeDeliveryZones.find((z) => z.name === selectedAreaName) || null;
  const activeMode = selectedSlot?.mode || 'delivery';

  const runAiAnalysis = async (base64Img: string) => {
    setIsAnalyzingAi(true);
    setItemsAddedCount(null);
    try {
      const payloadProducts = catalogProducts.slice(0, 200).map((p) => ({
        id: p.id,
        name: p.name,
        hindiName: p.hindiName || '',
        category: p.category,
        finalPrice: p.finalPrice,
        originalPrice: p.originalPrice,
        unit: p.unit,
        imageUrl: p.imageUrl,
      }));

      const response = await fetch('/api/ai/parse-parchi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Img,
          catalogProducts: payloadProducts,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.extractedItems && Array.isArray(data.extractedItems)) {
          const mapped: ParsedParchiItem[] = data.extractedItems.map((item: any) => {
            let matched: Product | undefined;
            if (item.matchedProductId) {
              matched = catalogProducts.find((p) => p.id === item.matchedProductId);
            }
            if (!matched && item.name) {
              const lower = item.name.toLowerCase();
              matched = catalogProducts.find(
                (p) =>
                  p.name.toLowerCase().includes(lower) ||
                  (p.hindiName && p.hindiName.includes(item.name))
              );
            }
            return {
              name: item.name,
              quantity: Math.max(1, Number(item.quantity) || 1),
              unit: item.unit || 'pack',
              matchedProduct: matched,
              selected: Boolean(matched),
            };
          });
          setParsedItems(mapped);
          if (data.rawText) {
            setNotes((prev) => prev || `Parchi Items: ${data.rawText.slice(0, 100)}`);
          }
        }
      }
    } catch (err) {
      console.warn('AI parchi parse error:', err);
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsCompressing(true);
    try {
      const base64 = await compressImageFile(file, 1024, 1024, 0.8);
      setImagePreview(base64);
      if (errors.image) {
        setErrors((prev) => ({ ...prev, image: '' }));
      }
      runAiAnalysis(base64);
    } catch (err) {
      console.error('Error compressing parchi image:', err);
      const reader = new FileReader();
      reader.onload = () => {
        const b64 = reader.result as string;
        setImagePreview(b64);
        runAiAnalysis(b64);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleToggleItemSelect = (index: number) => {
    setParsedItems((prev) =>
      prev.map((it, idx) => (idx === index ? { ...it, selected: !it.selected } : it))
    );
  };

  const handleUpdateItemQty = (index: number, delta: number) => {
    setParsedItems((prev) =>
      prev.map((it, idx) => {
        if (idx !== index) return it;
        const newQty = Math.max(1, it.quantity + delta);
        return { ...it, quantity: newQty };
      })
    );
  };

  const handleAddAllMatchedToCart = () => {
    if (!onAddToCart) return;
    const itemsToAdd = parsedItems.filter((i) => i.selected && i.matchedProduct);
    if (itemsToAdd.length === 0) return;

    itemsToAdd.forEach((item) => {
      if (item.matchedProduct) {
        onAddToCart(item.matchedProduct, item.quantity);
      }
    });

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([40, 40, 80]);
      } catch {}
    }
    playOrderChime();
    setItemsAddedCount(itemsToAdd.length);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!imagePreview) {
      errs.image = 'कृपया पहले अपनी राशन पर्ची की फोटो चुनें';
    }
    if (!customerName.trim()) {
      errs.customerName = 'कृपया अपना पूरा नाम लिखें';
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errs.customerPhone = 'कृपया 10 अंकों का मान्य मोबाइल नंबर लिखें';
    }
    if (!selectedZone) {
      errs.area = 'कृपया अपना डिलीवरी एरिया / कॉलोनी चुनें';
    }
    if (!selectedSlot) {
      errs.slot = 'कृपया डिलीवरी का समय (Delivery Time Slot) चुनें';
    }
    if (activeMode !== 'pickup' && (!deliveryAddress.trim() || deliveryAddress.trim().length < 5)) {
      errs.deliveryAddress = 'कृपया पूरा डिलीवरी पता लिखें';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !imagePreview || !selectedZone || !selectedSlot) return;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([50, 50, 50]);
      } catch {}
    }
    playOrderChime();

    const parchiId = `PRC-${Date.now().toString().slice(-5)}`;
    const deliveryMode = selectedSlot.mode;
    const deliveryChargeRule = formatParchiDeliveryChargeRule(selectedZone, deliveryMode);
    const applicableBaseFee = deliveryMode === 'pickup' ? 0 : selectedZone.baseCharge;
    const finalAddress =
      deliveryMode === 'pickup'
        ? deliveryAddress.trim() || 'Chaurasia Kirana Store: बस स्टैंड, बैढ़न'
        : deliveryAddress.trim();

    saveCustomerPhone(customerPhone.trim());
    saveCartAddress({
      fullName: customerName.trim(),
      phoneNumber: customerPhone.trim(),
      fullAddress: deliveryAddress.trim(),
      locality: selectedZone.name,
    });

    // Save locally + trigger Telegram group notification (-1006032349820)
    saveParchiOrder({
      id: parchiId,
      customerName: customerName.trim(),
      phone: customerPhone.trim(),
      customerPhone: customerPhone.trim(),
      address: finalAddress,
      deliveryAddress: finalAddress,
      deliveryLocation: selectedZone.name,
      deliverySlot: selectedSlot.slotLabel,
      deliveryMode,
      deliveryFee: applicableBaseFee,
      deliveryChargeRule,
      slipPhoto: imagePreview,
      imageBase64: imagePreview,
      imageUrl: imagePreview,
      notes: notes.trim() || undefined,
      status: 'Pending',
    });

    setSubmittedOrderId(parchiId);
    setSubmittedMeta({
      area: selectedZone.name,
      slot: selectedSlot.slotLabel,
      chargeRule: deliveryChargeRule,
    });
    setIsSuccess(true);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kiranape_orders_updated'));
      window.dispatchEvent(new Event('storage'));
    }

    // Dispatch to Supabase & central server with Area, Time Slot, and Delivery Charge Rule
    insertSupabaseOrder({
      id: parchiId,
      customerName: customerName.trim() || 'Customer',
      phone: customerPhone.trim() || 'Not provided',
      address: finalAddress,
      deliveryLocation: selectedZone.name,
      deliverySlot: selectedSlot.slotLabel,
      deliveryFee: applicableBaseFee,
      deliveryChargeRule,
      deliveryMode,
      items: notes.trim() ? [{ name: `Parchi Notes: ${notes.trim()}`, quantity: 1, price: 0 }] : [],
      total: 0,
      orderType: 'parchi',
      voiceData: null,
      parchiData: imagePreview || null,
      status: 'Pending',
    }).catch((err) => {
      console.warn('[Supabase Parchi Order Error]:', err);
    });

    dispatchOrderInBackground({
      id: parchiId,
      customerName: customerName.trim(),
      phone: customerPhone.trim(),
      address: finalAddress,
      deliveryLocation: selectedZone.name,
      deliverySlot: selectedSlot.slotLabel,
      deliveryMode,
      deliveryFee: applicableBaseFee,
      deliveryChargeRule,
      isParchi: true,
      orderType: 'parchi',
      slipPhoto: imagePreview,
      slipImageUrl: imagePreview,
      parchiBase64: imagePreview,
      parchiImageUrl: imagePreview,
      notes: notes.trim() || undefined,
    });
  };

  const handleResetAndClose = () => {
    setIsSuccess(false);
    setSubmittedOrderId(null);
    setSubmittedMeta(null);
    setImagePreview(null);
    setSelectedAreaName('');
    setSelectedSlot(null);
    setNotes('');
    setErrors({});
    setParsedItems([]);
    setItemsAddedCount(null);
    setIsAnalyzingAi(false);
    onClose();
  };

  const dynamicDeliveryInfoText = selectedZone
    ? formatParchiDeliveryChargeRule(selectedZone, activeMode)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col my-auto">
        {/* Header */}
        <div className="bg-emerald-800 text-white px-5 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center font-bold text-xl shadow-xs">
              📸
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-base sm:text-lg leading-tight">
                फोटो पर्ची अपलोड करें (Ration Slip)
              </h3>
              <p className="text-xs text-emerald-100">
                कागज की पर्ची की फोटो भेजें • 100% Cash on Delivery
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-700/50 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {isSuccess ? (
          <div className="p-6 sm:p-8 text-center space-y-4 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs animate-bounce">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-block">
                Order #{submittedOrderId}
              </span>
              <h4 className="font-heading font-black text-stone-900 text-xl pt-1">
                ✅ आपकी राशन पर्ची स्टोर पर भेज दी गई है!
              </h4>
              <p className="text-xs sm:text-sm text-stone-600 max-w-sm mx-auto leading-relaxed">
                दुकानदार आपकी पर्ची देखकर सामान तैयार कर रहे हैं। आपके चुने हुए समय स्लॉट में डिलीवरी पहुंच जाएगी।
              </p>
            </div>

            {submittedMeta && (
              <div className="max-w-sm mx-auto bg-stone-50 border border-stone-200 rounded-2xl p-3.5 text-left text-xs space-y-1.5">
                <div>
                  <span className="font-bold text-stone-500">एरिया (Area): </span>
                  <span className="font-bold text-stone-900">{submittedMeta.area}</span>
                </div>
                <div>
                  <span className="font-bold text-stone-500">डिलीवरी स्लॉट (Slot): </span>
                  <span className="font-bold text-emerald-800">{submittedMeta.slot}</span>
                </div>
                <div className="pt-1.5 border-t border-stone-200 text-[11px] text-amber-900 font-semibold leading-snug">
                  📦 Delivery Charge Info: {submittedMeta.chargeRule}
                </div>
              </div>
            )}

            {imagePreview && (
              <div className="max-w-xs mx-auto rounded-2xl overflow-hidden border-2 border-emerald-500 bg-stone-900 shadow-md">
                <img
                  src={imagePreview}
                  alt="Uploaded Parchi Preview"
                  className="w-full max-h-44 object-contain"
                />
                <div className="bg-stone-900/90 text-white text-[10px] font-bold py-1 px-2 flex items-center justify-center gap-1">
                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                  <span>पर्ची सुरक्षित सेव हो गई</span>
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2.5 max-w-sm mx-auto">
              <a
                href={`tel:${storeSettings.phone || STORE_DEFAULTS.phone}`}
                className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-heading font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>कॉल स्टोर हेल्पलाइन ({storeSettings.phone || STORE_DEFAULTS.phone})</span>
              </a>

              <button
                type="button"
                onClick={handleResetAndClose}
                className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-heading font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                दुकान पर वापस जाएं (Done)
              </button>

              <div className="pt-2 border-t border-stone-200">
                <CreatorCredits />
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-4 text-xs">
            {/* Helpful Prompt */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
              <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">टाइप करने की बिल्कुल ज़रूरत नहीं!</strong>
                <p className="text-[11px] text-amber-900/90 mt-0.5 leading-relaxed">
                  कागज पर लिखी किराने की पर्ची की फोटो अपलोड करें, अपना एरिया व डिलीवरी स्लॉट चुनें और सीधे स्टोर पर ऑर्डर भेजें।
                </p>
              </div>
            </div>

            {/* 1. Photo Capture & Upload Area */}
            <div>
              <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider mb-2">
                1. राशन पर्ची की फोटो (Parchi Photo) <span className="text-rose-600">*</span>
              </label>

              {imagePreview ? (
                <div className="space-y-2">
                  <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500 bg-stone-900 max-h-56 flex items-center justify-center shadow-sm">
                    <img
                      src={imagePreview}
                      alt="Handwritten Parchi"
                      className="w-full h-full object-contain max-h-56"
                    />
                    <div className="absolute bottom-2 right-2 bg-stone-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 text-emerald-400" />
                      <span>फोटो तैयार है</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 bg-stone-50 border border-stone-200 rounded-2xl p-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <span className="font-heading font-bold text-xs text-stone-800 shrink-0">
                        🖼️ गैलरी से बदलें:
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-stone-600 cursor-pointer file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-600 hover:file:bg-emerald-700 file:text-white file:font-bold file:cursor-pointer"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setParsedItems([]);
                          setItemsAddedCount(null);
                        }}
                        className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>हटाएं</span>
                      </button>
                    </div>
                  </div>

                  {isAnalyzingAi && (
                    <div className="bg-stone-900 text-white rounded-2xl p-3.5 border border-emerald-500/40 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black text-xs shrink-0">
                          ✨
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-heading font-black text-xs text-amber-300">
                            Smart AI पर्ची पढ़ रहा है...
                          </h4>
                          <p className="text-[10px] text-stone-300 leading-tight">
                            स्टोर कैटलॉग से सामान मिलाया जा रहा है...
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!isAnalyzingAi && parsedItems.length > 0 && (
                    <div className="bg-emerald-50/90 border-2 border-emerald-500/70 rounded-2xl p-3.5 space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-emerald-200/80">
                        <span className="font-heading font-black text-xs text-emerald-950">
                          ✓ AI Found {parsedItems.filter((i) => i.matchedProduct).length} Store Items
                        </span>
                        <span className="text-[10px] font-bold text-emerald-800">
                          {parsedItems.length} parsed
                        </span>
                      </div>

                      {itemsAddedCount !== null && (
                        <div className="p-2.5 bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2">
                          <Check className="w-4 h-4 text-emerald-200 flex-shrink-0" />
                          <span>✅ {itemsAddedCount} आइटम आपके बास्केट (Cart) में जोड़ दिए गए हैं!</span>
                        </div>
                      )}

                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {parsedItems.map((item, idx) => {
                          const p = item.matchedProduct;
                          return (
                            <div
                              key={idx}
                              className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                                p && item.selected
                                  ? 'bg-white border-emerald-400'
                                  : 'bg-stone-50 border-stone-200 text-stone-600'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {p ? (
                                  <input
                                    type="checkbox"
                                    checked={item.selected}
                                    onChange={() => handleToggleItemSelect(idx)}
                                    className="w-4 h-4 text-emerald-600 rounded-sm cursor-pointer"
                                  />
                                ) : (
                                  <span className="text-[10px] text-stone-400 font-bold px-1">•</span>
                                )}
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-stone-900 truncate block">
                                    {p ? p.name : item.name}
                                  </span>
                                  <p className="text-[10px] text-stone-500 truncate">
                                    {p ? `${p.unit}` : `${item.quantity} ${item.unit}`}
                                  </p>
                                </div>
                              </div>

                              {p && (
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-heading font-black text-emerald-800 text-xs tabular-nums">
                                    ₹{Number(p.finalPrice) * item.quantity}
                                  </span>
                                  <div className="flex items-center bg-stone-100 border border-stone-200 rounded-lg overflow-hidden">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateItemQty(idx, -1)}
                                      className="px-1.5 py-0.5 text-stone-600 hover:bg-stone-200 font-bold cursor-pointer"
                                    >
                                      -
                                    </button>
                                    <span className="px-1.5 text-[11px] font-bold text-stone-800 tabular-nums">
                                      {item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateItemQty(idx, 1)}
                                      className="px-1.5 py-0.5 text-stone-600 hover:bg-stone-200 font-bold cursor-pointer"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {onAddToCart && parsedItems.some((i) => i.selected && i.matchedProduct) && (
                        <button
                          type="button"
                          onClick={handleAddAllMatchedToCart}
                          className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-heading font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ShoppingBag className="w-4 h-4 text-emerald-200" />
                          <span>
                            Add Matched Items to Cart (
                            {parsedItems.filter((i) => i.selected && i.matchedProduct).length})
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="p-4 rounded-2xl border-2 border-stone-300 bg-stone-50 text-stone-900 flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center shrink-0">
                        {isCompressing ? (
                          <RefreshCw className="w-5 h-5 animate-spin text-stone-950" />
                        ) : (
                          <ImageIcon className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <span className="font-heading font-extrabold text-xs sm:text-sm block">
                          गैलरी / कैमरा से पर्ची चुनें
                        </span>
                        <span className="text-[10px] sm:text-xs text-stone-500 font-medium block">
                          कागज पर लिखी राशन पर्ची का फोटो अपलोड करें
                        </span>
                      </div>
                    </div>
                    <input
                      id="cust-parchi-gal"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-stone-700 cursor-pointer file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-emerald-600 hover:file:bg-emerald-700 file:text-white file:font-bold file:cursor-pointer"
                    />
                  </div>
                  {errors.image && (
                    <p className="text-xs text-rose-600 font-bold bg-rose-50 p-2 rounded-xl border border-rose-200">
                      {errors.image}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Customer Details, Area Dropdown & Mandatory Time Slot */}
            <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200 space-y-3">
              {/* Name & Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    2. आपका नाम (Full Name) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (errors.customerName) setErrors({ ...errors, customerName: '' });
                      }}
                      placeholder="उदा. रमेश कुमार"
                      className={`w-full pl-9 pr-3 py-2.5 bg-white text-stone-900 rounded-xl border text-xs font-semibold focus:outline-none ${
                        errors.customerName
                          ? 'border-rose-400'
                          : 'border-stone-200 focus:border-emerald-600'
                      }`}
                    />
                  </div>
                  {errors.customerName && (
                    <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.customerName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    3. मोबाइल नंबर (10 Digits) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="tel"
                      maxLength={10}
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value.replace(/\D/g, ''));
                        if (errors.customerPhone) setErrors({ ...errors, customerPhone: '' });
                      }}
                      placeholder="10 अंकों का मोबाइल नंबर"
                      className={`w-full pl-9 pr-3 py-2.5 bg-white text-stone-900 rounded-xl border text-xs font-semibold focus:outline-none ${
                        errors.customerPhone
                          ? 'border-rose-400'
                          : 'border-stone-200 focus:border-emerald-600'
                      }`}
                    />
                  </div>
                  {errors.customerPhone && (
                    <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.customerPhone}</p>
                  )}
                </div>
              </div>

              {/* Mandatory Delivery Area / Colony Dropdown */}
              <div>
                <label
                  htmlFor="parchi-upload-area-select"
                  className="block text-xs font-bold text-stone-800 mb-1"
                >
                  4. अपना एरिया / कॉलोनी चुनें (Select Area) <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#0c831f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="parchi-upload-area-select"
                    value={selectedAreaName}
                    onChange={(e) => {
                      setSelectedAreaName(e.target.value);
                      if (errors.area) setErrors({ ...errors, area: '' });
                    }}
                    className={`w-full min-h-[42px] pl-9 pr-9 py-2.5 bg-white text-stone-900 rounded-xl border text-xs font-bold appearance-none cursor-pointer focus:outline-none ${
                      errors.area
                        ? 'border-rose-400 ring-1 ring-rose-300'
                        : 'border-stone-200 focus:border-emerald-600'
                    }`}
                  >
                    <option value="">-- अपना एरिया / कॉलोनी चुनें (Select Area) --</option>
                    {activeDeliveryZones.map((zone) => (
                      <option key={zone.id} value={zone.name}>
                        {formatDeliveryZoneOption(zone)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {errors.area && (
                  <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.area}</p>
                )}
              </div>

              {/* Mandatory Delivery Time Slot Selector */}
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  5. डिलीवरी का समय चुनें (Delivery Time Slot) <span className="text-rose-600">*</span>
                </label>
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                    selectedSlot
                      ? 'bg-emerald-50/80 border-emerald-300'
                      : errors.slot
                      ? 'bg-rose-50/40 border-rose-400'
                      : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        selectedSlot
                          ? 'bg-[#0c831f] text-white'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {selectedSlot?.mode === 'pickup' ? (
                        <Store className="w-4 h-4" />
                      ) : selectedSlot ? (
                        <Truck className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-stone-500 block">
                        {selectedSlot
                          ? selectedSlot.mode === 'pickup'
                            ? 'Pickup From Store'
                            : 'Home Delivery Slot'
                          : 'Time Slot Required'}
                      </span>
                      <p className="font-heading font-bold text-xs text-stone-900 leading-snug mt-0.5">
                        {selectedSlot
                          ? selectedSlot.slotLabel
                          : 'आज या कल का डिलीवरी स्लॉट चुनें'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    id="parchi-upload-select-slot-btn"
                    onClick={() => setIsSlotModalOpen(true)}
                    className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {selectedSlot ? 'Change' : 'Select Slot'}
                  </button>
                </div>
                {errors.slot && (
                  <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errors.slot}</p>
                )}
              </div>

              {/* Delivery Address */}
              {activeMode !== 'pickup' && (
                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    6. पूरा पता (Full Doorstep Address) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
                    <textarea
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        if (errors.deliveryAddress) setErrors({ ...errors, deliveryAddress: '' });
                      }}
                      placeholder="मकान / दुकान नंबर, गली, प्रसिद्ध स्थल..."
                      className={`w-full pl-9 pr-3 py-2 bg-white text-stone-900 rounded-xl border text-xs font-semibold focus:outline-none ${
                        errors.deliveryAddress
                          ? 'border-rose-400'
                          : 'border-stone-200 focus:border-emerald-600'
                      }`}
                    />
                  </div>
                  {errors.deliveryAddress && (
                    <p className="text-[11px] text-rose-600 mt-1 font-semibold">
                      {errors.deliveryAddress}
                    </p>
                  )}
                </div>
              )}

              {/* Optional Extra Notes */}
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  कोई विशेष निर्देश (वैकल्पिक):
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="उदा. खुला बेसन मत भेजना, ब्रांडेड सामान देना..."
                  className="w-full px-3 py-2 bg-white text-stone-900 rounded-xl border border-stone-200 text-xs font-semibold focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            {/* Dynamic Delivery Charge Info Box (Right Above Submit Button) */}
            <div
              className={`rounded-2xl p-3.5 border text-xs leading-relaxed font-semibold ${
                dynamicDeliveryInfoText
                  ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}
            >
              {dynamicDeliveryInfoText ? (
                <span>📦 Delivery Charge Info: {dynamicDeliveryInfoText}</span>
              ) : (
                <span>
                  📦 Delivery Charge Info: डिलीवरी चार्ज और फ्री डिलीवरी की जानकारी देखने के लिए ऊपर अपना एरिया / कॉलोनी चुनें।
                </span>
              )}
            </div>

            {/* Single Primary Submit Button */}
            <div className="pt-1 sticky bottom-0 bg-white/95 backdrop-blur-xs pb-1">
              <button
                type="submit"
                id="parchi-upload-submit-btn"
                disabled={isCompressing}
                className="w-full min-h-[46px] py-3.5 px-4 bg-[#0c831f] hover:bg-[#0a731b] text-white font-heading font-black text-sm rounded-2xl shadow-lg shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Store par Order Bhejein</span>
              </button>
              <p className="text-[10px] text-stone-400 text-center mt-1.5 font-medium">
                🔒 सुरक्षित ऑर्डर • 100% कैश ऑन डिलीवरी (COD) • दुकान से ताज़ा सामान
              </p>

              <div className="pt-2 mt-2 border-t border-stone-100">
                <CreatorCredits />
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Same Delivery Slot Picker Modal as Regular Cart Checkout */}
      <DeliverySlotModal
        isOpen={isSlotModalOpen}
        onClose={() => setIsSlotModalOpen(false)}
        subtotal={0}
        isParchiOrder
        initialMode={activeMode}
        initialSlotId={selectedSlot?.slotId || null}
        storeAddress={storeSettings.address || 'थाना रोड, बैढ़न (10:00 AM - 9:00 PM)'}
        deliveryZone={selectedZone}
        onConfirmSlot={(slot) => {
          setSelectedSlot(slot);
          setIsSlotModalOpen(false);
          if (errors.slot) setErrors((prev) => ({ ...prev, slot: '' }));
        }}
      />
    </div>
  );
};

export default ParchiUploadModal;
