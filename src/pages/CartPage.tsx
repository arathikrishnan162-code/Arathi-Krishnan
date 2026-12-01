import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { BUSINESS_INFO, PRODUCTS, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';

export function CartPage() {
  const { cart, cartSubtotal, updateCartQuantity, removeFromCart, navigate } = useStore();

  const standardShipping =
    cartSubtotal === 0 || cartSubtotal >= BUSINESS_INFO.freeShippingThreshold
      ? 0
      : BUSINESS_INFO.standardShippingFee;

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mb-2">
        Shopping Bag
      </h1>
      <p className="text-sm text-[#5E5751] mb-8">
        Review your handcrafted items and handloom selections before checkout.
      </p>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-12 text-center">
          <ShoppingBag className="w-12 h-12 text-[#762D45]/40 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl font-semibold text-[#292929]">Your bag is empty</h2>
          <p className="text-sm text-[#5E5751] mt-1.5 max-w-md mx-auto">
            Browse sarees, short kurtis, coconut shell crafts, and bamboo essentials from our
            women entrepreneurs.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 px-6 py-3 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134]"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item, idx) => {
              const prod = PRODUCTS.find((p) => p.id === item.productId);
              if (!prod) return null;
              const optSummary = item.selectedOptions
                ? Object.entries(item.selectedOptions)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')
                : '';

              return (
                <div
                  key={`${item.productId}-${idx}`}
                  className="bg-white border border-[#E8DFD5] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${prod.id}`)}
                    className="w-24 h-24 rounded-xl overflow-hidden bg-[#FBF6EE] shrink-0"
                  >
                    <SafeImage
                      src={prod.images[0]}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs uppercase tracking-wider text-[#762D45] font-semibold">
                      {prod.category}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${prod.id}`)}
                      className="font-serif text-lg font-semibold text-[#292929] hover:text-[#762D45] text-left"
                    >
                      {prod.name}
                    </button>
                    {optSummary && <p className="text-xs text-[#6B5E57] mt-0.5">{optSummary}</p>}
                    <p className="text-xs text-[#5E5751] mt-1">Maker: {prod.maker}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div className="inline-flex items-center border border-[#D9CEC2] rounded-lg bg-[#FFF9F2]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.quantity - 1, item.selectedOptions)
                        }
                        className="w-9 h-9 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.quantity + 1, item.selectedOptions)
                        }
                        className="w-9 h-9 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[85px]">
                      <p className="text-base font-semibold text-[#292929] tabular-nums">
                        {formatINR(prod.price * item.quantity)}
                      </p>
                      <p className="text-[11px] text-[#6B5E57] tabular-nums">
                        {formatINR(prod.price)} each
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${prod.name}`}
                      onClick={() => removeFromCart(item.productId, item.selectedOptions)}
                      className="p-2 text-[#8C7F77] hover:text-[#762D45]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4 sticky top-36">
            <h2 className="font-serif text-xl font-semibold text-[#292929]">Order Summary</h2>
            <div className="space-y-2.5 text-sm border-y border-[#EFE7DD] py-4">
              <div className="flex justify-between">
                <span className="text-[#5E5751]">Subtotal</span>
                <span className="font-medium tabular-nums">{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E5751]">Estimated Standard Shipping</span>
                <span className="font-medium tabular-nums text-[#315B45]">
                  {standardShipping === 0 ? 'Free' : formatINR(standardShipping)}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-baseline">
              <span className="font-semibold text-[#292929]">Estimated Total</span>
              <span className="text-2xl font-semibold text-[#292929] tabular-nums">
                {formatINR(cartSubtotal + standardShipping)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="w-full py-2.5 text-xs font-semibold text-[#762D45] hover:underline"
            >
              Continue Shopping
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
