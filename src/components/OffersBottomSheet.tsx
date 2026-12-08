import React, { useState } from 'react';
import { X, Tag, Check, Truck, Info, Sparkles } from 'lucide-react';
import { STORE_COUPONS, calculateCouponEligibility, evaluateCoupon } from '../utils/coupons';
import { DeliveryZone, getActiveDeliveryZones } from '../services/deliveryZonesService';
import { CartItem } from '../types';

interface OffersBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  appliedCouponCode: string | null;
  onApplyCoupon: (code: string | null) => void;
  deliveryZones: DeliveryZone[];
  selectedAreaName: string;
  onSelectArea?: (zone: DeliveryZone) => void;
  onOpenCart?: () => void;
}

export const OffersBottomSheet: React.FC<OffersBottomSheetProps> = ({
  isOpen,
  onClose,
  cartItems,
  appliedCouponCode,
  onApplyCoupon,
  deliveryZones,
  selectedAreaName,
  onSelectArea,
  onOpenCart,
}) => {
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  if (!isOpen) return null;

  const eligibility = calculateCouponEligibility(cartItems);
  const activeZones = getActiveDeliveryZones(deliveryZones);
  const normalizedSelected = selectedAreaName.trim().toLowerCase();

  const handleCouponAction = (code: string) => {
    if (appliedCouponCode?.toUpperCase() === code.toUpperCase()) {
      onApplyCoupon(null);
      setFeedback({ type: 'info', text: `Coupon ${code} removed.` });
      return;
    }

    const result = evaluateCoupon(code, eligibility.eligibleNonOilTotal, {
      totalCartValue: eligibility.totalCartValue,
      edibleOilTotal: eligibility.edibleOilTotal,
    });

    if (result.valid) {
      onApplyCoupon(result.code);
      setFeedback({ type: 'success', text: result.message });
    } else {
      setFeedback({ type: 'info', text: result.message });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Store Offers & Delivery Rules"
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl border border-[#E5EFE8] overflow-hidden animate-in slide-in-from-bottom-6 duration-200 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-stone-200" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-stone-100 bg-gradient-to-b from-[#E8F8EE] to-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0E7A35] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-[#111827] leading-tight">
                Offers & Free Delivery
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Active store coupons & area delivery rates
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Close offers"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
          {/* Feedback toast inside sheet */}
          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-2xl text-xs font-semibold flex items-start gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-[#ECF9F1] border-[#BDE5CC] text-[#0B662B]'
                  : 'bg-[#FFF9E6] border-[#F4E4B0] text-[#7A5200]'
              }`}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{feedback.text}</span>
            </div>
          )}

          {/* Section 1: Active Store Coupons */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="font-heading font-bold text-sm text-[#111827] flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#0E7A35]" />
                <span>Store Coupons</span>
              </h4>
              <span className="text-[11px] text-stone-500 font-medium tabular-nums">
                Eligible cart: ₹{eligibility.eligibleNonOilTotal}
              </span>
            </div>

            <div className="space-y-2.5">
              {STORE_COUPONS.map((coupon) => {
                const isApplied =
                  appliedCouponCode?.toUpperCase() === coupon.code.toUpperCase();
                const isEligible = eligibility.eligibleNonOilTotal >= coupon.minOrder;
                const shortfall = Math.max(
                  0,
                  Math.ceil(coupon.minOrder - eligibility.eligibleNonOilTotal)
                );

                return (
                  <div
                    key={coupon.code}
                    className={`rounded-[16px] p-3.5 border transition-all ${
                      isApplied
                        ? 'bg-[#ECF9F1] border-[#0E7A35]'
                        : 'bg-[#FAFCFB] border-[#E4ECE7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-extrabold text-xs tracking-wide px-2 py-0.5 rounded-md bg-white border border-dashed border-[#0E7A35]/60 text-[#0E7A35]">
                            {coupon.code}
                          </span>
                          <span className="text-[11px] font-semibold text-stone-500">
                            {coupon.tag} · Min ₹{coupon.minOrder}
                          </span>
                        </div>
                        <p className="font-heading font-bold text-sm text-[#111827] mt-1.5">
                          {coupon.title}
                        </p>
                        <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
                          {coupon.description}
                        </p>
                        {!isEligible && !isApplied && (
                          <p className="text-[11px] text-amber-700 font-semibold mt-1">
                            Add ₹{shortfall} more non-oil groceries to unlock
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCouponAction(coupon.code)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-95 ${
                          isApplied
                            ? 'bg-[#0E7A35] text-white'
                            : isEligible
                            ? 'bg-[#FFD814] hover:bg-[#F7CA00] text-[#111827] border border-[#E6C200]'
                            : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200'
                        }`}
                      >
                        {isApplied ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                            Applied
                          </span>
                        ) : (
                          'Apply'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-stone-500 mt-2 leading-relaxed">
              Note: Coupons apply on grocery items excluding edible/cooking oils.
            </p>
          </div>

          {/* Section 2: Area-Wise Free Delivery Rules */}
          <div className="pt-1 border-t border-stone-100">
            <div className="flex items-center justify-between mb-2.5 pt-2">
              <h4 className="font-heading font-bold text-sm text-[#111827] flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#0E7A35]" />
                <span>Area-Wise Delivery Charges</span>
              </h4>
              <span className="text-[11px] text-stone-500">Tap to switch area</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeZones.map((zone) => {
                const isSelected = zone.name.trim().toLowerCase() === normalizedSelected;
                const hasFree =
                  zone.freeDeliveryAbove !== null && Number(zone.freeDeliveryAbove) > 0;

                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => {
                      if (onSelectArea) {
                        onSelectArea(zone);
                        setFeedback({
                          type: 'success',
                          text: `Delivery area updated to ${zone.name}`,
                        });
                      }
                    }}
                    className={`text-left p-3 rounded-[14px] border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#ECF9F1] border-[#0E7A35]'
                        : 'bg-white hover:bg-[#F7FAF8] border-stone-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[#111827] truncate">
                        {zone.name}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-bold text-[#0E7A35] shrink-0">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] mt-1 text-stone-600 tabular-nums">
                      {hasFree ? (
                        <>
                          <span className="font-bold text-[#0E7A35]">
                            FREE on ₹{zone.freeDeliveryAbove}+
                          </span>{' '}
                          · ₹{zone.baseCharge} below
                        </>
                      ) : (
                        <span>Standard charge: ₹{zone.baseCharge}</span>
                      )}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        {cartItems.length > 0 && onOpenCart && (
          <div className="p-3.5 border-t border-stone-100 bg-white">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCart();
              }}
              className="w-full py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#111827] font-heading font-bold text-sm transition-colors cursor-pointer"
            >
              Go to Cart & Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
