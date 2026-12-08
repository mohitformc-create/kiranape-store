import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { ProductCard } from './ProductCard';

interface NewArrivalsShelfProps {
  products: Product[];
  cartQuantities: Record<string, number>;
  onAddToCart: (product: Product, variant?: ProductVariant) => void;
  onUpdateQuantity: (itemKey: string, newQuantity: number) => void;
  isAdmin?: boolean;
  onQuickEdit?: (product: Product) => void;
}

export const NewArrivalsShelf: React.FC<NewArrivalsShelfProps> = ({
  products,
  cartQuantities,
  onAddToCart,
  onUpdateQuantity,
  isAdmin = false,
  onQuickEdit,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Pick the 12 most recently added in-stock products from live Supabase/store catalog
  const recentProducts = useMemo(() => {
    const available = products.filter((p) => p.isAvailable !== false && p.name);
    if (available.length === 0) return [];

    const withTime = available.map((p, index) => {
      let ts = 0;
      if (p.createdAt) {
        ts = typeof p.createdAt === 'number' ? p.createdAt : new Date(p.createdAt).getTime();
      } else if (p.updatedAt) {
        ts = Number(p.updatedAt) || 0;
      }
      return {
        product: p,
        ts: Number.isFinite(ts) ? ts : 0,
        index,
      };
    });

    withTime.sort((a, b) => {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return a.index - b.index;
    });

    return withTime.slice(0, 12).map((entry) => entry.product);
  }, [products]);

  if (recentProducts.length === 0) return null;

  const handleScroll = (direction: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: direction === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  return (
    <section id="new-arrivals-section" className="w-full">
      <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
        <div className="min-w-0">
          <h3 className="font-heading font-bold text-[17px] sm:text-lg text-[#111827] tracking-tight truncate">
            New Arrivals
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            नया स्टॉक · Freshly added to store
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleScroll('left')}
            className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll new arrivals left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleScroll('right')}
            className="w-8 h-8 rounded-full bg-white hover:bg-[#F3F7F4] border border-[#E2ECE6] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll new arrivals right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-0.5 no-scrollbar touch-pan-x scroll-smooth snap-x snap-mandatory"
      >
        {recentProducts.map((product) => (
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
