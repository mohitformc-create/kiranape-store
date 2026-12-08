import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { ProductCard } from './ProductCard';

interface BestDealsShelfProps {
  products: Product[];
  cartQuantities: Record<string, number>;
  onAddToCart: (product: Product, variant?: ProductVariant) => void;
  onUpdateQuantity: (itemKey: string, newQuantity: number) => void;
  isAdmin?: boolean;
  onQuickEdit?: (product: Product) => void;
}

export const BestDealsShelf: React.FC<BestDealsShelfProps> = ({
  products,
  cartQuantities,
  onAddToCart,
  onUpdateQuantity,
  isAdmin = false,
  onQuickEdit,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const dealProducts = useMemo(() => {
    const available = products.filter((p) => p.isAvailable !== false && p.name);
    if (available.length === 0) return [];

    const scored = available.map((p) => {
      const mrp = Number(p.originalPrice) || 0;
      const price = Number(p.finalPrice) || mrp;
      const pct = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
      return { product: p, pct, savings: Math.max(0, mrp - price) };
    });

    const discounted = scored.filter((s) => s.pct > 0);
    const pool = discounted.length >= 4 ? discounted : scored;

    return pool
      .sort((a, b) => {
        if (b.pct !== a.pct) return b.pct - a.pct;
        return b.savings - a.savings;
      })
      .slice(0, 12)
      .map((s) => s.product);
  }, [products]);

  if (dealProducts.length === 0) return null;

  const handleScroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: dir === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  return (
    <section id="best-deals-section" className="w-full">
      <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
        <div>
          <h3 className="font-heading font-bold text-[17px] sm:text-lg text-[#111827] tracking-tight">
            Best Deals
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Top savings on everyday groceries
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll best deals left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll('right')}
            className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll best deals right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-0.5 no-scrollbar touch-pan-x scroll-smooth snap-x snap-mandatory"
      >
        {dealProducts.map((product) => (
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
