import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { BUSINESS_INFO, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    navigate,
    products,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const remainingForFreeShipping = Math.max(0, BUSINESS_INFO.freeShippingThreshold - cartSubtotal);
  const progressPct = Math.min(100, Math.round((cartSubtotal / BUSINESS_INFO.freeShippingThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={() => setCartDrawerOpen(false)}
    >
      <div
        className="w-full max-w-md bg-[#FFF9F2] h-full flex flex-col border-l border-[#E8DFD5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DFD5] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#762D45]" />
            <h2 className="font-serif text-lg font-semibold text-[#292929]">
              Your Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-full hover:bg-[#F5ECE1] flex items-center justify-center text-[#292929]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free shipping indicator */}
        <div className="px-5 py-3 bg-[#F5ECE1]/70 border-b border-[#E8DFD5]">
          <p className="text-xs text-[#292929] font-medium">
            {remainingForFreeShipping === 0
              ? 'Your order qualifies for complimentary standard shipping across India.'
              : `Add ${formatINR(remainingForFreeShipping)} more for complimentary standard shipping.`}
          </p>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8DFD5] overflow-hidden">
            <div
              className="h-full bg-[#315B45] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#762D45]/40 mb-3" strokeWidth={1.5} />
              <p className="font-serif text-lg font-medium text-[#292929]">Your shopping bag is empty</p>
              <p className="text-sm text-[#5E5751] mt-1 max-w-xs">
                Explore handcrafted treasures, sarees, and sustainable essentials made by Indian women artisans.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-medium hover:bg-[#5C2134] transition-colors"
              >
                Explore Products
              </button>
            </div>
          ) : (
            cart.map((item, idx) => {
              const prod = products.find((p) => p.id === item.productId);
              if (!prod) return null;
              const optText = item.selectedOptions
                ? Object.entries(item.selectedOptions)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')
                : '';

              return (
                <div
                  key={`${item.productId}-${idx}`}
                  className="flex gap-3.5 bg-white p-3 rounded-xl border border-[#E8DFD5]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate(`/product/${prod.id}`);
                    }}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-[#FBF6EE] shrink-0"
                  >
                    <SafeImage
                      src={prod.images[0]}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartDrawerOpen(false);
                          navigate(`/product/${prod.id}`);
                        }}
                        className="text-left text-sm font-semibold text-[#292929] hover:text-[#762D45] line-clamp-2"
                      >
                        {prod.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.selectedOptions)}
                        aria-label={`Remove ${prod.name}`}
                        className="text-[#8C7F77] hover:text-[#762D45] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {optText && <p className="text-xs text-[#6B5E57] mt-0.5">{optText}</p>}
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D9CEC2] rounded-lg">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.quantity - 1, item.selectedOptions)
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#292929]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            updateCartQuantity(item.productId, item.quantity + 1, item.selectedOptions)
                          }
                          className="w-7 h-7 flex items-center justify-center text-[#292929]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#292929] tabular-nums">
                        {formatINR(prod.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E8DFD5] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5E5751]">Subtotal</span>
              <span className="text-lg font-semibold text-[#292929] tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#6B5E57]">
              Shipping & payment options are confirmed on the checkout page.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-2.5 px-4 rounded-lg border border-[#762D45] text-[#762D45] text-sm font-medium hover:bg-[#F5ECE1] transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-medium hover:bg-[#5C2134] transition-colors"
              >
                <span>Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
