import React, { useMemo, useState, useEffect } from 'react';
import { X, Truck, Store, Calendar, Clock, Check, ChevronRight, MapPin } from 'lucide-react';
import { STANDARD_DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from '../utils/rewardsEngine';
import { DeliveryZone } from '../services/deliveryZonesService';

export type DeliveryMode = 'delivery' | 'pickup';

export interface ConfirmedDeliverySlot {
  mode: DeliveryMode;
  slotId: string;
  slotLabel: string;
  dayLabel: string;
  windowLabel: string;
  isExpress: boolean;
}

interface DeliverySlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  subtotal: number;
  initialMode?: DeliveryMode;
  initialSlotId?: string | null;
  storeAddress?: string;
  deliveryZone?: DeliveryZone | null;
  isParchiOrder?: boolean;
  onConfirmSlot: (slot: ConfirmedDeliverySlot) => void;
}

interface TimeWindowDef {
  id: string;
  label: string;
  startHour: number;
  endHour: number;
}

// 1-hour minimum lead-time buffer before the first selectable delivery slot
export const MIN_DELIVERY_LEAD_TIME_MINUTES = 60;

// Full daily operating windows (7:00 AM through 10:00 PM) with 1-hour granularity
// so a strict 60-minute buffer maps 5:01–5:59 PM -> 7:00 PM, 10:15 AM -> 12:00 PM, 6:45 PM -> 8:00 PM
const DELIVERY_TIME_WINDOWS: TimeWindowDef[] = [
  { id: '07-08', label: '7:00 AM - 8:00 AM', startHour: 7, endHour: 8 },
  { id: '08-09', label: '8:00 AM - 9:00 AM', startHour: 8, endHour: 9 },
  { id: '09-10', label: '9:00 AM - 10:00 AM', startHour: 9, endHour: 10 },
  { id: '10-11', label: '10:00 AM - 11:00 AM', startHour: 10, endHour: 11 },
  { id: '11-12', label: '11:00 AM - 12:00 PM', startHour: 11, endHour: 12 },
  { id: '12-13', label: '12:00 PM - 1:00 PM', startHour: 12, endHour: 13 },
  { id: '13-14', label: '1:00 PM - 2:00 PM', startHour: 13, endHour: 14 },
  { id: '14-15', label: '2:00 PM - 3:00 PM', startHour: 14, endHour: 15 },
  { id: '15-16', label: '3:00 PM - 4:00 PM', startHour: 15, endHour: 16 },
  { id: '16-17', label: '4:00 PM - 5:00 PM', startHour: 16, endHour: 17 },
  { id: '17-18', label: '5:00 PM - 6:00 PM', startHour: 17, endHour: 18 },
  { id: '18-19', label: '6:00 PM - 7:00 PM', startHour: 18, endHour: 19 },
  { id: '19-20', label: '7:00 PM - 8:00 PM', startHour: 19, endHour: 20 },
  { id: '20-21', label: '8:00 PM - 9:00 PM', startHour: 20, endHour: 21 },
  { id: '21-22', label: '9:00 PM - 10:00 PM', startHour: 21, endHour: 22 },
];

function formatDateBadge(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function computeDeliverySlotsForDate(now: Date) {
  const todayDate = new Date(now);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(todayDate.getDate() + 1);

  // Strict 1-hour (60-minute) advance lead-time filter:
  // Include a Today slot ONLY if slotStartMinutes >= currentTotalMinutes + 60.
  // Example: 5:01–5:59 PM => minLeadStart = 6:01–6:59 PM => 6:00 PM skipped, 7:00 PM is earliest.
  const currentTotalMinutes = todayDate.getHours() * 60 + todayDate.getMinutes();
  const minLeadStartMinutes = currentTotalMinutes + MIN_DELIVERY_LEAD_TIME_MINUTES;

  const upcomingToday = DELIVERY_TIME_WINDOWS.filter(
    (win) => win.startHour * 60 >= minLeadStartMinutes
  );

  const earliestSlotId =
    upcomingToday.length > 0
      ? `today-${upcomingToday[0].id}`
      : `tomorrow-${DELIVERY_TIME_WINDOWS[0].id}`;

  return {
    todayLabel: `Today (${formatDateBadge(todayDate)})`,
    tomorrowLabel: `Tomorrow (${formatDateBadge(tomorrowDate)})`,
    todayUpcomingSlots: upcomingToday,
    allTomorrowSlots: DELIVERY_TIME_WINDOWS,
    earliestSlotId,
  };
}

export const DeliverySlotModal: React.FC<DeliverySlotModalProps> = ({
  isOpen,
  onClose,
  subtotal,
  initialMode = 'delivery',
  initialSlotId = null,
  deliveryZone,
  isParchiOrder = false,
  onConfirmSlot,
}) => {
  const [mode, setMode] = useState<DeliveryMode>(initialMode);
  const [now, setNow] = useState<Date>(() => new Date());

  const {
    todayLabel,
    tomorrowLabel,
    todayUpcomingSlots,
    allTomorrowSlots,
    earliestSlotId,
  } = useMemo(() => computeDeliverySlotsForDate(now), [now]);

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(() => {
    if (initialSlotId && initialSlotId !== 'express') return initialSlotId;
    return earliestSlotId;
  });

  // Refresh live local clock whenever modal opens & auto-select earliest valid 1-hour-buffer slot
  useEffect(() => {
    if (!isOpen) return;
    const freshNow = new Date();
    setNow(freshNow);
    setMode(initialMode);

    const freshSlots = computeDeliverySlotsForDate(freshNow);
    const candidateId = initialSlotId && initialSlotId !== 'express' ? initialSlotId : null;

    if (candidateId) {
      const isValidToday =
        candidateId.startsWith('today-') &&
        freshSlots.todayUpcomingSlots.some((w) => `today-${w.id}` === candidateId);
      const isValidTomorrow =
        candidateId.startsWith('tomorrow-') &&
        freshSlots.allTomorrowSlots.some((w) => `tomorrow-${w.id}` === candidateId);

      if (isValidToday || isValidTomorrow) {
        setSelectedSlotId(candidateId);
        return;
      }
    }

    // Default / fallback: auto-select the earliest enabled slot under the 1-hour lead-time rule
    setSelectedSlotId(freshSlots.earliestSlotId);
  }, [isOpen, initialMode, initialSlotId]);

  // Keep selection valid if live time rolls past a previously chosen Today slot
  useEffect(() => {
    if (!selectedSlotId) {
      setSelectedSlotId(earliestSlotId);
      return;
    }
    if (selectedSlotId.startsWith('today-')) {
      const winId = selectedSlotId.replace('today-', '');
      const stillValid = todayUpcomingSlots.some((w) => w.id === winId);
      if (!stillValid) {
        setSelectedSlotId(earliestSlotId);
      }
    } else if (selectedSlotId.startsWith('tomorrow-')) {
      const winId = selectedSlotId.replace('tomorrow-', '');
      const stillValid = allTomorrowSlots.some((w) => w.id === winId);
      if (!stillValid) {
        setSelectedSlotId(earliestSlotId);
      }
    }
  }, [selectedSlotId, todayUpcomingSlots, allTomorrowSlots, earliestSlotId]);

  if (!isOpen) return null;

  const baseFee =
    deliveryZone !== undefined && deliveryZone !== null
      ? Math.max(0, Number(deliveryZone.baseCharge) || 0)
      : STANDARD_DELIVERY_FEE;
  const freeThreshold =
    deliveryZone !== undefined && deliveryZone !== null
      ? deliveryZone.freeDeliveryAbove && deliveryZone.freeDeliveryAbove > 0
        ? Number(deliveryZone.freeDeliveryAbove)
        : null
      : FREE_DELIVERY_THRESHOLD;
  const areaLabel = deliveryZone?.name || 'बैढ़न (Waidhan)';
  const qualifiesFreeByThreshold = freeThreshold !== null && subtotal >= freeThreshold;
  const isFreeEligible = mode === 'pickup' || qualifiesFreeByThreshold;

  const buildSelectedPayload = (): ConfirmedDeliverySlot | null => {
    if (!selectedSlotId) return null;
    const modePrefix = mode === 'pickup' ? 'Pickup From Store' : 'Home Delivery';

    if (selectedSlotId.startsWith('today-')) {
      const winId = selectedSlotId.replace('today-', '');
      const win = todayUpcomingSlots.find((w) => w.id === winId);
      if (!win) return null;
      return {
        mode,
        slotId: selectedSlotId,
        dayLabel: todayLabel,
        windowLabel: win.label,
        slotLabel: `${modePrefix} • ${todayLabel}, ${win.label}`,
        isExpress: false,
      };
    }

    if (selectedSlotId.startsWith('tomorrow-')) {
      const winId = selectedSlotId.replace('tomorrow-', '');
      const win = DELIVERY_TIME_WINDOWS.find((w) => w.id === winId);
      if (!win) return null;
      return {
        mode,
        slotId: selectedSlotId,
        dayLabel: tomorrowLabel,
        windowLabel: win.label,
        slotLabel: `${modePrefix} • ${tomorrowLabel}, ${win.label}`,
        isExpress: false,
      };
    }

    return null;
  };

  const selectedPayload = buildSelectedPayload();

  const handleConfirm = () => {
    if (!selectedPayload) return;
    onConfirmSlot(selectedPayload);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-slot-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl border border-[#E5EFE8] max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (mobile) */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-stone-300" />
        </div>

        {/* Top Segmented Toggle: Home Delivery vs Pickup From Store */}
        <div className="px-4 pt-3 pb-3 border-b border-stone-100 bg-gradient-to-b from-[#E8F8EE]/60 to-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F2] rounded-xl flex-1">
              <button
                type="button"
                id="slot-mode-home-delivery"
                onClick={() => setMode('delivery')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-heading font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'delivery'
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Truck className="w-3.5 h-3.5 text-[#0E7A35]" />
                <span>Home Delivery</span>
              </button>
              <button
                type="button"
                id="slot-mode-store-pickup"
                onClick={() => setMode('pickup')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-heading font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'pickup'
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-[#0E7A35]" />
                <span>Pickup From Store</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full text-stone-500 hover:text-stone-900 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Close delivery slot picker"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Header row: Select a slot + Delivery fee status */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h3
              id="delivery-slot-modal-title"
              className="font-heading font-bold text-base text-[#111827] tracking-tight"
            >
              Select a slot
            </h3>

            <div className="text-xs font-bold tabular-nums flex items-center gap-1.5 min-w-0">
              <span className="text-stone-500 font-medium truncate max-w-[140px]">
                {mode === 'pickup' ? 'Pickup:' : `${areaLabel}:`}
              </span>
              {mode === 'pickup' ? (
                <>
                  <span className="text-stone-400 line-through shrink-0">
                    ₹{baseFee.toFixed(2)}
                  </span>
                  <span className="text-[#0E7A35] font-extrabold shrink-0">FREE</span>
                </>
              ) : isParchiOrder ? (
                <span className="text-[#111827] font-extrabold shrink-0">
                  {freeThreshold
                    ? `₹${baseFee} (₹${freeThreshold}+ FREE)`
                    : `₹${baseFee}`}
                </span>
              ) : isFreeEligible ? (
                <>
                  <span className="text-stone-400 line-through shrink-0">
                    ₹{baseFee.toFixed(2)}
                  </span>
                  <span className="text-[#0E7A35] font-extrabold shrink-0">FREE</span>
                </>
              ) : (
                <span className="text-[#111827] font-extrabold shrink-0">
                  ₹{baseFee.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          {/* Store Pickup Address Badge */}
          {mode === 'pickup' && (
            <div className="px-3 py-2 rounded-xl bg-[#ECF9F1] border border-[#CBEAD7] text-xs text-[#0B5D28] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#0E7A35] shrink-0" />
              <span className="font-semibold">
                Chaurasia Kirana Store: बस स्टैंड, बैढ़न
              </span>
            </div>
          )}
        </div>

        {/* Scrollable Slots Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Today's Upcoming Slots (Strict 1-Hour Advance Lead-Time Filter) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <Calendar className="w-3.5 h-3.5 text-[#0E7A35]" />
                <span>{todayLabel}</span>
              </div>
              <span className="text-[11px] font-medium text-stone-500 tabular-nums">
                {todayUpcomingSlots.length}{' '}
                {todayUpcomingSlots.length === 1 ? 'slot' : 'slots'} left
              </span>
            </div>

            {todayUpcomingSlots.length === 0 ? (
              <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E4ECE7] text-xs font-medium text-stone-600 text-center">
                No slots left for today — tomorrow morning slots are ready below
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {todayUpcomingSlots.map((win) => {
                  const slotKey = `today-${win.id}`;
                  const isSelected = selectedSlotId === slotKey;
                  return (
                    <button
                      key={slotKey}
                      type="button"
                      onClick={() => setSelectedSlotId(slotKey)}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-h-[44px] ${
                        isSelected
                          ? 'border-[#0E7A35] bg-[#ECF9F1] text-[#0B5D28] font-bold ring-1 ring-[#0E7A35]/40'
                          : 'border-stone-200 bg-white hover:border-[#B9DEC7] text-stone-800'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-[11.5px] sm:text-xs font-semibold whitespace-nowrap tabular-nums">
                        <Clock
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelected ? 'text-[#0E7A35]' : 'text-stone-400'
                          }`}
                        />
                        {win.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'border-[#0E7A35] bg-[#0E7A35] text-white'
                            : 'border-stone-300'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tomorrow's Full-Day Slots */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <Calendar className="w-3.5 h-3.5 text-stone-600" />
                <span>{tomorrowLabel}</span>
              </div>
              <span className="text-[11px] font-medium text-stone-500">All day available</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {allTomorrowSlots.map((win) => {
                const slotKey = `tomorrow-${win.id}`;
                const isSelected = selectedSlotId === slotKey;
                return (
                  <button
                    key={slotKey}
                    type="button"
                    onClick={() => setSelectedSlotId(slotKey)}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-h-[44px] ${
                      isSelected
                        ? 'border-[#0E7A35] bg-[#ECF9F1] text-[#0B5D28] font-bold ring-1 ring-[#0E7A35]/40'
                        : 'border-stone-200 bg-white hover:border-[#B9DEC7] text-stone-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-[11.5px] sm:text-xs font-semibold whitespace-nowrap tabular-nums">
                      <Clock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[#0E7A35]' : 'text-stone-400'
                        }`}
                      />
                      {win.label}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[#0E7A35] bg-[#0E7A35] text-white'
                          : 'border-stone-300'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Confirm Footer */}
        <div className="px-4 py-3.5 bg-white border-t border-stone-100 space-y-2">
          {selectedPayload ? (
            <p className="text-[11px] text-[#0E7A35] font-semibold text-center truncate">
              Selected: {selectedPayload.slotLabel}
            </p>
          ) : (
            <p className="text-[11px] text-stone-500 text-center">
              Tap any time slot above to activate confirmation
            </p>
          )}
          <button
            type="button"
            id="confirm-delivery-slot-btn"
            disabled={!selectedPayload}
            onClick={handleConfirm}
            className="w-full py-3.5 px-4 rounded-full bg-[#0E7A35] hover:bg-[#0B662B] disabled:bg-stone-200 disabled:text-stone-500 text-white font-heading font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm disabled:shadow-none transition-all cursor-pointer disabled:cursor-not-allowed active:scale-[0.99]"
          >
            <span>Confirm Delivery Slot</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
