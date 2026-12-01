import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Leaf,
  Lock,
  Mail,
  MessageSquarePlus,
  Star,
} from 'lucide-react';
import {
  BUSINESS_INFO,
  CATEGORIES,
  FEATURED_COLLECTIONS,
  HERO_SLIDES,
  PRODUCTS,
  formatINR,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function HomePage() {
  const { navigate, subscribeNewsletter, newsletterEmail, reviews } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [emailInput, setEmailInput] = useState('');
  const [emailErr, setEmailErr] = useState('');
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const homeCategories = CATEGORIES.filter((c) => c.featured).slice(0, 8);
  const bestSellers = PRODUCTS.filter((p) => p.isBestSeller).slice(0, 8);
  const newArrivals = PRODUCTS.filter((p) => p.isNewArrival);
  const communityProducts = PRODUCTS.filter((p) => p.isCommunityProduct).slice(0, 4);

  const scrollCarousel = (dir: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const delta = dir === 'left' ? -340 : 340;
    carouselRef.current.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.trim())) {
      setEmailErr('Please enter a valid email address.');
      return;
    }
    setEmailErr('');
    subscribeNewsletter(emailInput.trim());
    setEmailInput('');
  };

  const benefits = [
    {
      icon: HeartHandshake,
      title: 'Supporting Women Entrepreneurs',
      desc: 'Every order channels revenue directly to women founders and regional Self-Help Groups.',
    },
    {
      icon: Leaf,
      title: 'Authentic Local Products',
      desc: 'Handcrafted coconut shellware, palmyra weaves, and traditional Tamil Nadu textiles.',
    },
    {
      icon: Award,
      title: 'Quality & Trusted Shopping',
      desc: 'Curated, inspected catalog backed by clear policies and responsive Kanniyakumari support.',
    },
    {
      icon: Lock,
      title: 'Transparent Checkout',
      desc: 'Honest INR pricing with UPI, cards, NetBanking, and Cash on Delivery options.',
    },
  ];

  return (
    <div className="space-y-16 lg:space-y-20">
      {/* Section 1: Hero Banner Slider */}
      <section aria-label="Featured MagalirMart Collections" className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-5">
        <div className="relative rounded-2xl overflow-hidden border border-[#E8DFD5] bg-[#292929] min-h-[430px] lg:min-h-[520px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-14 flex flex-col justify-center bg-gradient-to-br from-[#4D1B2C] via-[#762D45] to-[#5C2134] text-[#FFF9F2] z-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5D9A6]">
              {currentSlide.eyebrow}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.15] mt-3 text-white">
              {currentSlide.headline}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#FFF9F2]/85 leading-relaxed max-w-xl">
              {currentSlide.subheadline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(currentSlide.primaryCta.route)}
                className="px-6 py-3 rounded-lg bg-[#FFF9F2] text-[#762D45] text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap"
              >
                {currentSlide.primaryCta.label}
              </button>
              <button
                type="button"
                onClick={() => navigate(currentSlide.secondaryCta.route)}
                className="px-6 py-3 rounded-lg border border-[#FFF9F2]/40 text-[#FFF9F2] text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {currentSlide.secondaryCta.label}
              </button>
            </div>

            {/* Slider Controls */}
            <div className="mt-8 pt-5 border-t border-white/15 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      slideIdx === idx ? 'w-7 bg-[#F5D9A6]' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous hero banner"
                  onClick={() =>
                    setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                  }
                  className="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center text-white hover:bg-white/10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next hero banner"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                  className="w-9 h-9 rounded-full border border-white/25 flex items-center justify-center text-white hover:bg-white/10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Real MagalirMart Banner Image Column */}
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-[#3A1723]">
            <SafeImage
              src={currentSlide.image}
              alt={currentSlide.headline}
              loading="eager"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#5C2134]/40 lg:to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 flex items-center justify-between text-white">
              <div className="bg-black/55 backdrop-blur-sm px-4 py-2.5 rounded-lg border border-white/15">
                <p className="text-[11px] uppercase tracking-wider text-[#F5D9A6]">
                  From Kanniyakumari to Every Home
                </p>
                <p className="text-xs font-medium mt-0.5">
                  Handloom Sarees · Coconut Shell Craft · Eco Living
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Shopping Benefits */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="bg-white border border-[#E8DFD5] rounded-xl p-5 flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FFF9F2] border border-[#E8DFD5] text-[#762D45] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="font-sans text-sm font-semibold text-[#292929]">{b.title}</h2>
                  <p className="text-xs text-[#5E5751] mt-1 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Shop by Category */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
              Curated Departments
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#762D45] hover:underline self-start sm:self-auto"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
          {homeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="group text-left bg-white border border-[#E8DFD5] rounded-xl overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-[#FBF6EE] overflow-hidden">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-2 w-full">
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#292929] group-hover:text-[#762D45]">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#6B5E57] mt-0.5">Shop Now</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#762D45] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 4: Best Sellers */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
              Customer Favourites
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
              Best Sellers from Our Makers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#762D45] hover:underline self-start sm:self-auto"
          >
            <span>View All {PRODUCTS.length} Products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Section 5: Empowering Women Entrepreneurs */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="bg-[#315B45] text-[#FFF9F2] rounded-2xl overflow-hidden border border-[#264836] grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E6D5A9]">
              Our Mission & Impact
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-white mt-2 leading-tight">
              Every Purchase Supports a Woman’s Dream
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#FFF9F2]/85 leading-relaxed max-w-xl">
              Discover products made with passion by women entrepreneurs, talented artisans, and
              Self-Help Groups. From Kanniyakumari coastal shell carvers to handloom weavers,
              MagalirMart connects heritage skills directly with conscious Indian families.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-6 py-3 rounded-lg bg-[#FFF9F2] text-[#315B45] text-sm font-semibold hover:bg-white transition-colors"
              >
                Discover Their Stories
              </button>
              <button
                type="button"
                onClick={() => navigate('/sell')}
                className="px-6 py-3 rounded-lg border border-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors"
              >
                Sell on MagalirMart
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[260px] lg:min-h-full grid grid-cols-2 gap-0.5 bg-[#264836]">
            <SafeImage
              src="/assets/catalog/prod-60-palm-basket-1.jpg"
              alt="Hand-plaited palm leaf basket"
              className="w-full h-full object-cover"
            />
            <SafeImage
              src="/assets/catalog/prod-50-coconut-teacup.png"
              alt="Handcrafted coconut shell cups"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 6: Featured Collections */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Handpicked Edits
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
            Featured Collections
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
          {FEATURED_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => navigate(`/category/${col.categorySlug}`)}
              className="group relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#E8DFD5] text-left"
            >
              <SafeImage
                src={col.image}
                alt={col.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                <h3 className="font-serif text-2xl font-semibold">{col.title}</h3>
                <p className="text-xs text-white/85 mt-1">{col.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 7: New Arrivals Horizontal Carousel */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
              Fresh from Workshops & Looms
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
              New Arrivals
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Scroll new arrivals left"
              onClick={() => scrollCarousel('left')}
              className="w-9 h-9 rounded-full border border-[#D9CEC2] bg-white hover:border-[#762D45] flex items-center justify-center text-[#292929]"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Scroll new arrivals right"
              onClick={() => scrollCarousel('right')}
              className="w-9 h-9 rounded-full border border-[#D9CEC2] bg-white hover:border-[#762D45] flex items-center justify-center text-[#292929]"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop?sort=latest')}
              className="ml-2 px-4 py-2 rounded-lg border border-[#762D45] text-[#762D45] text-xs font-semibold hover:bg-[#762D45] hover:text-white transition-colors whitespace-nowrap"
            >
              View All
            </button>
          </div>
        </div>

        <div
          ref={carouselRef}
          className="flex gap-5 overflow-x-auto no-scrollbar pb-2 snap-x"
        >
          {newArrivals.map((product) => (
            <div key={product.id} className="w-[270px] sm:w-[290px] shrink-0 snap-start">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </section>

      {/* Section 8: Special Offers & Seasonal Value */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[260px]">
            <SafeImage
              src="/assets/catalog/banner-saree-1.png"
              alt="MagalirMart Festive Saree Collection"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center bg-[#FBF6EE]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
              Honest Direct-from-Maker Pricing
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-2">
              Handloom Sarees Starting at ₹799 & Complimentary Pan-India Shipping Above ₹999
            </h2>
            <p className="text-sm text-[#5E5751] mt-3 leading-relaxed">
              By partnering directly with women weaving collectives and coastal craft units,
              MagalirMart keeps traditional Pattu sarees, printed kurtis, and zero-plastic homeware
              at transparent everyday MRPs.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/category/fashion')}
                className="px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-medium hover:bg-[#5C2134] transition-colors"
              >
                Shop Festive Sarees
              </button>
              <button
                type="button"
                onClick={() => navigate('/category/eco-green')}
                className="px-5 py-2.5 rounded-lg border border-[#D9CEC2] bg-white text-[#292929] text-sm font-medium hover:border-[#762D45] transition-colors"
              >
                Explore Eco Green from ₹149
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Community Products & SHGs */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#315B45]">
              Self-Help Groups & Rural Artisans
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
              Community Products
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/category/community-products')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#315B45] hover:underline"
          >
            <span>Explore SHG Marketplace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          {communityProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Section 10: Customer Reviews & Community Transparency */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#EFE7DD]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
                Verified Shopper Feedback
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#292929] mt-1">
                Customer Reviews
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/product/68')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#762D45] text-[#762D45] text-xs font-semibold hover:bg-[#762D45] hover:text-white transition-colors self-start"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Write a Product Review</span>
            </button>
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
              {reviews.slice(0, 3).map((rev) => {
                const prod = PRODUCTS.find((p) => p.id === rev.productId);
                return (
                  <div key={rev.id} className="bg-[#FFF9F2] border border-[#E8DFD5] rounded-xl p-5">
                    <div className="flex items-center gap-1 text-[#C6A15B]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <h3 className="text-sm font-semibold text-[#292929] mt-2.5">{rev.title}</h3>
                    <p className="text-sm text-[#5E5751] mt-1.5 leading-relaxed">{rev.comment}</p>
                    <p className="text-xs text-[#6B5E57] mt-3">
                      {rev.author} · {rev.createdAt}
                      {prod ? ` · ${prod.name}` : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="md:col-span-2">
                <p className="text-sm text-[#4A433E] leading-relaxed">
                  We publish only authentic shopper reviews submitted directly on product pages—never
                  invented testimonials. Browse any craft or apparel item to read product
                  specifications and share your own experience after shopping with our women
                  artisan partners.
                </p>
              </div>
              <div className="bg-[#FFF9F2] border border-[#E8DFD5] rounded-xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#292929]">Kanniyakumari Flagship</p>
                  <p className="text-xs text-[#5E5751] mt-0.5">Direct Artisan Verification</p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-[#315B45] shrink-0" />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 11: Newsletter */}
      <section className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <div className="bg-[#F5ECE1] border border-[#E2D4C3] rounded-2xl p-8 sm:p-12 text-center max-w-4xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Artisan Dispatches & Seasonal Releases
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#292929] mt-2">
            Stay Connected with MagalirMart
          </h2>
          <p className="text-sm text-[#5E5751] mt-2 max-w-lg mx-auto">
            Receive updates when women Self-Help Groups and handloom weavers introduce new seasonal
            creations.
          </p>

          <form
            onSubmit={handleNewsletter}
            className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
          >
            <div className="flex-1 flex items-center bg-white border border-[#D9CEC2] rounded-lg px-3 focus-within:border-[#762D45]">
              <Mail className="w-4 h-4 text-[#762D45] mr-2 shrink-0" />
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="w-full py-2.5 text-sm text-[#292929] placeholder:text-[#8C7F77] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] transition-colors whitespace-nowrap"
            >
              Subscribe
            </button>
          </form>
          {emailErr && <p className="text-xs text-[#762D45] mt-2">{emailErr}</p>}
          {newsletterEmail && !emailErr && (
            <p className="text-xs text-[#315B45] font-medium mt-2">
              You are subscribed with {newsletterEmail}.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
