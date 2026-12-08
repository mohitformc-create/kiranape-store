import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { ProductCard } from './ProductCard';

interface DailyEssentialsTrayProps {
  products: Product[];
  cartQuantities: Record<string, number>;
  onAddToCart: (product: Product, variant?: ProductVariant) => void;
  onUpdateQuantity: (itemKey: string, newQuantity: number) => void;
  onViewAll?: () => void;
  isAdmin?: boolean;
  onQuickEdit?: (product: Product) => void;
}

export const DailyEssentialsTray: React.FC<DailyEssentialsTrayProps> = ({
  products,
  cartQuantities,
  onAddToCart,
  onUpdateQuantity,
  onViewAll,
  isAdmin = false,
  onQuickEdit,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Popular daily staples (Atta, Oil, Sugar, Salt, Biscuits, Tea, Dal, Ghee, Soap)
  const popularItems = useMemo(() => {
    const keywords = [
      'sugar',
      'cheeni',
      'salt',
      'namak',
      'oil',
      'tel',
      'ghee',
      'atta',
      'dal',
      'tea',
      'chai',
      'biscuit',
      'maggi',
      'soap',
    ];
    const available = products.filter((p) => p.isAvailable !== false && p.name);
    const matched = available.filter((p) => {
      const lower = (p.name + ' ' + (p.category || '')).toLowerCase();
      return keywords.some((k) => lower.includes(k));
    });

    return matched.length >= 6 ? matched.slice(0, 14) : available.slice(0, 12);
  }, [products]);

  if (popularItems.length === 0) return null;

  const handleScroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: dir === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  return (
    <section id="daily-essentials-section" className="w-full">
      <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
        <div>
          <h3 className="font-heading font-bold text-[17px] sm:text-lg text-[#111827] tracking-tight">
            Popular Items
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Most ordered daily kitchen essentials
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-[#0E7A35] hover:text-[#0A5F28] flex items-center gap-0.5 cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Scroll popular items left"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Scroll popular items right"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-0.5 no-scrollbar touch-pan-x scroll-smooth snap-x snap-mandatory"
      >
        {popularItems.map((product) => (
          <div key={product.id} className="w-[152px] sm:w-[178px] flex-shrink-0 snap-start">
            <ProductCard
              product={product}
              quantityInCart={cartQuantities[product.id] || 0}
              cartQuantities={cartQuantities}
              onAddToCart={onAddToCart}
              onUpdateQuantity={onUpdateQuantity}
              isAdmin={isAdmin}
              isAdminAuthenticated={isAdmin}
              onQuickEdit={onQuickEdit}
            />
          </div>
        ))}
      </div>
    </section>
  );
};
