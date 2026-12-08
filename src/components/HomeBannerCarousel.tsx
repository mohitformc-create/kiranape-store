import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ShoppingBag,
  Plus,
  Minus,
} from 'lucide-react';
import { PromoBanner, Product } from '../types';
import { DEFAULT_BANNERS, CUSTOM_PARCHI_BANNER } from '../data/initialProducts';
import { SPECIAL_DEAL_PRODUCTS, STAYFREE_REWARD_PRODUCT_ID } from '../data/specialDealsCatalog';

interface HomeBannerCarouselProps {
  banners?: PromoBanner[];
  products?: Product[];
  cartQuantities?: Record<string, number>;
  onAddToCart?: (product: Product) => void;
  onUpdateQuantity?: (itemKey: string, qty: number) => void;
  onClaimStayfreeDeal?: () => void;
  onFilterParleBiscuits?: () => void;
  onOpenParchi?: () => void;
  onOpenParchiUpload?: () => void;
  onOpenDigitalParchi?: () => void;
  onShopGrocery?: () => void;
  onSelectCategory?: (categoryName: string) => void;
  onSelectProduct?: (product: Product) => void;
  whatsappNumber?: string;
}

const SOFT_FRESH_PALETTES = [
  'from-[#0D6E3D] via-[#12834A] to-[#1A9B5B]',
  'from-[#1B4D3E] via-[#226450] to-[#2C7D64]',
  'from-[#9A4A10] via-[#B85B16] to-[#CF6F23]',
  'from-[#1E3A5F] via-[#274B7A] to-[#325E96]',
];

export const HomeBannerCarousel: React.FC<HomeBannerCarouselProps> = ({
  banners,
  products = [],
  cartQuantities = {},
  onAddToCart,
  onUpdateQuantity,
  onClaimStayfreeDeal,
  onFilterParleBiscuits,
  onOpenParchi,
  onOpenParchiUpload,
  onOpenDigitalParchi,
  onShopGrocery,
  onSelectCategory,
  onSelectProduct,
  whatsappNumber = '9424316081',
}) => {
  const activeBanners = useMemo(() => {
    const raw = banners && banners.length > 0 ? banners : DEFAULT_BANNERS;
    const filtered = raw.filter(
      (b) =>
        b.isActive !== false &&
        b.id !== 'banner-stayfree-xl' &&
        !b.title?.toLowerCase().includes('stayfree')
    );
    const hasCustomParchiSlide = filtered.some(
      (b) => b.id === CUSTOM_PARCHI_BANNER.id || b.title === CUSTOM_PARCHI_BANNER.title
    );
    return hasCustomParchiSlide ? filtered : [CUSTOM_PARCHI_BANNER, ...filtered];
  }, [banners]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSlides = activeBanners.length;

  const scrollToSlide = useCallback(
    (index: number) => {
      const container = scrollContainerRef.current;
      if (!container || totalSlides === 0) return;
      const clamped = ((index % totalSlides) + totalSlides) % totalSlides;
      const cards = container.querySelectorAll<HTMLElement>('[data-hero-slide="true"]');
      const targetCard = cards[clamped];
      if (!targetCard) return;

      isProgrammaticScrollRef.current = true;
      setCurrentIndex(clamped);

      const containerLeft = container.getBoundingClientRect().left;
      const cardLeft = targetCard.getBoundingClientRect().left;
      const targetScrollLeft = container.scrollLeft + (cardLeft - containerLeft) - 12;

      container.scrollTo({
        left: Math.max(0, targetScrollLeft),
        behavior: 'smooth',
      });

      if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
      scrollEndTimerRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 450);
    },
    [totalSlides]
  );

  const nextSlide = useCallback(() => {
    scrollToSlide((currentIndex + 1) % totalSlides);
  }, [currentIndex, totalSlides, scrollToSlide]);

  const prevSlide = useCallback(() => {
    scrollToSlide((currentIndex - 1 + totalSlides) % totalSlides);
  }, [currentIndex, totalSlides, scrollToSlide]);

  // Smooth auto-scroll (pauses while hovering, touching, or interacting)
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;

    autoPlayTimerRef.current = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        const container = scrollContainerRef.current;
        if (container) {
          const cards = container.querySelectorAll<HTMLElement>('[data-hero-slide="true"]');
          const targetCard = cards[next];
          if (targetCard) {
            isProgrammaticScrollRef.current = true;
            const containerLeft = container.getBoundingClientRect().left;
            const cardLeft = targetCard.getBoundingClientRect().left;
            container.scrollTo({
              left: Math.max(0, container.scrollLeft + (cardLeft - containerLeft) - 12),
              behavior: 'smooth',
            });
            if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
            scrollEndTimerRef.current = setTimeout(() => {
              isProgrammaticScrollRef.current = false;
            }, 450);
          }
        }
        return next;
      });
    }, 3800);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [isPaused, totalSlides]);

  // Sync active dot index when user swipes manually
  const handleManualScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const cards: HTMLElement[] = Array.from(
      container.querySelectorAll('[data-hero-slide="true"]')
    ) as HTMLElement[];
    if (cards.length === 0) return;

    const containerRect = container.getBoundingClientRect();
    let closestIdx = 0;
    let closestDist = Infinity;

    cards.forEach((card, idx) => {
      const dist = Math.abs(card.getBoundingClientRect().left - (containerRect.left + 12));
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== currentIndex) {
      setCurrentIndex(closestIdx);
    }
  };

  const getLinkedProduct = (banner: PromoBanner): Product | undefined => {
    if (banner.productId) {
      const found = products.find((p) => p.id === banner.productId);
      if (found) return found;
      return SPECIAL_DEAL_PRODUCTS.find((p) => p.id === banner.productId);
    }
    if (banner.id === 'banner-stayfree-xl' || banner.actionType === 'stayfree_deal') {
      const found = products.find((p) => p.id === STAYFREE_REWARD_PRODUCT_ID);
      if (found) return found;
      return SPECIAL_DEAL_PRODUCTS.find((p) => p.id === STAYFREE_REWARD_PRODUCT_ID);
    }
    return undefined;
  };

  const handleBannerAction = (banner: PromoBanner, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (banner.targetType === 'product' || banner.productId) {
      const prod = getLinkedProduct(banner);
      if (prod) {
        if (onSelectProduct) {
          onSelectProduct(prod);
        } else if (onSelectCategory && prod.category) {
          onSelectCategory(prod.category);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
    }

    if (banner.actionType === 'shop_now' || banner.id === 'banner-festive-dhamaka') {
      if (onSelectCategory) {
        onSelectCategory('All');
        setTimeout(() => {
          const el =
            document.getElementById('best-deals-section') ||
            document.getElementById('daily-essentials-section') ||
            document.getElementById('category-grid-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    } else if (banner.actionType === 'stayfree_deal' || banner.id === 'banner-stayfree-xl') {
      if (onClaimStayfreeDeal) {
        onClaimStayfreeDeal();
      } else if (onSelectCategory) {
        onSelectCategory('Personal Care');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (banner.actionType === 'parle_deal' || banner.id === 'banner-parle-50off') {
      if (onFilterParleBiscuits) onFilterParleBiscuits();
    } else if (banner.actionType === 'free_delivery' || banner.id === 'banner-free-delivery') {
      if (onShopGrocery) {
        onShopGrocery();
      } else if (onSelectCategory) {
        onSelectCategory('All');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (
      banner.targetType === 'parchi' ||
      banner.actionType === 'parchi' ||
      banner.id === 'banner-parchi-upload' ||
      banner.id === 'banner-custom-parchi-request'
    ) {
      if (onOpenDigitalParchi) {
        onOpenDigitalParchi();
      } else if (onOpenParchiUpload) {
        onOpenParchiUpload();
      } else if (onOpenParchi) {
        onOpenParchi();
      }
    } else if (
      banner.targetType === 'whatsapp' ||
      banner.actionType === 'whatsapp' ||
      banner.id === 'banner-stationery-whatsapp'
    ) {
      const cleanPhone = whatsappNumber.replace(/\D/g, '').slice(-10);
      const text = encodeURIComponent(
        'Namaste Kiranape! Mujhe grocery aur household items order karne hain. Kripya details confirm karein.'
      );
      window.open(`https://wa.me/91${cleanPhone}?text=${text}`, '_blank');
    } else if (banner.targetType === 'category' || banner.linkCategory) {
      if (onSelectCategory) {
        onSelectCategory(banner.linkCategory || 'All');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (onShopGrocery) {
        onShopGrocery();
      }
    }
  };

  if (totalSlides === 0) return null;

  return (
    <section
      className="relative w-full select-none pt-1 pb-1"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setTimeout(() => setIsPaused(false), 1200)}
      aria-label="Featured Store Offers"
    >
      {/* Peek-Next-Slide Swipeable Card Track */}
      <div className="relative">
        <div
          ref={scrollContainerRef}
          onScroll={handleManualScroll}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth px-3 sm:px-3"
        >
          {activeBanners.map((banner, index) => {
            const gradientClass =
              banner.gradient || SOFT_FRESH_PALETTES[index % SOFT_FRESH_PALETTES.length];
            const linkedProduct = getLinkedProduct(banner);
            const showDirectAdd = Boolean(
              (banner.showDirectAdd || banner.id === 'banner-stayfree-xl') && linkedProduct
            );
            const qtyInCart = linkedProduct ? cartQuantities[linkedProduct.id] || 0 : 0;

            return (
              <div
                key={banner.id || index}
                data-hero-slide="true"
                onClick={() => handleBannerAction(banner)}
                className={`w-[88%] sm:w-[82%] md:w-[76%] lg:w-[68%] flex-shrink-0 snap-start rounded-[20px] bg-gradient-to-br ${gradientClass} text-white relative overflow-hidden cursor-pointer shadow-[0_6px_22px_rgba(15,40,25,0.10)] border border-black/[0.05] transition-transform duration-200`}
              >
                {/* Soft subtle lighting highlights */}
                <div className="absolute -top-14 -right-12 w-44 h-44 rounded-full bg-white/12 blur-2xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-black/10 blur-xl pointer-events-none" />

                <div className="relative px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-3.5 min-h-[164px] sm:min-h-[186px]">
                  {/* Left: Crisp Non-Cropped Copy & CTA */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5 z-10">
                    <div>
                      {banner.badge && (
                        <p className="text-[11px] font-semibold tracking-wide text-white/90 uppercase mb-1 truncate">
                          {banner.badge}
                        </p>
                      )}

                      <h2 className="font-heading font-extrabold text-[17px] sm:text-xl md:text-2xl text-white leading-snug tracking-tight">
                        {banner.title}
                      </h2>

                      {banner.subtitle && (
                        <p className="text-xs sm:text-[13px] text-white/90 font-normal leading-relaxed mt-1.5 max-w-md">
                          {banner.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="pt-1 flex items-center gap-2">
                      {showDirectAdd && linkedProduct ? (
                        qtyInCart === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPaused(true);
                              if (onAddToCart) onAddToCart(linkedProduct);
                              setTimeout(() => setIsPaused(false), 2000);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#111827] text-xs font-heading font-extrabold shadow-xs active:scale-95 transition-all cursor-pointer"
                            aria-label={`Add ${linkedProduct.name} to cart`}
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Add to Cart</span>
                          </button>
                        ) : (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center bg-[#FFD814] text-[#111827] rounded-full p-0.5 shadow-xs"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsPaused(true);
                                if (onUpdateQuantity) onUpdateQuantity(linkedProduct.id, qtyInCart - 1);
                                setTimeout(() => setIsPaused(false), 2000);
                              }}
                              className="w-7 h-7 flex items-center justify-center hover:bg-black/10 rounded-full active:scale-90 transition-transform cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                            <span className="w-7 text-center font-heading font-black text-xs tabular-nums">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsPaused(true);
                                if (onUpdateQuantity) onUpdateQuantity(linkedProduct.id, qtyInCart + 1);
                                setTimeout(() => setIsPaused(false), 2000);
                              }}
                              className="w-7 h-7 flex items-center justify-center hover:bg-black/10 rounded-full active:scale-90 transition-transform cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          </div>
                        )
                      ) : (() => {
                        const rawLabel = banner.buttonText || 'Shop Now';
                        const hasArrow = rawLabel.includes('→') || rawLabel.includes('➔');
                        return (
                          <button
                            type="button"
                            onClick={(e) => handleBannerAction(banner, e)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#FFFDF5] text-[#111827] text-xs font-heading font-bold shadow-xs active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                          >
                            <span>{rawLabel}</span>
                            {!hasArrow && <ArrowRight className="w-3.5 h-3.5 stroke-[2.4]" />}
                          </button>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right: Clean Non-Cropped Product / Promo Visual Frame */}
                  <div className="flex-shrink-0 w-24 h-24 sm:w-32 sm:h-32 rounded-[16px] bg-white/15 backdrop-blur-[2px] border border-white/25 p-2 flex items-center justify-center overflow-hidden z-10">
                    {banner.imageUrl ? (
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain drop-shadow-sm rounded-xl"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <ShoppingBag className="w-10 h-10 text-white/85" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Subtle Desktop Arrows */}
        {totalSlides > 1 && (
          <div className="hidden md:flex items-center justify-between absolute inset-y-0 inset-x-1 pointer-events-none z-20">
            <button
              type="button"
              onClick={prevSlide}
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-md border border-stone-200/80 flex items-center justify-center pointer-events-auto cursor-pointer active:scale-90 transition-all"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-800 shadow-md border border-stone-200/80 flex items-center justify-center pointer-events-auto cursor-pointer active:scale-90 transition-all"
              aria-label="Next slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Clean Centered Pagination Dots Underneath */}
      {totalSlides > 1 && (
        <div
          className="mt-2.5 flex items-center justify-center gap-1.5"
          role="tablist"
          aria-label="Banner slides"
        >
          {activeBanners.map((b, idx) => {
            const isActive = idx === currentIndex;
            return (
              <button
                key={b.id || idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => scrollToSlide(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'w-5 bg-[#0E7A35]'
                    : 'w-1.5 bg-stone-300 hover:bg-stone-400'
                }`}
                aria-label={`Slide ${idx + 1}`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};
