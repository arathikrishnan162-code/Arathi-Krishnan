import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { BUSINESS_INFO, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

interface ProductDetailPageProps {
  productId: number;
}

export function ProductDetailPage({ productId }: ProductDetailPageProps) {
  const {
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setCartDrawerOpen,
    reviews,
    addReview,
    user,
    products,
  } = useStore();

  const product = useMemo(() => products.find((p) => p.id === productId), [products, productId]);

  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'specs' | 'delivery' | 'returns'>('specs');

  // Review form
  const [revAuthor, setRevAuthor] = useState(user?.name || '');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');

  useEffect(() => {
    setSelectedImage(0);
    setZoomed(false);
    setQuantity(1);
    const defaults: Record<string, string> = {};
    product?.options?.forEach((o) => {
      if (o.values.length > 0) defaults[o.name] = o.values[0];
    });
    setSelectedOptions(defaults);
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#292929]">Product Not Found</h1>
        <p className="text-sm text-[#5E5751] mt-2">
          The requested item is unavailable or may have been moved.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-medium"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.isBestSeller)
  ).slice(0, 4);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revTitle.trim() || revComment.trim().length < 8) {
      setRevError('Please enter your name, a review headline, and at least 8 characters.');
      return;
    }
    setRevError('');
    addReview({
      productId: product.id,
      author: revAuthor.trim(),
      rating: revRating,
      title: revTitle.trim(),
      comment: revComment.trim(),
    });
    setRevTitle('');
    setRevComment('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 pb-24 md:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6B5E57] flex items-center gap-2 mb-6 flex-wrap">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#762D45]">
          Home
        </button>
        <span aria-hidden="true">/</span>
        <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#762D45]">
          Shop
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#292929] font-medium">{product.name}</span>
      </nav>

      {/* Main 2-column Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-36 space-y-3">
          <div
            onClick={() => setZoomed((z) => !z)}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomed(false)}
            className="relative aspect-square bg-white border border-[#E8DFD5] rounded-2xl overflow-hidden cursor-zoom-in"
          >
            <SafeImage
              src={product.images[selectedImage] || product.images[0]}
              alt={product.name}
              loading="eager"
              style={
                zoomed
                  ? {
                      transform: 'scale(1.85)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
              className="w-full h-full object-cover transition-transform duration-150"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 border border-[#E8DFD5] text-xs font-medium text-[#292929]">
              <ZoomIn className="w-3.5 h-3.5 text-[#762D45]" />
              <span>{zoomed ? 'Click to reset' : 'Click to zoom'}</span>
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="flex items-center gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border bg-white transition-all ${
                    selectedImage === i
                      ? 'border-[#762D45] ring-2 ring-[#762D45]/30'
                      : 'border-[#E8DFD5] opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Info */}
        <div className="lg:col-span-6 bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#6B5E57]">
              <span className="uppercase tracking-wider font-semibold text-[#762D45]">
                {product.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.subcategory}</span>
              <span aria-hidden="true">·</span>
              <span>{product.origin}</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mt-2 leading-tight">
              {product.name}
            </h1>

            <p className="text-sm text-[#5E5751] mt-1.5">
              Crafted by <span className="font-medium text-[#292929]">{product.maker}</span>
            </p>
          </div>

          <div className="py-4 border-y border-[#EFE7DD] flex items-baseline justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-semibold text-[#292929] tabular-nums">
                  {formatINR(product.price)}
                </span>
                <span className="text-xs text-[#6B5E57]">Inclusive of all taxes (MRP)</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315B45]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{product.stockLabel}</span>
            </span>
          </div>

          <p className="text-sm sm:text-base text-[#4A433E] leading-relaxed">
            {product.description}
          </p>

          {/* Options */}
          {product.options?.map((opt) => (
            <div key={opt.name}>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#292929] mb-2">
                Select {opt.name}
              </label>
              <div className="flex flex-wrap gap-2">
                {opt.values.map((val) => {
                  const active = selectedOptions[opt.name] === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }))}
                      className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#762D45] border-[#762D45] text-white'
                          : 'bg-[#FFF9F2] border-[#D9CEC2] text-[#292929] hover:border-[#762D45]'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#292929]">
                Quantity
              </span>
              <div className="inline-flex items-center border border-[#D9CEC2] rounded-lg bg-[#FFF9F2]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center text-[#292929] hover:text-[#762D45]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-10 h-10 flex items-center justify-center text-[#292929] hover:text-[#762D45]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  addToCart(product.id, quantity, selectedOptions);
                  setCartDrawerOpen(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl border-2 border-[#762D45] text-[#762D45] text-sm font-semibold hover:bg-[#762D45] hover:text-white transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Bag</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  addToCart(product.id, quantity, selectedOptions);
                  navigate('/checkout');
                }}
                className="flex-1 py-3 px-6 rounded-xl bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] transition-colors"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                  wishlisted
                    ? 'bg-[#762D45] border-[#762D45] text-white'
                    : 'bg-[#FFF9F2] border-[#D9CEC2] text-[#292929] hover:border-[#762D45]'
                }`}
              >
                <Heart className="w-5 h-5" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {/* Service Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#EFE7DD] text-xs text-[#5E5751]">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#762D45] shrink-0" />
              <span>Free shipping above {formatINR(BUSINESS_INFO.freeShippingThreshold)}</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#762D45] shrink-0" />
              <span>7-day damage return support</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#315B45] shrink-0" />
              <span>Authentic artisan sourced</span>
            </div>
          </div>

          {/* Info Tabs */}
          <div className="pt-2">
            <div className="flex gap-1 p-1 bg-[#FFF9F2] border border-[#E8DFD5] rounded-lg">
              {[
                { key: 'specs', label: 'Specifications' },
                { key: 'delivery', label: 'Delivery Info' },
                { key: 'returns', label: 'Return Policy' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key as typeof activeTab)}
                  className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                    activeTab === t.key
                      ? 'bg-white text-[#762D45] shadow-sm'
                      : 'text-[#5E5751] hover:text-[#292929]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-4 text-sm text-[#4A433E]">
              {activeTab === 'specs' && (
                <dl className="divide-y divide-[#F2EAE0]">
                  {product.specifications.map((spec) => (
                    <div key={spec.label} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#6B5E57]">{spec.label}</dt>
                      <dd className="font-medium text-[#292929] text-right">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {activeTab === 'delivery' && (
                <div className="space-y-2 leading-relaxed">
                  <p>
                    Dispatched from our partner workshops and Kanniyakumari hub within 24–48
                    business hours.
                  </p>
                  <p>
                    Standard pan-India shipping takes 4–7 working days (₹70 flat fee, complimentary
                    for orders {formatINR(BUSINESS_INFO.freeShippingThreshold)} and above).
                  </p>
                </div>
              )}

              {activeTab === 'returns' && (
                <div className="space-y-2 leading-relaxed">
                  <p>
                    Eligible for replacement or refund within 7 days of delivery if the product
                    arrives damaged, defective, or differs from your order.
                  </p>
                  <p>
                    Reach us on {BUSINESS_INFO.phone} or WhatsApp {BUSINESS_INFO.whatsapp} with your
                    Order ID.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-14 bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Customer Reviews ({productReviews.length})
            </h2>
            {productReviews.length === 0 ? (
              <p className="text-sm text-[#5E5751] mt-3">
                No verified customer reviews have been published for {product.name} yet. Be the
                first to share honest feedback after experiencing this craft.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {productReviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#C6A15B]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-[#6B5E57]">{rev.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#292929] mt-2">{rev.title}</h3>
                    <p className="text-sm text-[#4A433E] mt-1">{rev.comment}</p>
                    <p className="text-xs text-[#6B5E57] mt-2">Reviewed by {rev.author}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Write a review */}
          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-5 bg-[#FFF9F2] border border-[#E8DFD5] rounded-xl p-5 space-y-3.5"
          >
            <h3 className="font-serif text-xl font-semibold text-[#292929]">Write a Review</h3>
            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">Your Name</label>
              <input
                type="text"
                value={revAuthor}
                onChange={(e) => setRevAuthor(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRevRating(n)}
                    aria-label={`${n} stars`}
                    className="p-1 text-[#C6A15B]"
                  >
                    <Star className="w-5 h-5" fill={n <= revRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">Headline</label>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Summarize your experience"
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">Your Review</label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share quality, finish, or fit details..."
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>

            {revError && <p className="text-xs text-[#762D45]">{revError}</p>}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] transition-colors"
            >
              Submit Review
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      <section className="mt-14">
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#292929] mb-6">
          You May Also Like
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {relatedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Mobile Sticky Purchase Bar */}
      <div className="md:hidden fixed bottom-14 inset-x-0 z-30 bg-white border-t border-[#E8DFD5] px-4 py-2 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#6B5E57]">Price</p>
          <p className="text-base font-semibold text-[#292929] tabular-nums">
            {formatINR(product.price)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              addToCart(product.id, quantity, selectedOptions);
              setCartDrawerOpen(true);
            }}
            className="px-4 py-2 rounded-lg border border-[#762D45] text-[#762D45] text-xs font-semibold"
          >
            Add to Bag
          </button>
          <button
            type="button"
            onClick={() => {
              addToCart(product.id, quantity, selectedOptions);
              navigate('/checkout');
            }}
            className="px-4 py-2 rounded-lg bg-[#762D45] text-white text-xs font-semibold"
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
