import React from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct, setCartDrawerOpen } =
    useStore();
  const wishlisted = isWishlisted(product.id);

  const defaultOptions = product.options?.reduce<Record<string, string>>((acc, opt) => {
    if (opt.values.length > 0) acc[opt.name] = opt.values[0];
    return acc;
  }, {});

  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product.id, 1, defaultOptions);
    navigate('/checkout');
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product.id, 1, defaultOptions);
    setCartDrawerOpen(true);
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E8DFD5] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image Stage */}
      <div
        onClick={() => navigate(`/product/${product.id}`)}
        className="relative aspect-[4/4] bg-[#FBF6EE] overflow-hidden cursor-pointer"
      >
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          fallbackTitle={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {/* Top-right Quick Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors focus-visible:outline-2 focus-visible:outline-[#762D45] ${
              wishlisted
                ? 'bg-[#762D45] border-[#762D45] text-white'
                : 'bg-white/95 border-[#E8DFD5] text-[#292929] hover:border-[#762D45] hover:text-[#762D45]'
            }`}
          >
            <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            aria-label={`Quick view ${product.name}`}
            className="w-9 h-9 rounded-full bg-white/95 border border-[#E8DFD5] text-[#292929] hover:border-[#762D45] hover:text-[#762D45] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[#762D45]"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Single subtle text tag when applicable */}
        {discountPct > 0 ? (
          <span className="absolute top-3 left-3 bg-[#762D45] text-white text-[11px] font-medium px-2 py-0.5 rounded">
            {discountPct}% Off
          </span>
        ) : product.isCommunityProduct ? (
          <span className="absolute top-3 left-3 bg-[#315B45] text-white text-[11px] font-medium px-2 py-0.5 rounded">
            SHG Craft
          </span>
        ) : null}
      </div>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center gap-1.5 text-xs text-[#6B5E57] mb-1 truncate">
          <span className="uppercase tracking-wider font-medium text-[#762D45]">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.origin}</span>
        </div>

        <h3 className="font-sans text-[15px] font-semibold text-[#292929] leading-snug line-clamp-2 min-h-[2.625rem]">
          <button
            type="button"
            onClick={() => navigate(`/product/${product.id}`)}
            className="text-left hover:text-[#762D45] transition-colors focus-visible:outline-2 focus-visible:outline-[#762D45]"
          >
            {product.name}
          </button>
        </h3>

        <p className="text-xs text-[#5E5751] mt-1 line-clamp-1">{product.maker}</p>

        {/* Price Row */}
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-[#292929] tabular-nums">
              {formatINR(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-[#8C7F77] line-through tabular-nums">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-[#315B45]">{product.stockLabel}</span>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-3 border-t border-[#F2EAE0] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg border border-[#762D45] text-[#762D45] hover:bg-[#762D45] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#762D45]"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Add to Bag</span>
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            className="inline-flex items-center justify-center py-2 px-3 text-xs font-medium rounded-lg bg-[#762D45] text-white hover:bg-[#5C2134] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#762D45]"
          >
            Buy Now
          </button>
        </div>
      </div>
    </article>
  );
}
