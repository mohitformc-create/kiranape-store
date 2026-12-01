import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  X,
  Send,
  CheckCircle,
  Sparkles,
  Trash2,
  MapPin,
  Phone,
  User,
  Copy,
  Check,
  Clock,
  ChevronDown,
  Truck,
  Store,
} from 'lucide-react';
import { StoreSettings } from '../types';
import {
  saveParchiOrder,
  getSavedCustomerPhone,
  saveCustomerPhone,
} from '../services/storageService';
import { insertSupabaseOrder } from '../services/supabaseOrderService';
import { dispatchOrderInBackground } from '../services/orderQueueService';
import { playOrderChime } from '../utils/sound';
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

interface DigitalParchiModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeSettings: StoreSettings;
  deliveryZones?: DeliveryZone[];
}

// Popular Kirana Quick Add Suggestion Chips
const QUICK_GROCERY_CHIPS = [
  '5kg आशीर्वाद आटा',
  '1L फॉर्च्यून सरसों तेल',
  '1kg चीनी',
  '1kg अरहर (तूर) दाल',
  '1 टाटा नमक',
  '250g टाटा चायपत्ती',
  '1kg बासमती चावल',
  '1kg सर्फ एक्सेल',
  '1 डेटॉल साबुन',
  '1 पैकेट पारले-जी',
  '1kg आलू',
  '1kg प्याज',
];

export const DigitalParchiModal: React.FC<DigitalParchiModalProps> = ({
  isOpen,
  onClose,
  storeSettings,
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

  const [parchiText, setParchiText] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedAreaName, setSelectedAreaName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<ConfirmedDeliverySlot | null>(null);
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [submittedMeta, setSubmittedMeta] = useState<{
    area: string;
    slot: string;
    chargeRule: string;
  } | null>(null);
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{
    parchiText?: string;
    customerName?: string;
    customerPhone?: string;
    area?: string;
    slot?: string;
    deliveryAddress?: string;
  }>({});

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setSubmittedOrderId(null);
      setSubmittedMeta(null);
      setSubmitError(null);
      setErrors({});

      const savedAddr = getSavedCartAddress();
      const savedPhone = getSavedCustomerPhone();
      setCustomerName((prev) => prev || savedAddr.fullName || '');
      setCustomerPhone((prev) => prev || savedAddr.phoneNumber || savedPhone || '');
      setDeliveryAddress((prev) => prev || savedAddr.fullAddress || '');

      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedZone =
    activeDeliveryZones.find((z) => z.name === selectedAreaName) || null;
  const activeMode = selectedSlot?.mode || 'delivery';

  // Real-time line item counter
  const nonBlankLines = parchiText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const itemsCount = nonBlankLines.length;

  const handleAddChip = (chipText: string) => {
    setParchiText((prev) => {
      const trimmed = prev.trim();
      const nextNumber = itemsCount + 1;
      const formattedEntry = `${nextNumber}. ${chipText}`;
      if (!trimmed) {
        return `${formattedEntry}\n`;
      }
      return `${trimmed}\n${formattedEntry}\n`;
    });
    textareaRef.current?.focus();
  };

  const handleClear = () => {
    setParchiText('');
    setErrors((prev) => ({ ...prev, parchiText: undefined }));
    textareaRef.current?.focus();
  };

  const handleCopy = () => {
    if (!parchiText.trim()) return;
    navigator.clipboard?.writeText(parchiText);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (!parchiText.trim()) {
      newErrors.parchiText = 'कृपया पर्ची में कम से कम 1 सामान का नाम और मात्रा लिखें।';
    }
    if (!customerName.trim()) {
      newErrors.customerName = 'कृपया अपना नाम दर्ज करें।';
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      newErrors.customerPhone = 'कृपया सही 10-अंकों का मोबाइल नंबर दर्ज करें।';
    }
    if (!selectedZone) {
      newErrors.area = 'कृपया अपना डिलीवरी एरिया / कॉलोनी चुनें।';
    }
    if (!selectedSlot) {
      newErrors.slot = 'कृपया डिलीवरी का समय (Delivery Time Slot) चुनें।';
    }
    if (activeMode !== 'pickup' && (!deliveryAddress.trim() || deliveryAddress.trim().length < 4)) {
      newErrors.deliveryAddress = 'कृपया पूरा डिलीवरी पता (मकान नंबर / गली / लैंडमार्क) दर्ज करें।';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Single Primary Action: Store par Order Bhejein
  const handleDirectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm() || !selectedZone || !selectedSlot) {
      return;
    }

    setIsSubmitting(true);

    try {
      const parchiId = `PRC-${Date.now().toString().slice(-5)}`;
      const cleanPhone = customerPhone.trim();
      const deliveryMode = selectedSlot.mode;
      const deliveryChargeRule = formatParchiDeliveryChargeRule(selectedZone, deliveryMode);
      const applicableBaseFee = deliveryMode === 'pickup' ? 0 : selectedZone.baseCharge;
      const finalAddress =
        deliveryMode === 'pickup'
          ? deliveryAddress.trim() || 'Chaurasia Kirana Store: बस स्टैंड, बैढ़न'
          : deliveryAddress.trim();

      const parsedItemsList = nonBlankLines.map((item, idx) => ({
        name: item,
        quantity: 1,
        price: 0,
        index: idx + 1,
      }));

      saveCustomerPhone(cleanPhone);
      saveCartAddress({
        fullName: customerName.trim(),
        phoneNumber: cleanPhone,
        fullAddress: deliveryAddress.trim(),
        locality: selectedZone.name,
      });

      // 1. Save locally + dispatch Telegram group notification (-1006032349820)
      saveParchiOrder({
        id: parchiId,
        customerName: customerName.trim(),
        phone: cleanPhone,
        customerPhone: cleanPhone,
        address: finalAddress,
        deliveryAddress: finalAddress,
        deliveryLocation: selectedZone.name,
        deliverySlot: selectedSlot.slotLabel,
        deliveryMode,
        deliveryFee: applicableBaseFee,
        deliveryChargeRule,
        items: parsedItemsList,
        notes: `📝 डिजिटल पर्ची:\n${parchiText.trim()}`,
        status: 'Pending',
      });

      // 2. Audio chime & haptic
      playOrderChime();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([80, 40, 80]);
        } catch {}
      }

      // 3. Persist to Supabase Cloud & Central Server with Area, Slot & Delivery Charge Rule
      insertSupabaseOrder({
        id: parchiId,
        customerName: customerName.trim(),
        phone: cleanPhone,
        address: finalAddress,
        deliveryLocation: selectedZone.name,
        deliverySlot: selectedSlot.slotLabel,
        deliveryFee: applicableBaseFee,
        deliveryChargeRule,
        deliveryMode,
        items: parsedItemsList,
        total: 0,
        orderType: 'parchi',
        voiceData: null,
        parchiData: null,
        status: 'Pending',
      }).catch(console.warn);

      dispatchOrderInBackground({
        id: parchiId,
        customerName: customerName.trim(),
        phone: cleanPhone,
        address: finalAddress,
        deliveryLocation: selectedZone.name,
        deliverySlot: selectedSlot.slotLabel,
        deliveryMode,
        deliveryFee: applicableBaseFee,
        deliveryChargeRule,
        items: parsedItemsList,
        isParchi: true,
        orderType: 'parchi',
        notes: `📝 डिजिटल पर्ची:\n${parchiText.trim()}`,
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('kiranape_orders_updated'));
        window.dispatchEvent(new Event('storage'));
      }

      setSubmittedOrderId(parchiId);
      setSubmittedMeta({
        area: selectedZone.name,
        slot: selectedSlot.slotLabel,
        chargeRule: deliveryChargeRule,
      });
      setIsSuccess(true);
    } catch (err) {
      console.error('Error submitting digital parchi order:', err);
      setSubmitError('ऑर्डर दर्ज करने में समस्या हुई। कृपया दोबारा प्रयास करें।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setIsSuccess(false);
    setParchiText('');
    setSelectedAreaName('');
    setSelectedSlot(null);
    setSubmittedOrderId(null);
    setSubmittedMeta(null);
    setSubmitError(null);
    setErrors({});
    onClose();
  };

  const dynamicDeliveryInfoText = selectedZone
    ? formatParchiDeliveryChargeRule(selectedZone, activeMode)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="digital-parchi-title"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-4 sm:p-5 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 text-amber-300 flex items-center justify-center border border-white/20 shadow-xs flex-shrink-0">
              <FileText className="w-5 h-5 stroke-[2.3]" />
            </div>
            <div>
              <h3
                id="digital-parchi-title"
                className="font-heading font-black text-base sm:text-lg leading-tight"
              >
                📝 डिजिटल किराना पर्ची (Order via List)
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                सामान के नाम और मात्रा लिखें, हम पैक करके घर भेज देंगे
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
            title="बंद करें (Close)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {isSuccess ? (
            <div className="text-center py-6 sm:py-8 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-md border-4 border-emerald-50 animate-bounce">
                <CheckCircle className="w-9 h-9 stroke-[2.5]" />
              </div>

              <div>
                <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-mono font-black px-3 py-1 rounded-full border border-emerald-300">
                  Order ID: #{submittedOrderId}
                </span>
                <h4 className="font-heading font-black text-xl text-stone-900 mt-2">
                  आपकी डिजिटल पर्ची स्टोर पर भेज दी गई है!
                </h4>
                <p className="text-xs text-stone-600 max-w-sm mx-auto mt-1">
                  दुकानदार आपकी पर्ची देखकर सामान पैक कर रहे हैं। आपके चुने हुए समय स्लॉट पर डिलीवरी मिल जाएगी।
                </p>
              </div>

              {submittedMeta && (
                <div className="max-w-md mx-auto bg-stone-50 border border-stone-200 rounded-2xl p-3.5 text-left text-xs space-y-1.5">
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

              {/* Parchi Summary Box */}
              <div className="bg-[#fffdf5] border-2 border-dashed border-amber-300 rounded-2xl p-4 text-left max-w-md mx-auto shadow-2xs">
                <div className="flex items-center justify-between border-b border-amber-200/80 pb-2 mb-2 text-xs font-bold text-amber-900">
                  <span>📝 आपकी लिखी पर्ची ({itemsCount} आइटम्स):</span>
                  <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-black">
                    COD Order
                  </span>
                </div>
                <pre className="text-xs text-stone-800 font-sans whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto pr-1">
                  {parchiText}
                </pre>
              </div>

              <div className="pt-2 space-y-2.5 max-w-sm mx-auto">
                <a
                  href={`tel:${storeSettings.phone || '9424316081'}`}
                  className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-heading font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <span>कॉल स्टोर हेल्पलाइन ({storeSettings.phone || '9424316081'})</span>
                </a>

                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  दुकान पर वापस जाएं (Back to Store)
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDirectOrder} className="space-y-4">
              {/* RULED NOTEBOOK NOTEPAD CONTAINER */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-1">
                  <label
                    htmlFor="digital-parchi-textarea"
                    className="font-heading font-black text-stone-900 flex items-center gap-1.5"
                  >
                    <span>सामान की लिस्ट लिखें (Type Items Line by Line):</span>
                    <span className="text-rose-600 font-black">*</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-900 tabular-nums">
                      📝 {itemsCount} सामान
                    </span>

                    {parchiText.trim() && (
                      <button
                        type="button"
                        onClick={handleClear}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>साफ़ करें</span>
                      </button>
                    )}

                    {parchiText.trim() && (
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        {copiedNotification ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">कॉपी हुआ!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>कॉपी</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative rounded-2xl border-2 border-amber-300/80 bg-[#fffdf5] shadow-xs overflow-hidden transition-all focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20">
                  <div className="absolute left-7 top-0 bottom-0 w-px bg-rose-300/80 pointer-events-none" />
                  <textarea
                    id="digital-parchi-textarea"
                    ref={textareaRef}
                    rows={6}
                    value={parchiText}
                    onChange={(e) => {
                      setParchiText(e.target.value);
                      if (errors.parchiText) {
                        setErrors((prev) => ({ ...prev, parchiText: undefined }));
                      }
                    }}
                    placeholder={`उदा.\n1. 5 किलो आशीर्वाद आटा\n2. 1 लीटर सरसों तेल\n3. 1 किलो चीनी\n4. 500 ग्राम अरहर दाल\n5. 1 पैकेट टाटा नमक...`}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-transparent text-stone-900 placeholder:text-stone-400 font-sans text-xs sm:text-sm leading-7 resize-y focus:outline-hidden"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(transparent, transparent 27px, #e8dfc8 28px)',
                      backgroundAttachment: 'local',
                    }}
                  />
                </div>

                {errors.parchiText && (
                  <p className="text-xs font-semibold text-rose-600 pl-1">{errors.parchiText}</p>
                )}
              </div>

              {/* QUICK ADD SUGGESTION CHIPS */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-500 font-bold px-1">
                  <span className="flex items-center gap-1 text-stone-700">
                    <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
                    <span>जल्दी जोड़ने के लिए टैप करें (Quick Add):</span>
                  </span>
                  <span>1-Tap Add</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none no-scrollbar touch-pan-x">
                  {QUICK_GROCERY_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAddChip(chip)}
                      className="flex-shrink-0 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-stone-800 hover:text-stone-950 border border-amber-200/90 rounded-xl text-[11px] font-semibold transition-all cursor-pointer shadow-2xs active:scale-95"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* CUSTOMER DETAILS, MANDATORY AREA & MANDATORY TIME SLOT */}
              <div className="bg-stone-50/80 rounded-2xl p-3 sm:p-3.5 border border-stone-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                  <h4 className="font-heading font-black text-xs sm:text-sm text-stone-900 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    <span>डिलीवरी की जानकारी (Customer & Slot Details)</span>
                  </h4>
                  <span className="text-[10px] font-bold text-emerald-800">
                    COD Only
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      आपका नाम (Customer Name) <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (errors.customerName)
                            setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }}
                        placeholder="उदा. राहुल शर्मा"
                        className={`w-full pl-8 pr-3 py-2 bg-white rounded-xl text-xs border font-medium focus:outline-hidden transition-colors ${
                          errors.customerName
                            ? 'border-rose-400 ring-1 ring-rose-300'
                            : 'border-stone-200 focus:border-emerald-600'
                        }`}
                      />
                    </div>
                    {errors.customerName && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-0.5">
                        {errors.customerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      मोबाइल नंबर (10-Digit Mobile) <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-2.5 w-3.5 h-3.5 text-stone-400 pointer-events-none" />
                      <input
                        type="tel"
                        maxLength={10}
                        value={customerPhone}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          setCustomerPhone(val);
                          if (errors.customerPhone)
                            setErrors((prev) => ({ ...prev, customerPhone: undefined }));
                        }}
                        placeholder="उदा. 9876543210"
                        className={`w-full pl-8 pr-3 py-2 bg-white rounded-xl text-xs border font-medium focus:outline-hidden transition-colors ${
                          errors.customerPhone
                            ? 'border-rose-400 ring-1 ring-rose-300'
                            : 'border-stone-200 focus:border-emerald-600'
                        }`}
                      />
                    </div>
                    {errors.customerPhone && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-0.5">
                        {errors.customerPhone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Mandatory Delivery Area / Colony Dropdown */}
                <div>
                  <label
                    htmlFor="digital-parchi-area-select"
                    className="block text-[11px] font-bold text-stone-700 mb-1"
                  >
                    अपना एरिया / कॉलोनी चुनें (Select Area) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#0c831f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="digital-parchi-area-select"
                      value={selectedAreaName}
                      onChange={(e) => {
                        setSelectedAreaName(e.target.value);
                        if (errors.area) setErrors((prev) => ({ ...prev, area: undefined }));
                      }}
                      className={`w-full min-h-[42px] pl-9 pr-9 py-2 bg-white text-stone-900 rounded-xl text-xs font-bold border appearance-none cursor-pointer focus:outline-hidden transition-colors ${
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
                    <p className="text-[10px] font-semibold text-rose-600 mt-0.5">{errors.area}</p>
                  )}
                </div>

                {/* Mandatory Delivery Time Slot Selector */}
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    डिलीवरी का समय चुनें (Delivery Time Slot) <span className="text-rose-600">*</span>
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
                      id="digital-parchi-select-slot-btn"
                      onClick={() => setIsSlotModalOpen(true)}
                      className="px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      {selectedSlot ? 'Change' : 'Select Slot'}
                    </button>
                  </div>
                  {errors.slot && (
                    <p className="text-[10px] font-semibold text-rose-600 mt-0.5">{errors.slot}</p>
                  )}
                </div>

                {/* Delivery Address Input */}
                {activeMode !== 'pickup' && (
                  <div>
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      पूरा पता (Full Doorstep Address & Landmark) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => {
                        setDeliveryAddress(e.target.value);
                        if (errors.deliveryAddress)
                          setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                      }}
                      placeholder="मकान नंबर, गली, लैंडमार्क, वार्ड..."
                      className={`w-full px-3 py-2 bg-white rounded-xl text-xs border font-medium focus:outline-hidden transition-colors ${
                        errors.deliveryAddress
                          ? 'border-rose-400 ring-1 ring-rose-300'
                          : 'border-stone-200 focus:border-emerald-600'
                      }`}
                    />
                    {errors.deliveryAddress && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-0.5">
                        {errors.deliveryAddress}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* DYNAMIC DELIVERY CHARGE INFO BOX (Right Above Submit Button) */}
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

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {submitError}
                </div>
              )}

              {/* SINGLE PRIMARY ACTION BUTTON: Store par Order Bhejein */}
              <div className="pt-1 space-y-2.5">
                <button
                  type="submit"
                  id="digital-parchi-direct-order-btn"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] py-3.5 px-4 bg-[#0c831f] hover:bg-[#0a731b] active:scale-[0.98] disabled:opacity-50 text-white font-heading font-black text-sm rounded-2xl shadow-lg shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? 'ऑर्डर भेजा जा रहा है...' : 'Store par Order Bhejein'}</span>
                </button>

                <div className="flex items-center justify-center gap-3 text-[11px] text-stone-500 font-medium text-center">
                  <span>✓ नकद भुगतान (COD)</span>
                  <span>•</span>
                  <span>✓ समय पर डिलीवरी</span>
                  <span>•</span>
                  <span>✓ शुद्ध व ताज़ा सामान</span>
                </div>
              </div>
            </form>
          )}
        </div>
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
          if (errors.slot) setErrors((prev) => ({ ...prev, slot: undefined }));
        }}
      />
    </div>
  );
};

export default DigitalParchiModal;
