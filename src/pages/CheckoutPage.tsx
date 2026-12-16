import React, { useState } from 'react';
import { CheckCircle2, Info, MessageCircle, ShieldCheck } from 'lucide-react';
import { BUSINESS_INFO, INDIAN_STATES, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CustomerAddress, OrderRecord } from '../types/store';

export function CheckoutPage() {
  const { cart, cartSubtotal, user, placeOrder, navigate, products } = useStore();

  const [form, setForm] = useState<CustomerAddress>({
    fullName: user?.savedAddress?.fullName || user?.name || '',
    phone: user?.savedAddress?.phone || user?.phone || '',
    email: user?.savedAddress?.email || user?.email || '',
    houseNo: user?.savedAddress?.houseNo || '',
    street: user?.savedAddress?.street || '',
    landmark: user?.savedAddress?.landmark || '',
    city: user?.savedAddress?.city || '',
    state: user?.savedAddress?.state || 'Tamil Nadu',
    pincode: user?.savedAddress?.pincode || '',
  });

  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<OrderRecord['paymentMethod']>('upi');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const shippingFee =
    deliveryMethod === 'express'
      ? BUSINESS_INFO.expressShippingFee
      : cartSubtotal >= BUSINESS_INFO.freeShippingThreshold
        ? 0
        : BUSINESS_INFO.standardShippingFee;

  const grandTotal = cartSubtotal + shippingFee;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\s+/g, ''))) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.houseNo.trim() || !form.street.trim() || !form.city.trim()) {
      setError('Please complete your house number, street, and city/town.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const record = await placeOrder({ address: form, paymentMethod, deliveryMethod });
      setConfirmedOrder(record);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const whatsappSummary = encodeURIComponent(
      `Hello MagalirMart, I have placed order request ${confirmedOrder.orderId} for ${formatINR(
        confirmedOrder.total
      )} (${confirmedOrder.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}). Delivery PIN: ${
        confirmedOrder.address.pincode
      }.`
    );

    return (
      <div className="max-w-3xl mx-auto px-4 lg:px-8 py-12">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-[#315B45]/10 text-[#315B45] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#315B45]">
                Order Request Recorded
              </p>
              <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
                Order #{confirmedOrder.orderId}
              </h1>
              <p className="text-sm text-[#5E5751] mt-1">
                Saved to your account order history. No online card or UPI charge has been
                processed automatically in this preview storefront.
              </p>
            </div>
          </div>

          <div className="bg-[#FFF9F2] border border-[#E8DFD5] rounded-xl p-4 text-xs text-[#4A433E] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#762D45] shrink-0 mt-0.5" />
            <p>
              To finalize payment and dispatch with our Kanniyakumari store team, send this order
              reference via WhatsApp ({BUSINESS_INFO.whatsapp}) or complete checkout on{' '}
              <a
                href="https://magalirmart.in/"
                target="_blank"
                rel="noreferrer"
                className="underline text-[#762D45] font-medium"
              >
                magalirmart.in
              </a>
              .
            </p>
          </div>

          <div className="border-t border-[#EFE7DD] pt-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#292929]">Order Summary</h2>
            {confirmedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-sm">
                <span className="text-[#4A433E]">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium tabular-nums">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between text-sm pt-2 border-t border-[#F2EAE0]">
              <span className="text-[#5E5751]">Shipping</span>
              <span className="tabular-nums">
                {confirmedOrder.shippingFee === 0 ? 'Free' : formatINR(confirmedOrder.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={`https://wa.me/${BUSINESS_INFO.whatsappRaw}?text=${whatsappSummary}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#315B45] text-white text-sm font-semibold hover:bg-[#254635]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Confirm via WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="px-5 py-2.5 rounded-lg border border-[#762D45] text-[#762D45] text-sm font-semibold hover:bg-[#FFF9F2]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 rounded-lg text-sm font-medium text-[#5E5751] hover:text-[#292929]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#292929]">Your bag is empty</h1>
        <p className="text-sm text-[#5E5751] mt-2">
          Add handcrafted or handloom items to your bag before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-5 px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold"
        >
          Explore Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mb-2">
        Checkout
      </h1>
      <p className="text-sm text-[#5E5751] mb-8">
        Enter your Indian delivery address and preferred payment method.
      </p>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Delivery Address */}
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#292929]">
              1. Delivery Address (India)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Lakshmi Narayanan"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  10-Digit Mobile Number *
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. 9488411855"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Flat / House No. / Door No. *
                </label>
                <input
                  type="text"
                  value={form.houseNo}
                  onChange={(e) => setForm({ ...form, houseNo: e.target.value })}
                  placeholder="e.g. 18-96D-2"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Street / Locality / Area *
                </label>
                <input
                  type="text"
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="e.g. Therivilai Kundal"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="e.g. Near ECO Park"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  City / District *
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Kanniyakumari"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  State / UT *
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  6-Digit PIN Code *
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="e.g. 629702"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm tabular-nums focus:outline-none focus:border-[#762D45]"
                />
              </div>
            </div>
          </div>

          {/* Delivery & Payment */}
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-5">
            <h2 className="font-serif text-xl font-semibold text-[#292929]">
              2. Shipping & Payment Preference
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 rounded-xl border cursor-pointer ${
                  deliveryMethod === 'standard'
                    ? 'border-[#762D45] bg-[#FFF9F2]'
                    : 'border-[#E8DFD5]'
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryMethod === 'standard'}
                  onChange={() => setDeliveryMethod('standard')}
                  className="mr-2 accent-[#762D45]"
                />
                <span className="text-sm font-semibold text-[#292929]">Standard Delivery (4–7 days)</span>
                <p className="text-xs text-[#5E5751] mt-1 pl-5 tabular-nums">
                  {cartSubtotal >= BUSINESS_INFO.freeShippingThreshold
                    ? 'Free (order above ₹999)'
                    : formatINR(BUSINESS_INFO.standardShippingFee)}
                </p>
              </label>

              <label
                className={`p-4 rounded-xl border cursor-pointer ${
                  deliveryMethod === 'express'
                    ? 'border-[#762D45] bg-[#FFF9F2]'
                    : 'border-[#E8DFD5]'
                }`}
              >
                <input
                  type="radio"
                  name="delivery"
                  checked={deliveryMethod === 'express'}
                  onChange={() => setDeliveryMethod('express')}
                  className="mr-2 accent-[#762D45]"
                />
                <span className="text-sm font-semibold text-[#292929]">Express Courier (2–4 days)</span>
                <p className="text-xs text-[#5E5751] mt-1 pl-5 tabular-nums">
                  {formatINR(BUSINESS_INFO.expressShippingFee)}
                </p>
              </label>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57] mb-2.5">
                Preferred Payment Mode
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'upi', label: 'UPI / GPay / PhonePe' },
                  { id: 'card', label: 'Credit / Debit Card' },
                  { id: 'netbanking', label: 'NetBanking' },
                  { id: 'cod', label: 'Cash on Delivery' },
                ].map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as OrderRecord['paymentMethod'])}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-medium text-center transition-colors ${
                      paymentMethod === pm.id
                        ? 'bg-[#762D45] border-[#762D45] text-white'
                        : 'bg-[#FFF9F2] border-[#D9CEC2] text-[#292929]'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] text-xs text-[#5E5751] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#315B45] shrink-0 mt-0.5" />
              <span>
                Note: Submitting creates a verified local order request and order reference ID.
                Payment settlement is confirmed directly with MagalirMart merchant channels rather
                than charging a live card here.
              </span>
            </div>
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4 sticky top-36">
          <h2 className="font-serif text-xl font-semibold text-[#292929]">Order Review</h2>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cart.map((item, idx) => {
              const prod = products.find((p) => p.id === item.productId);
              if (!prod) return null;
              return (
                <div key={idx} className="flex justify-between gap-2 text-xs">
                  <span className="text-[#4A433E]">
                    {prod.name} × {item.quantity}
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    {formatINR(prod.price * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#EFE7DD] pt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5E5751]">Subtotal</span>
              <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5E5751]">Shipping</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-[#EFE7DD]">
              <span>Total Payable</span>
              <span className="tabular-nums text-[#762D45]">{formatINR(grandTotal)}</span>
            </div>
          </div>

          {error && <p className="text-xs text-[#762D45] font-medium">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-5 rounded-xl bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Recording Order...' : 'Submit Order Request'}
          </button>
        </aside>
      </form>
    </div>
  );
}
