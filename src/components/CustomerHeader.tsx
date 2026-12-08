import React from 'react';
import {
  MapPin,
  ChevronDown,
  ShoppingCart,
  User,
  ShieldCheck,
} from 'lucide-react';
import { Product, ProductCategory, AppUser, StoreSettings, CustomCategory } from '../types';
import { SearchBar } from './SearchBar';
import { NimbuMirchiCharm } from './NimbuMirchiCharm';

interface CustomerHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  totalCartItems: number;
  cartTotalAmount: number;
  onOpenCart: () => void;
  onOpenAdminPin?: () => void;
  onSecretAdminTrigger?: () => void;
  currentUser?: AppUser | null;
  onOpenAuth?: (tab?: 'customer' | 'admin') => void;
  onLogout?: () => void;
  onOpenTracker?: () => void;
  hasActiveOrders?: boolean;
  storeSettings?: StoreSettings;
  categories?: CustomCategory[];
  products?: Product[];
  selectedDepartment?: 'grocery' | 'stationery';
  onSelectDepartment?: (dept: 'grocery' | 'stationery') => void;
  onOpenParchiModal?: () => void;
  onOpenVoiceModal?: () => void;
  onOpenDigitalParchiModal?: () => void;
  onOpenLaunchPoster?: () => void;
  selectedAreaName?: string;
  onOpenAreaSelector?: () => void;
  isAdminAuthenticated?: boolean;
  onOpenAdminPortal?: () => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  searchQuery,
  onSearchChange,
  onSelectCategory,
  totalCartItems,
  onOpenCart,
  onSecretAdminTrigger,
  currentUser,
  onOpenAuth,
  selectedAreaName = 'बैढ़न (Waidhan)',
  onOpenAreaSelector,
  isAdminAuthenticated = false,
  onOpenAdminPortal,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-gradient-to-b from-[#E8F8EE] via-[#F3FCF6] to-[#FFFFFF] border-b border-[#E5F0E9]/80">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-2.5 pb-3 space-y-2.5">
        {/* Row 1: Centered Kiranapė Brand Logo with clean utility icons */}
        <div className="relative flex items-center justify-between h-10">
          {/* Left Utility Slot: Subtle Nimbu-Mirchi + Admin button when unlocked */}
          <div className="flex items-center gap-1.5 min-w-[76px]">
            <NimbuMirchiCharm className="flex-shrink-0 scale-90 origin-left" />
            {isAdminAuthenticated && onOpenAdminPortal && (
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="w-9 h-9 rounded-full bg-[#0E7A35] text-white flex items-center justify-center shadow-xs hover:bg-[#0B662B] active:scale-95 transition-all cursor-pointer"
                title="Open Admin Dashboard"
                aria-label="Open Admin Dashboard"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Center: Clean Centered Kiranapė Brand Mark */}
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2 cursor-pointer group focus:outline-none"
            aria-label="Kiranapė Home"
          >
            <img
              src="/logo.png"
              alt="Kiranapė"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-contain shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <span className="font-heading font-extrabold text-[20px] sm:text-[22px] text-[#0E7A35] tracking-tight whitespace-nowrap leading-none">
              Kiranapė
            </span>
          </button>

          {/* Right Utility Slot: Profile & Cart */}
          <div className="flex items-center justify-end gap-1.5 min-w-[76px]">
            {onOpenAuth && (
              <button
                type="button"
                onClick={() => onOpenAuth('customer')}
                className="w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#DCEAE1] text-[#1F2937] flex items-center justify-center shadow-2xs active:scale-95 transition-all cursor-pointer"
                title={currentUser ? currentUser.displayName : 'Sign In / Profile'}
                aria-label={currentUser ? `Account: ${currentUser.displayName}` : 'Account'}
              >
                {currentUser?.displayName ? (
                  <span className="text-xs font-extrabold text-[#0E7A35] uppercase">
                    {currentUser.displayName.charAt(0)}
                  </span>
                ) : (
                  <User className="w-4 h-4 stroke-[2.2]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="relative w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#DCEAE1] text-[#1F2937] flex items-center justify-center shadow-2xs active:scale-95 transition-all cursor-pointer"
              title="View Cart"
              aria-label={`View Cart (${totalCartItems} items)`}
            >
              <ShoppingCart className="w-4 h-4 stroke-[2.2]" />
              {totalCartItems > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0E7A35] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none shadow-xs">
                  {totalCartItems > 99 ? '99+' : totalCartItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Soft Warm-Yellow Delivery Area Bar (#FFF3B0) */}
        <button
          type="button"
          id="header-delivery-area-bar"
          onClick={onOpenAreaSelector}
          className="w-full h-9 px-3.5 rounded-full bg-[#FFF3B0] hover:bg-[#FFEC94] border border-[#F3DF82]/80 text-[#3D2E00] flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-[0.995]"
          aria-label={`Deliver to ${selectedAreaName}. Tap to change delivery area`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#8A5A00] shrink-0 stroke-[2.4]" />
            <span className="text-xs font-medium text-[#5C4300] whitespace-nowrap">
              Deliver to
            </span>
            <span className="text-xs font-bold text-[#1F1800] truncate">
              {selectedAreaName}
            </span>
          </div>
          <ChevronDown className="w-4 h-4 text-[#735300] shrink-0 stroke-[2.3]" />
        </button>

        {/* Row 3: Clean White Rounded Search Bar with Animated Rotating Placeholder */}
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onSecretAdminTrigger={onSecretAdminTrigger}
          className="w-full"
        />
      </div>
    </header>
  );
};
