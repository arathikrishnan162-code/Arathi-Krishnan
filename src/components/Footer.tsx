import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_INFO, CATEGORIES } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, subscribeNewsletter, newsletterEmail, categories } = useStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    subscribeNewsletter(email.trim());
    setEmail('');
  };

  return (
    <footer className="bg-[#292929] text-[#FFF9F2] mt-16 pb-16 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand & Contact */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-white">MagalirMart</h2>
          <p className="text-sm text-[#E8DFD5]/80 leading-relaxed max-w-sm">
            Empowering Women. Celebrating Tradition. Shopping for Everyone. A curated Indian
            marketplace connecting women entrepreneurs, Self-Help Groups (SHGs), and traditional
            artisans with households everywhere.
          </p>

          <div className="space-y-2.5 pt-2 text-xs text-[#E8DFD5]/85">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
              <span>{BUSINESS_INFO.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C6A15B] shrink-0" />
              <a href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`} className="hover:text-white">
                {BUSINESS_INFO.phone}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-[#C6A15B] shrink-0" />
              <span>WhatsApp: {BUSINESS_INFO.whatsapp}</span>
            </div>
            <p className="text-[11px] text-[#E8DFD5]/65 pl-6">
              {BUSINESS_INFO.hoursWeekday} · {BUSINESS_INFO.hoursWeekend}
            </p>
          </div>
        </div>

        {/* Shop Categories */}
        <div className="lg:col-span-2">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C6A15B] mb-4">
            Shop Categories
          </h3>
          <ul className="space-y-2 text-sm text-[#E8DFD5]/80">
            {(categories.length > 0 ? categories : CATEGORIES).slice(0, 8).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/category/${cat.slug}`)}
                  className="hover:text-white transition-colors text-left"
                >
                  {cat.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Customer & Seller */}
        <div className="lg:col-span-3">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C6A15B] mb-4">
            Support & Policies
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#E8DFD5]/80">
            <button type="button" onClick={() => navigate('/about')} className="text-left hover:text-white">
              About Us
            </button>
            <button type="button" onClick={() => navigate('/contact')} className="text-left hover:text-white">
              Contact Us
            </button>
            <button type="button" onClick={() => navigate('/orders')} className="text-left hover:text-white">
              My Orders
            </button>
            <button type="button" onClick={() => navigate('/track-order')} className="text-left hover:text-white">
              Track Order
            </button>
            <button type="button" onClick={() => navigate('/faq')} className="text-left hover:text-white">
              FAQ
            </button>
            <button type="button" onClick={() => navigate('/journal')} className="text-left hover:text-white">
              Journal
            </button>
            <button type="button" onClick={() => navigate('/shipping-policy')} className="text-left hover:text-white">
              Shipping Policy
            </button>
            <button type="button" onClick={() => navigate('/return-policy')} className="text-left hover:text-white">
              Return & Refund
            </button>
            <button type="button" onClick={() => navigate('/privacy-policy')} className="text-left hover:text-white">
              Privacy Policy
            </button>
            <button type="button" onClick={() => navigate('/terms')} className="text-left hover:text-white">
              Terms & Conditions
            </button>
            <button
              type="button"
              onClick={() => navigate('/sell')}
              className="col-span-2 text-left text-[#F5D9A6] font-medium hover:underline pt-1"
            >
              Sell on MagalirMart (Women & SHGs) →
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="col-span-2 text-left text-[#E8DFD5]/75 hover:text-white hover:underline text-xs pt-0.5"
            >
              Admin Panel
            </button>
          </div>
        </div>

        {/* Newsletter & Payments */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
            Stay Connected
          </h3>
          <p className="text-xs text-[#E8DFD5]/75 leading-relaxed">
            Receive new artisan releases, seasonal handloom collections, and community stories.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
            <div className="flex items-center bg-[#363636] border border-white/15 rounded-lg overflow-hidden focus-within:border-[#C6A15B]">
              <Mail className="w-4 h-4 text-[#C6A15B] ml-3 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Newsletter email"
                className="flex-1 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/45 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#762D45] hover:bg-[#5C2134] text-white text-xs font-semibold transition-colors shrink-0"
              >
                Join
              </button>
            </div>
            {error && <p className="text-xs text-[#DDA6A7]">{error}</p>}
            {newsletterEmail && (
              <p className="text-xs text-[#A3D4B7]">
                Subscribed: {newsletterEmail}
              </p>
            )}
          </form>

          <div className="pt-2">
            <p className="text-[11px] uppercase tracking-wider text-[#E8DFD5]/60 mb-2">
              Accepted Indian Payment Options
            </p>
            <div className="flex flex-wrap gap-2 text-[11px] text-[#E8DFD5]/85">
              <span>UPI</span>
              <span aria-hidden="true">·</span>
              <span>RuPay</span>
              <span aria-hidden="true">·</span>
              <span>Visa</span>
              <span aria-hidden="true">·</span>
              <span>Mastercard</span>
              <span aria-hidden="true">·</span>
              <span>NetBanking</span>
              <span aria-hidden="true">·</span>
              <span>Cash on Delivery</span>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-1 text-xs text-[#E8DFD5]/75">
            <a href="https://magalirmart.in/" target="_blank" rel="noreferrer" className="hover:text-white">
              Live Portal
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={`https://wa.me/${BUSINESS_INFO.whatsappRaw}`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              WhatsApp
            </a>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => navigate('/contact')} className="hover:text-white">
              Help Desk
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#E8DFD5]/60">
          <p>© {new Date().getFullYear()} MagalirMart · Kanniyakumari, Tamil Nadu, India.</p>
          <p>Supporting Women Entrepreneurs, Local Artisans & Self-Help Groups.</p>
        </div>
      </div>
    </footer>
  );
}
