import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { CustomCategory, Product, ProductCategory } from '../types';
import { useCategories, CATEGORIES_DATA, UnifiedCategoryTile } from '../data/categoriesData';

interface CategoryTileGridProps {
  categories: CustomCategory[];
  products: Product[];
  department?: 'grocery' | 'stationery';
  onSelectCategory: (categoryName: string) => void;
  onViewAllClick?: () => void;
}

type SectionKey = 'groceries' | 'personal' | 'household';

interface GroupedCategorySection {
  key: SectionKey;
  title: string;
  items: UnifiedCategoryTile[];
}

const PERSONAL_CARE_REGEX =
  /personal|care|soap|shampoo|hair|skin|face|oral|tooth|groom|beauty|cosmetic|hygiene|baby|diaper|infant|health|wellness|ayurved|pharma|sanitary|pad|deo|perfume|cream|lotion/i;

const HOUSEHOLD_REGEX =
  /household|clean|detergent|wash|surf|vim|harpic|home|disinfect|pooja|puja|agarbatti|dhoop|stationery|cop(y|ies)|register|pen|pencil|office|school|kitchenware|utensil|mop|broom|repellent|mosquito|tissue|paper/i;

function classifyCategorySection(tile: UnifiedCategoryTile): SectionKey {
  const text = `${tile.name} ${tile.hindiName || ''}`;
  if (PERSONAL_CARE_REGEX.test(text)) return 'personal';
  if (HOUSEHOLD_REGEX.test(text)) return 'household';
  return 'groceries';
}

export const CategoryTileGrid: React.FC<CategoryTileGridProps> = ({
  products = [],
  onSelectCategory,
  onViewAllClick,
}) => {
  const { categories: unifiedCategories } = useCategories(products);

  const displayCategories = unifiedCategories.length > 0 ? unifiedCategories : CATEGORIES_DATA;

  const groupedSections = useMemo<GroupedCategorySection[]>(() => {
    const buckets: Record<SectionKey, UnifiedCategoryTile[]> = {
      groceries: [],
      personal: [],
      household: [],
    };

    for (const tile of displayCategories) {
      buckets[classifyCategorySection(tile)].push(tile);
    }

    const ordered: GroupedCategorySection[] = [
      { key: 'groceries', title: 'Groceries & Food', items: buckets.groceries },
      { key: 'personal', title: 'Personal Care', items: buckets.personal },
      { key: 'household', title: 'Household Essentials', items: buckets.household },
    ];

    return ordered.filter((section) => section.items.length > 0);
  }, [displayCategories]);

  const handleTileClick = (target: ProductCategory | string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
    onSelectCategory(target);
  };

  return (
    <section id="browse-categories-section" className="w-full space-y-6">
      {/* Top Section Row */}
      <div className="flex items-center justify-between px-0.5 gap-2">
        <div>
          <h3 className="font-heading font-bold text-[18px] sm:text-xl text-[#111827] tracking-tight">
            Shop by Category
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            {displayCategories.length} categories across the store
          </p>
        </div>

        {onViewAllClick && (
          <button
            type="button"
            onClick={onViewAllClick}
            className="text-xs font-semibold text-[#0E7A35] hover:text-[#0A5F28] flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>View all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Grouped 4-Column Minimal Category Sections */}
      <div className="space-y-6">
        {groupedSections.map((section) => (
          <div key={section.key} className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h4 className="font-heading font-bold text-[15px] sm:text-base text-[#1F2937] tracking-tight">
                {section.title}
              </h4>
              <span className="text-[11px] font-medium text-[#6B7280] tabular-nums">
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
                    {/* Soft Neutral Rounded Square Card (#F4F6F5, border-radius: 16px) */}
                    <div className="w-full aspect-square rounded-[16px] bg-[#F4F6F5] group-hover:bg-[#EBF4EE] border border-transparent group-hover:border-[#CFE5D7] p-2 sm:p-3 flex items-center justify-center overflow-hidden transition-colors duration-200">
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

                    {/* Clean Centered Label Underneath */}
                    <span className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#1F2937] group-hover:text-[#0E7A35] leading-tight line-clamp-2 transition-colors px-0.5">
                      {tile.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
