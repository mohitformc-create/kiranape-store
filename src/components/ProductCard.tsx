import React, { useEffect, useState } from 'react';
import { Plus, Minus, X, Pencil } from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { getValidImageUrl } from '../utils/productImageUtils';
import { hasRealDisplayImage } from '../utils/studioImageUpload';
import { BlinkitProductPlaceholder } from './BlinkitProductPlaceholder';

interface ProductCardProps {
  product: Product;
  quantityInCart?: number;
  cartQuantities?: Record<string, number>;
  onAddToCart: (product: Product, variant?: ProductVariant) => void;
  onUpdateQuantity: (itemKey: string, newQuantity: number) => void;
  isAdmin?: boolean;
  isAdminAuthenticated?: boolean;
  onQuickEdit?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantityInCart = 0,
  cartQuantities,
  onAddToCart,
  onUpdateQuantity,
  isAdmin = false,
  isAdminAuthenticated,
  onQuickEdit,
}) => {
  const [imageError, setImageError] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showPackSizeModal, setShowPackSizeModal] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [product.imageUrl]);

  const showRealImage = hasRealDisplayImage(product.imageUrl) && !imageError;

  // Variant State Management
  const hasVariants = Boolean(product.variants && product.variants.length > 0);
  const defaultVariant = hasVariants ? product.variants![0] : null;
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVariant ? defaultVariant.id : ''
  );

  const activeVariant = hasVariants
    ? product.variants!.find((v) => v.id === selectedVariantId) || defaultVariant
    : null;

  // Pricing calculations
  const displayPrice = activeVariant ? activeVariant.price : product.finalPrice;
  const displayMrp = activeVariant ? activeVariant.mrp : product.originalPrice;
  const displayUnit = activeVariant ? activeVariant.weight_unit : product.unit;
  const hasDiscount = displayMrp > displayPrice;
  const discountPercent = hasDiscount
    ? Math.round(((displayMrp - displayPrice) / displayMrp) * 100)
    : product.discountPercent;

  // Cart key for this specific variant
  const itemKey = activeVariant ? `${product.id}::${activeVariant.id}` : product.id;
  const activeQtyInCart = cartQuantities
    ? cartQuantities[itemKey] || 0
    : quantityInCart;

  // Determine if item is stationery (to suppress food/veg dot)
  const isStationeryItem =
    product.department === 'stationery' ||
    product.category.toLowerCase().includes('stationery') ||
    product.category.toLowerCase().includes('copies') ||
    product.category.toLowerCase().includes('register') ||
    product.category.toLowerCase().includes('pen') ||
    product.category.toLowerCase().includes('craft') ||
    product.category.toLowerCase().includes('office');

  // Check if any variant of this product is in cart
  const totalInCartForProduct = cartQuantities
    ? Object.entries(cartQuantities).reduce((acc, [key, qty]) => {
        if (key === product.id || key.startsWith(`${product.id}::`)) {
          return acc + (Number(qty) || 0);
        }
        return acc;
      }, 0)
    : activeQtyInCart;

  const handleAdd = () => {
    setIsAdding(true);
    onAddToCart(product, activeVariant || undefined);
    setTimeout(() => setIsAdding(false), 180);
  };

  return (
    <>
      <div
        id={`product-card-${product.id}`}
        className={`group relative flex flex-col justify-between h-full w-full min-w-0 bg-white rounded-[16px] border transition-all duration-200 overflow-hidden ${
          totalInCartForProduct > 0
            ? 'border-[#0E7A35]/60 shadow-[0_4px_14px_rgba(14,122,53,0.08)]'
            : 'border-[#EAEFEA] hover:border-[#CFE2D5] hover:shadow-[0_6px_18px_rgba(15,40,25,0.06)]'
        } ${!product.isAvailable ? 'opacity-65' : ''}`}
      >
        {/* Top Product Image Area */}
        <div className="relative w-full bg-[#FAFBF9] pt-2.5 px-2.5 pb-1.5 flex items-center justify-center overflow-hidden">
          {/* Discreet Admin Quick-Edit Button - strictly hidden unless admin authenticated */}
          {(isAdminAuthenticated !== undefined ? isAdminAuthenticated : isAdmin) && onQuickEdit && (
            <button
              type="button"
              id={`quick-edit-${product.id}`}
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onQuickEdit(product);
              }}
              className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-stone-900/90 hover:bg-stone-950 text-amber-300 shadow-sm flex items-center justify-center transition-transform active:scale-90 cursor-pointer pointer-events-auto"
              title="Quick Edit Product"
            >
              <Pencil className="w-3 h-3" />
            </button>
          )}

          {/* Top-left compact % OFF badge & top-right veg dot */}
          <div className="absolute top-2 inset-x-2 flex items-center justify-between z-10 pointer-events-none">
            {product.isAvailable && (
              product.id === 'prod-stayfree-secure-xl-40' ? (
                <span className="bg-[#DC2626] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none">
                  ₹180 DEAL
                </span>
              ) : hasDiscount && discountPercent > 0 ? (
                <span
                  className={`${
                    discountPercent >= 25 ? 'bg-[#D92D20]' : 'bg-[#0E7A35]'
                  } text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none tabular-nums`}
                >
                  {discountPercent}% OFF
                </span>
              ) : (
                <span />
              )
            )}

            {!isStationeryItem && !(isAdminAuthenticated || isAdmin) && (
              <div
                className="w-3.5 h-3.5 border border-[#0E7A35] bg-white rounded-[3px] p-[2px] flex items-center justify-center"
                title="Vegetarian"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-[#0E7A35]" />
              </div>
            )}
          </div>

          {/* Centered Product Image */}
          <div className="w-full h-28 sm:h-32 flex items-center justify-center p-1">
            {showRealImage ? (
              <img
                src={getValidImageUrl(
                  product.imageUrl,
                  product.category,
                  product.name,
                  displayUnit,
                  displayPrice
                )}
                alt={product.name}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                loading="lazy"
                decoding="async"
                className="object-contain h-full w-full group-hover:scale-[1.04] transition-transform duration-200"
              />
            ) : (
              <BlinkitProductPlaceholder
                name={product.name}
                category={product.category}
                weight={displayUnit || '1 pack'}
              />
            )}
          </div>

          {/* Out of stock overlay */}
          {!product.isAvailable && (
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] flex items-center justify-center z-10">
              <span className="bg-stone-800 text-white font-semibold text-[11px] px-2.5 py-1 rounded-full">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Product Details & Price/Add Row */}
        <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between min-w-0 bg-white">
          <div className="min-w-0">
            {/* Title: Maximum 2 lines */}
            <h4
              className="line-clamp-2 text-[12.5px] sm:text-[13px] font-semibold text-[#111827] leading-snug min-h-[2.15rem]"
              title={product.name}
            >
              {product.name}
            </h4>

            {/* Unit / Variant Selector */}
            {hasVariants && product.variants && product.variants.length > 1 ? (
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                {product.variants.map((v) => {
                  const isSelected = activeVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedVariantId(v.id);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-[#E8F8EE] text-[#0E7A35] border-[#0E7A35]/50'
                          : 'bg-white hover:bg-stone-50 text-stone-600 border-stone-200'
                      }`}
                      title={`${v.weight_unit} - ₹${v.price}`}
                    >
                      {v.weight_unit}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-1 text-[11px] text-[#6B7280] font-normal truncate">
                {displayUnit || '1 pack'}
              </p>
            )}
          </div>

          {/* Bottom Row: Price + Yellow Add / Stepper */}
          <div className="pt-2.5 mt-2 flex items-end justify-between gap-1.5 min-w-0">
            <div className="flex flex-col min-w-0 tabular-nums">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[15px] sm:text-base font-extrabold text-[#111827] leading-none font-heading">
                  ₹{displayPrice}
                </span>
                {hasDiscount && (
                  <span className="text-[11px] text-[#9CA3AF] line-through font-normal leading-none">
                    ₹{displayMrp}
                  </span>
                )}
              </div>
            </div>

            {/* Amazon Fresh Yellow Rounded Add / Stepper */}
            <div className="flex-shrink-0">
              {!product.isAvailable ? (
                <span className="text-[10px] text-stone-400 font-medium">Unavailable</span>
              ) : activeQtyInCart === 0 ? (
                <button
                  type="button"
                  id={`add-btn-${product.id}-${activeVariant?.id || 'base'}`}
                  onClick={handleAdd}
                  className={`h-8 px-3 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] active:scale-95 text-[#111827] border border-[#E6C200]/70 flex items-center justify-center gap-0.5 text-xs font-bold shadow-2xs transition-all cursor-pointer ${
                    isAdding ? 'scale-90' : ''
                  }`}
                  title={`Add ${product.name} to Cart`}
                  aria-label={`Add ${product.name} to Cart`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                  <span>Add</span>
                </button>
              ) : (
                <div
                  id={`stepper-${product.id}-${activeVariant?.id || 'base'}`}
                  className="h-8 flex items-center bg-[#FFD814] text-[#111827] rounded-full px-1 border border-[#E6C200]/80 shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(itemKey, activeQtyInCart - 1)}
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 active:scale-90 transition-colors cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5 stroke-[2.8]" />
                  </button>
                  <span className="w-5 text-center font-heading font-extrabold text-xs select-none tabular-nums">
                    {activeQtyInCart}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(itemKey, activeQtyInCart + 1)}
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 active:scale-90 transition-colors cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pack Size Modal (preserved for variants) */}
      {showPackSizeModal && hasVariants && product.variants && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setShowPackSizeModal(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl border border-stone-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#E8F8EE] text-[#111827] p-4 flex items-center justify-between border-b border-[#D5EBDD]">
              <div>
                <h3 className="font-heading font-bold text-base leading-tight">
                  Select Pack Size
                </h3>
                <p className="text-xs text-stone-600 line-clamp-1">{product.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPackSizeModal(false)}
                className="w-8 h-8 rounded-full bg-white text-stone-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-72 overflow-y-auto space-y-2.5">
              {product.variants.map((v) => {
                const isSelected = activeVariant?.id === v.id;
                const vKey = `${product.id}::${v.id}`;
                const vQty = cartQuantities ? cartQuantities[vKey] || 0 : 0;

                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`p-3 rounded-[16px] border flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0E7A35] bg-[#ECF9F1]'
                        : 'border-stone-200 bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div>
                      <div className="font-heading font-bold text-stone-900 text-sm">
                        {v.weight_unit}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs tabular-nums">
                        <span className="font-bold text-stone-950">₹{v.price}</span>
                        {v.mrp > v.price && (
                          <span className="text-stone-400 line-through">₹{v.mrp}</span>
                        )}
                      </div>
                    </div>

                    <div>
                      {vQty === 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVariantId(v.id);
                            onAddToCart(product, v);
                          }}
                          className="h-8 px-3 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#111827] font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                          <span>Add</span>
                        </button>
                      ) : (
                        <div className="h-8 flex items-center bg-[#FFD814] text-[#111827] rounded-full px-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateQuantity(vKey, vQty - 1);
                            }}
                            className="w-6 h-6 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5 stroke-[2.8]" />
                          </button>
                          <span className="w-5 text-center font-bold text-xs tabular-nums">
                            {vQty}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateQuantity(vKey, vQty + 1);
                            }}
                            className="w-6 h-6 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3.5 bg-stone-50 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setShowPackSizeModal(false)}
                className="w-full py-2.5 rounded-full bg-[#0E7A35] text-white font-heading font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
