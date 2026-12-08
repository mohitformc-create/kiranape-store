import React, { useState, useMemo, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Product, ProductCategory } from '../types';
import { useCategories, CATEGORIES_DATA, UnifiedCategoryTile } from '../data/categoriesData';
import { isMasterAdminPin } from '../config/adminConfig';
import { NimbuMirchiCharm } from './NimbuMirchiCharm';

export type MasterCategoryTile = UnifiedCategoryTile;
export const MASTER_CATEGORIES = CATEGORIES_DATA;

interface CategoriesScreenProps {
  onSelectCategory: (categoryTarget: ProductCategory) => void;
  onOpenVoiceModal?: () => void;
  onGlobalSearch?: (query: string) => void;
  onSecretAdminTrigger?: () => void;
  products?: Product[];
}

type SectionKey = 'groceries' | 'personal' | 'household';

const PERSONAL_CARE_REGEX =
  /personal|care|soap|shampoo|hair|skin|face|oral|tooth|groom|beauty|cosmetic|hygiene|baby|diaper|infant|health|wellness|ayurved|pharma|sanitary|pad|deo|perfume|cream|lotion/i;

const HOUSEHOLD_REGEX =
  /household|clean|detergent|wash|surf|vim|harpic|home|disinfect|pooja|puja|agarbatti|dhoop|stationery|cop(y|ies)|register|pen|pencil|office|school|kitchenware|utensil|mop|broom|repellent|mosquito|tissue|paper/i;

function classifySection(tile: UnifiedCategoryTile): SectionKey {
  const text = `${tile.name} ${tile.hindiName || ''}`;
  if (PERSONAL_CARE_REGEX.test(text)) return 'personal';
  if (HOUSEHOLD_REGEX.test(text)) return 'household';
  return 'groceries';
}

export const CategoriesScreen: React.FC<CategoriesScreenProps> = ({
  onSelectCategory,
  onGlobalSearch,
  onSecretAdminTrigger,
  products = [],
}) => {
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const categorySearchInputRef = useRef<HTMLInputElement>(null);

  const { categories: unifiedCategories } = useCategories(products);
  const displayCategories = unifiedCategories.length > 0 ? unifiedCategories : CATEGORIES_DATA;

  const filteredCategories = useMemo(() => {
    if (!categorySearchQuery.trim()) return displayCategories;
    const q = categorySearchQuery.trim().toLowerCase();
    return displayCategories.filter((cat) => {
      const matchName = cat.name.toLowerCase().includes(q);
      const matchHindi = cat.hindiName.toLowerCase().includes(q);
      const matchKeyword = cat.keywords.some((k) => k.toLowerCase().includes(q));
      return matchName || matchHindi || matchKeyword;
    });
  }, [displayCategories, categorySearchQuery]);

  const groupedSections = useMemo(() => {
    const buckets: Record<SectionKey, UnifiedCategoryTile[]> = {
      groceries: [],
      personal: [],
      household: [],
    };
    for (const cat of filteredCategories) {
      buckets[classifySection(cat)].push(cat);
    }
    return [
      { key: 'groceries', title: 'Groceries & Food', items: buckets.groceries },
      { key: 'personal', title: 'Personal Care', items: buckets.personal },
      { key: 'household', title: 'Household Essentials', items: buckets.household },
    ].filter((s) => s.items.length > 0);
  }, [filteredCategories]);

  const handleTileClick = (target: ProductCategory) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
    onSelectCategory(target);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onGlobalSearch && categorySearchQuery.trim()) {
      onGlobalSearch(categorySearchQuery.trim());
    }
  };

  return (
    <div className="w-full min-h-screen bg-white pb-32">
      {/* Pastel Mint-Green Top Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-b from-[#E8F8EE] via-[#F3FCF6] to-[#FFFFFF] border-b border-[#E5F0E9]/80">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-2.5 pb-3 space-y-2.5">
          <div className="relative flex items-center justify-between h-10">
            <NimbuMirchiCharm className="scale-90 origin-left" />
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
              <img
                src="/logo.png"
                alt="Kiranapė"
                className="w-7 h-7 rounded-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="font-heading font-extrabold text-[20px] text-[#0E7A35] tracking-tight whitespace-nowrap">
                Kiranapė
              </span>
            </div>
            <div className="w-8" />
          </div>

          <div className="relative">
            <div className="bg-white rounded-2xl h-11 px-3.5 flex items-center border border-[#DCEAE1] shadow-[0_2px_10px_rgba(16,68,36,0.06)] focus-within:border-[#0E7A35] focus-within:ring-2 focus-within:ring-[#0E7A35]/15 transition-all">
              <Search className="w-4 h-4 text-[#4B5563] mr-2.5 shrink-0" />
              <input
                type="text"
                id="categories-search-input"
                ref={categorySearchInputRef}
                value={categorySearchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isMasterAdminPin(val)) {
                    setCategorySearchQuery('');
                    categorySearchInputRef.current?.blur();
                    onSecretAdminTrigger?.();
                    return;
                  }
                  setCategorySearchQuery(val);
                }}
                onKeyDown={(e) => {
                  if (isMasterAdminPin(categorySearchQuery) && e.key === 'Enter') {
                    e.preventDefault();
                    setCategorySearchQuery('');
                    categorySearchInputRef.current?.blur();
                    onSecretAdminTrigger?.();
                    return;
                  }
                  handleSearchKeyDown(e);
                }}
                placeholder='Search categories — "Atta", "Oil", "Dal", "Soap"...'
                className="w-full bg-transparent text-[13px] sm:text-sm font-medium text-[#111827] placeholder:text-[#6B7280] focus:outline-none"
              />
              {categorySearchQuery && (
                <button
                  type="button"
                  onClick={() => setCategorySearchQuery('')}
                  className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Grouped 4-Column Categories */}
      <main className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-4 pb-8 space-y-6">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h1 className="font-heading font-bold text-lg sm:text-xl text-[#111827] tracking-tight">
              All Categories
            </h1>
            <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
              {displayCategories.length} categories · {products.length} products available
            </p>
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="bg-[#FAFBF9] rounded-[20px] p-8 text-center border border-[#E6EFE9] my-4">
            <h3 className="font-heading font-bold text-[#111827] text-base">
              No categories matched &ldquo;{categorySearchQuery}&rdquo;
            </h3>
            <p className="text-xs text-[#6B7280] mt-1 max-w-xs mx-auto">
              Try searching for atta, oil, dal, soap, or biscuits.
            </p>
            <button
              type="button"
              onClick={() => setCategorySearchQuery('')}
              className="mt-4 px-5 py-2 rounded-full bg-[#0E7A35] text-white text-xs font-bold hover:bg-[#0B662B] cursor-pointer"
            >
              Show all {displayCategories.length} categories
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedSections.map((section) => (
              <section key={section.key} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading font-bold text-[15px] sm:text-base text-[#1F2937]">
                    {section.title}
                  </h2>
                  <span className="text-[11px] text-[#6B7280] tabular-nums">
                    {section.items.length} {section.items.length === 1 ? 'category' : 'categories'}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
                  {section.items.map((tile) => {
                    const mainImage = tile.imageUrl || tile.primaryImage || tile.fallbackSvg;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleTileClick(tile.categoryTarget)}
                        className="group flex flex-col items-center text-center cursor-pointer focus:outline-none active:scale-[0.97] transition-transform"
                        title={`Browse ${tile.name}`}
                      >
                        <div className="w-full aspect-square rounded-[16px] bg-[#F4F6F5] group-hover:bg-[#EBF4EE] border border-transparent group-hover:border-[#CFE5D7] p-2 sm:p-3 flex items-center justify-center overflow-hidden transition-colors">
                          <img
                            src={mainImage}
                            alt={tile.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              if (target.src !== tile.fallbackSvg) {
                                target.src = tile.fallbackSvg;
                              }
                            }}
                          />
                        </div>
                        <span className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1F2937] group-hover:text-[#0E7A35] leading-tight line-clamp-2 transition-colors px-0.5">
                          {tile.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
