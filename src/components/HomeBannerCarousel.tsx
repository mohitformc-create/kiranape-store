import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PromoBanner, Product } from '../types';

import shampooFamilyPackImg from '../assets/images/hero_shampoo_family_pack_1796791336203.jpg';
import freshKiranaBasketImg from '../assets/images/hero_kirana_basket_1796792734870.jpg';
import parchiPhoneOrderImg from '../assets/images/hero_parchi_phone_order_1796791337592.jpg';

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
  onQuickSearch?: (query: string) => void;
  whatsappNumber?: string;
}

type SlideTheme = 'emerald' | 'mint';

interface CohesiveHeroSlide {
  id: string;
  theme: SlideTheme;
  tag: string;
  headline: string;
  mrp?: string;
  offerPrice?: string;
  savingsNote?: string;
  subtext?: string;
  ctaLabel: string;
  imageSrc: string;
  imageAlt: string;
  imagePositionClass?: string;
  imageMode?: 'packshot-emerald' | 'packshot-mint' | 'fullbleed';
  action: 'tata_gold' | 'stayfree' | 'shampoo' | 'fresh_kirana' | 'parchi_upload';
}

const COHESIVE_HERO_SLIDES: CohesiveHeroSlide[] = [
  {
    id: 'slide-tata-gold-tea',
    theme: 'emerald',
    tag: '🔥 SUPER SAVER DEAL',
    headline: 'Tata Gold चाय (1 Kg)',
    mrp: 'MRP ₹670',
    offerPrice: 'अब सिर्फ़ ₹530 में!',
    savingsNote: '₹140 की सीधी बचत',
    ctaLabel: 'ऑर्डर करें →',
    imageSrc: '/assets/aistudio/shopping__11__58ad3da1.webp',
    imageAlt: 'Tata Tea Gold 1 Kg pouch',
    imageMode: 'packshot-emerald',
    action: 'tata_gold',
  },
  {
    id: 'slide-stayfree-pad-offer',
    theme: 'mint',
    tag: '💥 DAILY ESSENTIALS DEAL',
    headline: 'Stayfree पैड पैक',
    mrp: 'MRP ₹270',
    offerPrice: 'अब सिर्फ़ ₹190 में!',
    savingsNote: '₹80 की सीधी बचत',
    ctaLabel: 'अभी खरीदें →',
    imageSrc: '/assets/aistudio/shopping__10__c5231845.webp',
    imageAlt: 'Stayfree Secure XL 40 Units pack',
    imageMode: 'packshot-mint',
    action: 'stayfree',
  },
  {
    id: 'slide-shampoo-1l-offer',
    theme: 'emerald',
    tag: '✨ PERSONAL CARE OFFER',
    headline: '1 Litre शैम्पू पर 30% OFF',
    subtext: 'सभी टॉप ब्रांड्स के 1 लीटर फैमिली पैक पर भारी छूट',
    ctaLabel: 'ऑफ़र देखें →',
    imageSrc: shampooFamilyPackImg,
    imageAlt: '1 Litre family pack shampoo bottle',
    imagePositionClass: 'object-center',
    action: 'shampoo',
  },
  {
    id: 'slide-fresh-produce-kirana',
    theme: 'mint',
    tag: '🥬 100% ताज़ा और शुद्ध',
    headline: 'पूरा किराना, ताज़ी सब्ज़ियां और फल',
    subtext: 'अब रोज़मर्रा का सारा किराना और ताज़ा सामान सीधे आपके घर पर — MRP से कम रेट में!',
    ctaLabel: 'सामान चुनें →',
    imageSrc: freshKiranaBasketImg,
    imageAlt: 'Kirana grocery basket with atta, cooking oil, dal, tea, spices, fresh vegetables and fruits',
    imagePositionClass: 'object-[55%_bottom]',
    action: 'fresh_kirana',
  },
  {
    id: 'slide-parchi-upload-order',
    theme: 'emerald',
    tag: '📝 कस्टम राशन पर्ची',
    headline: 'कोई सामान ऐप में नहीं मिल रहा?',
    subtext: 'सीधे पर्ची की फोटो यहीं अपलोड करें या WhatsApp पर भेजें — हम घर पहुँचा देंगे!',
    ctaLabel: 'पर्ची अपलोड करें / WhatsApp →',
    imageSrc: parchiPhoneOrderImg,
    imageAlt: 'Handwritten grocery list and smartphone order',
    imagePositionClass: 'object-center',
    action: 'parchi_upload',
  },
];

export const HomeBannerCarousel: React.FC<HomeBannerCarouselProps> = ({
  products = [],
  onOpenParchi,
  onOpenParchiUpload,
  onShopGrocery,
  onSelectCategory,
  onQuickSearch,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalSlides = COHESIVE_HERO_SLIDES.length;

  const scrollToSlide = useCallback(
    (index: number) => {
      const container = scrollContainerRef.current;
      if (!container || totalSlides === 0) return;
      const clamped = ((index % totalSlides) + totalSlides) % totalSlides;
      const cards: HTMLElement[] = Array.from(
        container.querySelectorAll('[data-hero-slide="true"]')
      ) as HTMLElement[];
      const targetCard = cards[clamped];
      if (!targetCard) return;

      isProgrammaticScrollRef.current = true;
      setCurrentIndex(clamped);

      const containerLeft = container.getBoundingClientRect().left;
      const cardLeft = targetCard.getBoundingClientRect().left;
      const targetScrollLeft = container.scrollLeft + (cardLeft - containerLeft) - 14;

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

  // Smooth auto-scroll every 4 seconds (pauses on hover / touch)
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;

    autoPlayTimerRef.current = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        const container = scrollContainerRef.current;
        if (container) {
          const cards: HTMLElement[] = Array.from(
            container.querySelectorAll('[data-hero-slide="true"]')
          ) as HTMLElement[];
          const targetCard = cards[next];
          if (targetCard) {
            isProgrammaticScrollRef.current = true;
            const containerLeft = container.getBoundingClientRect().left;
            const cardLeft = targetCard.getBoundingClientRect().left;
            container.scrollTo({
              left: Math.max(0, container.scrollLeft + (cardLeft - containerLeft) - 14),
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
    }, 4000);

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [isPaused, totalSlides]);

  // Sync active pagination dot on manual swipe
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
      const dist = Math.abs(card.getBoundingClientRect().left - (containerRect.left + 14));
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== currentIndex) {
      setCurrentIndex(closestIdx);
    }
  };

  const handleSlideAction = (slide: CohesiveHeroSlide, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    switch (slide.action) {
      case 'tata_gold': {
        const hasTata = products.some((p) =>
          (p.name || '').toLowerCase().includes('tata gold') ||
          (p.name || '').toLowerCase().includes('tata tea')
        );
        if (onQuickSearch && hasTata) {
          onQuickSearch('Tata Gold');
        } else if (onSelectCategory) {
          const teaCat = products.find((p) =>
            /tea|chai|coffee|drink|beverage/i.test(p.category || '')
          )?.category;
          onSelectCategory(teaCat || 'Tea, Coffee & Drinks');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }
      case 'stayfree': {
        const hasStayfree = products.some((p) =>
          (p.name || '').toLowerCase().includes('stayfree')
        );
        if (onQuickSearch && hasStayfree) {
          onQuickSearch('Stayfree');
        } else if (onSelectCategory) {
          const careCat = products.find((p) =>
            /personal|hygiene|care|pad/i.test(p.category || '')
          )?.category;
          onSelectCategory(careCat || 'Personal Care');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }
      case 'shampoo': {
        const hasShampoo = products.some((p) =>
          (p.name || '').toLowerCase().includes('shampoo')
        );
        if (onQuickSearch && hasShampoo) {
          onQuickSearch('Shampoo');
        } else if (onSelectCategory) {
          const careCat = products.find((p) =>
            /personal|hair|shampoo|care/i.test(p.category || '')
          )?.category;
          onSelectCategory(careCat || 'Personal Care');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }
      case 'fresh_kirana': {
        if (onShopGrocery) {
          onShopGrocery();
        } else {
          const el =
            document.getElementById('category-grid-section') ||
            document.getElementById('all-products-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          } else if (onSelectCategory) {
            onSelectCategory('All');
          }
        }
        break;
      }
      case 'parchi_upload': {
        if (onOpenParchiUpload) {
          onOpenParchiUpload();
        } else if (onOpenParchi) {
          onOpenParchi();
        }
        break;
      }
    }
  };

  return (
    <section
      className="relative w-full select-none pt-1 pb-1"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setTimeout(() => setIsPaused(false), 1200)}
      aria-label="Featured Kiranapė Offers"
    >
      {/* Swipeable Peek-Next-Slide Carousel Track */}
      <div className="relative">
        <div
          ref={scrollContainerRef}
          onScroll={handleManualScroll}
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth px-3.5 sm:px-5"
        >
          {COHESIVE_HERO_SLIDES.map((slide) => {
            const isEmerald = slide.theme === 'emerald';

            return (
              <div
                key={slide.id}
                data-hero-slide="true"
                onClick={() => handleSlideAction(slide)}
                className={`relative w-[90%] sm:w-[82%] md:w-[74%] lg:w-[68%] flex-shrink-0 snap-start rounded-[20px] overflow-hidden cursor-pointer transition-transform duration-200 ${
                  isEmerald
                    ? 'bg-gradient-to-br from-[#0E5A38] via-[#136A43] to-[#19784D] text-white shadow-[0_8px_24px_rgba(14,90,56,0.18)]'
                    : 'bg-gradient-to-br from-[#EAF8F0] via-[#F2FBF6] to-[#F7FCF9] text-[#0B3B24] border border-[#CFE9DA] shadow-[0_6px_20px_rgba(11,59,36,0.06)]'
                }`}
              >
                {/* Right-Side Product Visual (Packshot Blend for Slides 1 & 2, Full-Bleed for Slides 3–5) */}
                {slide.imageMode === 'packshot-emerald' ? (
                  <div className="absolute inset-y-0 right-0 w-[44%] sm:w-[43%] flex items-center justify-center pr-2.5 sm:pr-5 pl-1 py-3 pointer-events-none select-none isolate">
                    {/* Soft Borderless Studio Halo so White Packshot Margin Dissolves Seamlessly */}
                    <div className="absolute -inset-3 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.98)_46%,rgba(255,255,255,0.82)_66%,rgba(255,255,255,0)_94%)]" />
                    <img
                      src={slide.imageSrc}
                      alt={slide.imageAlt}
                      loading="eager"
                      className="relative z-10 w-full h-full max-h-[164px] sm:max-h-[184px] object-contain mix-blend-multiply"
                    />
                  </div>
                ) : slide.imageMode === 'packshot-mint' ? (
                  <div className="absolute inset-y-0 right-0 w-[44%] sm:w-[43%] flex items-center justify-center pr-2.5 sm:pr-5 pl-1 py-3 pointer-events-none select-none">
                    <img
                      src={slide.imageSrc}
                      alt={slide.imageAlt}
                      loading="eager"
                      className="w-full h-full max-h-[164px] sm:max-h-[184px] object-contain mix-blend-multiply"
                    />
                  </div>
                ) : (
                  <div className="absolute inset-y-0 right-0 w-[47%] sm:w-[46%] overflow-hidden pointer-events-none select-none">
                    <img
                      src={slide.imageSrc}
                      alt={slide.imageAlt}
                      loading="eager"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${slide.imagePositionClass || 'object-center'} scale-[1.03]`}
                    />
                    {/* Seamless Horizontal Feather Blend into Card Gradient */}
                    <div
                      className={`absolute inset-y-0 left-0 w-16 sm:w-24 bg-gradient-to-r ${
                        isEmerald
                          ? 'from-[#11653F] via-[#11653F]/75 to-transparent'
                          : 'from-[#EFFAF4] via-[#EFFAF4]/80 to-transparent'
                      }`}
                    />
                    {/* Soft Bottom Edge Blend for Extra Depth */}
                    <div
                      className={`absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t ${
                        isEmerald
                          ? 'from-[#0E5A38]/40 to-transparent'
                          : 'from-[#EAF8F0]/40 to-transparent'
                      }`}
                    />
                  </div>
                )}

                {/* Left Content Column: Generous Padding, Zero Overflow, Crisp Contrast */}
                <div
                  className={`relative z-10 ${
                    slide.imageMode === 'packshot-emerald' || slide.imageMode === 'packshot-mint'
                      ? 'w-[57%] sm:w-[58%]'
                      : 'w-[63%] sm:w-[60%]'
                  } min-h-[192px] sm:min-h-[212px] px-4 py-4 sm:px-6 sm:py-5 flex flex-col justify-between gap-2.5`}
                >
                  <div className="space-y-1.5">
                    {/* Small Cohesive Pill Tag */}
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold tracking-wide leading-snug ${
                        isEmerald
                          ? 'bg-white/15 text-[#FEF9C3] border border-white/20'
                          : 'bg-[#D6F1E2] text-[#0B3B24] border border-[#BBE2CC]'
                      }`}
                    >
                      {slide.tag}
                    </span>

                    {/* Bold Bilingual Headline */}
                    <h2
                      className={`font-heading font-extrabold text-[17px] sm:text-[21px] leading-snug tracking-tight ${
                        isEmerald ? 'text-white' : 'text-[#0B3B24]'
                      }`}
                    >
                      {slide.headline}
                    </h2>

                    {/* Price Highlight Block (Slides 1 & 2) */}
                    {slide.offerPrice && (
                      <div className="pt-0.5 space-y-0.5">
                        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                          {slide.mrp && (
                            <span
                              className={`text-xs sm:text-[13px] line-through font-medium ${
                                isEmerald ? 'text-white/70' : 'text-[#4B6B5A]'
                              }`}
                            >
                              {slide.mrp}
                            </span>
                          )}
                          <span
                            className={`font-heading font-black text-[15px] sm:text-[18px] leading-tight ${
                              isEmerald ? 'text-[#FDE047]' : 'text-[#15803D]'
                            }`}
                          >
                            {slide.offerPrice}
                          </span>
                        </div>
                        {slide.savingsNote && (
                          <p
                            className={`text-[11px] sm:text-xs font-semibold ${
                              isEmerald ? 'text-[#DCFCE7]' : 'text-[#166534]'
                            }`}
                          >
                            {slide.savingsNote}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Clean Subtext (Slides 3, 4 & 5) */}
                    {slide.subtext && (
                      <p
                        className={`text-[11.5px] sm:text-[13px] leading-relaxed font-medium ${
                          isEmerald ? 'text-white/90' : 'text-[#28523C]'
                        }`}
                      >
                        {slide.subtext}
                      </p>
                    )}
                  </div>

                  {/* Unified Brand CTA Button */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => handleSlideAction(slide, e)}
                      className={`inline-flex items-center justify-center px-3.5 sm:px-4 py-2 rounded-full text-[11.5px] sm:text-xs font-heading font-extrabold tracking-tight transition-all active:scale-95 cursor-pointer shadow-xs whitespace-nowrap ${
                        isEmerald
                          ? 'bg-[#FDE047] hover:bg-[#FACC15] text-[#0B3B24]'
                          : 'bg-[#15803D] hover:bg-[#166534] text-white'
                      }`}
                    >
                      {slide.ctaLabel}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Subtle Desktop Prev/Next Arrows */}
        <div className="hidden md:flex items-center justify-between absolute inset-y-0 inset-x-1 pointer-events-none z-20">
          <button
            type="button"
            onClick={prevSlide}
            className="w-8 h-8 rounded-full bg-white/95 hover:bg-white text-[#0B3B24] shadow-md border border-[#CFE9DA] flex items-center justify-center pointer-events-auto cursor-pointer active:scale-90 transition-all"
            aria-label="Previous offer slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            className="w-8 h-8 rounded-full bg-white/95 hover:bg-white text-[#0B3B24] shadow-md border border-[#CFE9DA] flex items-center justify-center pointer-events-auto cursor-pointer active:scale-90 transition-all"
            aria-label="Next offer slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Neat Emerald Pagination Dots Underneath */}
      <div
        className="mt-2.5 flex items-center justify-center gap-1.5"
        role="tablist"
        aria-label="Hero banner slides"
      >
        {COHESIVE_HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => scrollToSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                isActive
                  ? 'w-6 bg-[#15803D]'
                  : 'w-1.5 bg-[#BFE2CE] hover:bg-[#86C9A5]'
              }`}
              aria-label={`Go to slide ${idx + 1}: ${slide.headline}`}
            />
          );
        })}
      </div>
    </section>
  );
};
