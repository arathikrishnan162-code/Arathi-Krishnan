import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
    navigate,
    setCartDrawerOpen,
  } = useStore();

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!quickViewProduct) return;
    setSelectedImage(0);
    setQuantity(1);
    const defaults: Record<string, string> = {};
    quickViewProduct.options?.forEach((opt) => {
      if (opt.values.length > 0) defaults[opt.name] = opt.values[0];
    });
    setSelectedOptions(defaults);
  }, [quickViewProduct]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickViewProduct(null);
    };
    if (quickViewProduct) {
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [quickViewProduct, setQuickViewProduct]);

  if (!quickViewProduct) return null;

  const wishlisted = isWishlisted(quickViewProduct.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="relative w-full max-w-3xl bg-[#FFF9F2] border border-[#E8DFD5] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white border border-[#E8DFD5] flex items-center justify-center text-[#292929] hover:border-[#762D45] hover:text-[#762D45]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Gallery */}
          <div className="bg-white p-5 flex flex-col gap-3">
            <div className="aspect-square rounded-xl overflow-hidden bg-[#FBF6EE] border border-[#F0E7DC]">
              <SafeImage
                src={quickViewProduct.images[selectedImage] || quickViewProduct.images[0]}
                alt={quickViewProduct.name}
                fallbackTitle={quickViewProduct.name}
                className="w-full h-full object-cover"
              />
            </div>
            {quickViewProduct.images.length > 1 && (
              <div className="flex items-center gap-2">
                {quickViewProduct.images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    className={`w-14 h-14 rounded-lg overflow-hidden border transition-colors ${
                      selectedImage === i ? 'border-[#762D45] ring-1 ring-[#762D45]' : 'border-[#E8DFD5]'
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`${quickViewProduct.name} thumbnail ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#6B5E57]">
                <span className="uppercase tracking-wider font-semibold text-[#762D45]">
                  {quickViewProduct.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{quickViewProduct.origin}</span>
              </div>

              <h2
                id="quick-view-title"
                className="font-serif text-2xl font-semibold text-[#292929] mt-1.5 leading-snug"
              >
                {quickViewProduct.name}
              </h2>

              <p className="text-xs text-[#5E5751] mt-1">Crafted by {quickViewProduct.maker}</p>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-[#292929] tabular-nums">
                  {formatINR(quickViewProduct.price)}
                </span>
                <span className="text-xs font-medium text-[#315B45]">{quickViewProduct.stockLabel}</span>
              </div>

              <p className="mt-4 text-sm text-[#4A433E] leading-relaxed">
                {quickViewProduct.shortDescription}
              </p>

              {quickViewProduct.options?.map((opt) => (
                <div key={opt.name} className="mt-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#292929] mb-2">
                    {opt.name}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {opt.values.map((val) => {
                      const active = selectedOptions[opt.name] === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }))}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#762D45] border-[#762D45] text-white'
                              : 'bg-white border-[#D9CEC2] text-[#292929] hover:border-[#762D45]'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Quantity */}
              <div className="mt-5 flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#292929]">
                  Quantity
                </span>
                <div className="inline-flex items-center border border-[#D9CEC2] rounded-lg bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 flex items-center justify-center text-[#292929] hover:text-[#762D45]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-9 h-9 flex items-center justify-center text-[#292929] hover:text-[#762D45]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E8DFD5] space-y-2.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(quickViewProduct.id, quantity, selectedOptions);
                    setQuickViewProduct(null);
                    setCartDrawerOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#762D45] text-white text-sm font-medium rounded-lg hover:bg-[#5C2134] transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Bag</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(quickViewProduct.id)}
                  aria-label="Toggle wishlist"
                  className={`w-11 rounded-lg border flex items-center justify-center transition-colors ${
                    wishlisted
                      ? 'bg-[#762D45] border-[#762D45] text-white'
                      : 'bg-white border-[#D9CEC2] text-[#292929] hover:border-[#762D45]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const id = quickViewProduct.id;
                  setQuickViewProduct(null);
                  navigate(`/product/${id}`);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#762D45] hover:underline"
              >
                <span>View Full Product Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
