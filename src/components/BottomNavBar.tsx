import React from 'react';
import {
  Home,
  LayoutGrid,
  Camera,
  RotateCcw,
  ArrowRight,
  ChevronUp,
  Tag,
} from 'lucide-react';
import { CartItem } from '../types';
import { calculateCartFinancials } from '../utils/rewardsEngine';
import { DeliveryZone } from '../services/deliveryZonesService';
import { DeliveryMode } from './DeliverySlotModal';

interface BottomNavBarProps {
  currentCategory: string;
  isSearching: boolean;
  cartItemCount: number;
  cartTotalAmount: number;
  cartItems?: CartItem[];
  onGoHome: () => void;
  onOrderAgain: () => void;
  onOpenCategories: () => void;
  onOpenParchi: () => void;
  onOpenCart: () => void;
  onOpenOffers?: () => void;
  selectedDeliveryZone?: DeliveryZone | null;
  deliveryMode?: DeliveryMode;
  appliedCouponCode?: string | null;
  isOrderAgainActive?: boolean;
  isCategoriesActive?: boolean;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentCategory,
  isSearching,
  cartItemCount,
  cartItems = [],
  onGoHome,
  onOrderAgain,
  onOpenCategories,
  onOpenParchi,
  onOpenCart,
  onOpenOffers,
  selectedDeliveryZone,
  deliveryMode = 'delivery',
  appliedCouponCode = null,
  isOrderAgainActive = false,
  isCategoriesActive: propIsCategoriesActive,
}) => {
  const isCategoriesActive =
    propIsCategoriesActive !== undefined
      ? propIsCategoriesActive
      : currentCategory !== 'All' && !isSearching && !isOrderAgainActive;
  const isHomeActive =
    !isCategoriesActive && currentCategory === 'All' && !isSearching && !isOrderAgainActive;

  const financials = React.useMemo(
    () =>
      calculateCartFinancials(cartItems, {
        deliveryZone: selectedDeliveryZone || undefined,
        deliveryMode: deliveryMode === 'pickup' ? 'pickup' : 'delivery',
        couponCode: appliedCouponCode,
      }),
    [cartItems, selectedDeliveryZone, deliveryMode, appliedCouponCode]
  );

  const freeThreshold = financials.freeDeliveryThreshold;
  const amountNeeded = Math.max(0, Math.ceil(financials.amountNeededForNext));
  const hasFreeRule = freeThreshold !== null && freeThreshold > 0;
  const isPickup = deliveryMode === 'pickup';
  const progressPercent = isPickup
    ? 100
    : hasFreeRule
    ? financials.progressPercent
    : cartItemCount > 0
    ? 100
    : 0;

  let progressMessage: string;
  if (isPickup) {
    progressMessage = '🏪 Store Pickup — FREE delivery';
  } else if (hasFreeRule) {
    if (financials.subtotal >= freeThreshold!) {
      progressMessage = '🎉 You unlocked FREE delivery!';
    } else if (financials.subtotal > 0) {
      progressMessage = `🛵 Shop for ₹${amountNeeded} more to get FREE delivery`;
    } else {
      progressMessage = `🛵 Shop for ₹${freeThreshold} to get FREE delivery`;
    }
  } else {
    progressMessage = `🛵 ${financials.selectedAreaName} delivery fee: ₹${financials.baseDeliveryFee}`;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
      {/* Sticky Bottom Free-Delivery Progress, View Cart & OFFERS Bar */}
      <div className="w-full bg-white/98 backdrop-blur-md border-t border-[#DFECE4] shadow-[0_-4px_18px_rgba(15,40,25,0.08)] pointer-events-auto">
        {/* Thin Mint-to-Emerald Progress Strip */}
        {hasFreeRule && !isPickup && (
          <div className="w-full h-1 bg-[#E8F4EC] overflow-hidden">
            <div
              className="h-full bg-[#0E7A35] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}

        <div className="max-w-5xl mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
          {/* Left: Dynamic Free-Delivery Status */}
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] sm:text-xs font-semibold text-[#111827] truncate leading-tight">
              {progressMessage}
            </p>
            {cartItemCount > 0 && (
              <p className="text-[10.5px] text-[#0E7A35] font-medium truncate mt-0.5 tabular-nums">
                {financials.isFreeDelivery
                  ? 'Delivery FREE'
                  : `Delivery ₹${financials.deliveryCharge}`}
                {financials.totalSavings > 0 ? ` · Saved ₹${Math.round(financials.totalSavings)}` : ''}
              </p>
            )}
          </div>

          {/* Right: View Cart Summary (when items > 0) + OFFERS ^ Button */}
          <div className="flex items-center gap-1.5 shrink-0">
            {cartItemCount > 0 && (
              <button
                type="button"
                id="floating-cart-pill-btn"
                onClick={onOpenCart}
                className="h-8 px-3 rounded-full bg-[#0E7A35] hover:bg-[#0B662B] active:scale-95 text-white text-[11.5px] font-heading font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap tabular-nums"
              >
                <span>
                  {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'} | ₹
                  {Math.round(financials.totalPayable)}
                </span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            )}

            {onOpenOffers && (
              <button
                type="button"
                id="sticky-offers-btn"
                onClick={onOpenOffers}
                className="h-8 px-2.5 sm:px-3 rounded-full bg-[#E8F8EE] hover:bg-[#D7F2E2] active:scale-95 text-[#0E7A35] border border-[#BDE5CC] text-[11px] font-heading font-extrabold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
                aria-label="Open Offers and Delivery Rules"
              >
                <Tag className="w-3 h-3 stroke-[2.5]" />
                <span>OFFERS</span>
                <ChevronUp className="w-3.5 h-3.5 stroke-[2.6]" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Clean 4-Tab Bottom Navigation */}
      <nav
        aria-label="Bottom Navigation"
        className="w-full bg-white border-t border-stone-200/80 pointer-events-auto"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 items-center h-14 px-1">
          {/* 1. Home */}
          <button
            type="button"
            id="nav-tab-home"
            onClick={onGoHome}
            className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
              isHomeActive ? 'text-[#0E7A35]' : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <Home className={`w-[19px] h-[19px] ${isHomeActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
            <span className={`text-[10.5px] leading-none ${isHomeActive ? 'font-bold' : 'font-medium'}`}>
              Home
            </span>
          </button>

          {/* 2. Order Again */}
          <button
            type="button"
            id="nav-tab-order-again"
            onClick={onOrderAgain}
            className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
              isOrderAgainActive ? 'text-[#0E7A35]' : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <RotateCcw
              className={`w-[19px] h-[19px] ${isOrderAgainActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
            />
            <span
              className={`text-[10.5px] leading-none whitespace-nowrap ${
                isOrderAgainActive ? 'font-bold' : 'font-medium'
              }`}
            >
              Order Again
            </span>
          </button>

          {/* 3. Categories */}
          <button
            type="button"
            id="nav-tab-categories"
            onClick={onOpenCategories}
            className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors cursor-pointer ${
              isCategoriesActive ? 'text-[#0E7A35]' : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <LayoutGrid
              className={`w-[19px] h-[19px] ${isCategoriesActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
            />
            <span
              className={`text-[10.5px] leading-none ${
                isCategoriesActive ? 'font-bold' : 'font-medium'
              }`}
            >
              Categories
            </span>
          </button>

          {/* 4. Parchi */}
          <button
            type="button"
            id="nav-tab-parchi"
            onClick={onOpenParchi}
            className="flex flex-col items-center justify-center h-full gap-0.5 text-[#6B7280] hover:text-[#0E7A35] transition-colors cursor-pointer"
          >
            <Camera className="w-[19px] h-[19px] stroke-[2]" />
            <span className="text-[10.5px] leading-none font-medium">Parchi</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
