import React, { useState } from 'react';
import { ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_INFO, FAQ_ITEMS, JOURNAL_ARTICLES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-12">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-8 sm:p-12 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            About MagalirMart
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929]">
            A Space for Cultural Exuberance & Women’s Enterprise
          </h1>
          <p className="text-sm sm:text-base text-[#4A433E] leading-relaxed">
            MagalirMart draws you into the enchanting world of Indian tradition and craftsmanship.
            From eco-friendly products such as woodwork, bags, and baskets made from intricately
            woven natural fibres to metal art, handloom textiles, and natural wellness essentials,
            our endeavour is to promote traditional craftsmanship and maximize its potential.
          </p>
          <p className="text-sm sm:text-base text-[#4A433E] leading-relaxed">
            Headquartered in Kanniyakumari, Tamil Nadu, we partner with women entrepreneurs, rural
            Self-Help Groups (SHGs), and local artisan units so every household purchase creates
            dignified livelihoods.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134]"
            >
              Explore Our Catalog
            </button>
            <button
              type="button"
              onClick={() => navigate('/sell')}
              className="px-6 py-2.5 rounded-lg border border-[#315B45] text-[#315B45] text-sm font-semibold hover:bg-[#315B45] hover:text-white transition-colors"
            >
              Partner as a Seller
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[280px]">
          <SafeImage
            src="/assets/catalog/prod-60-palm-basket-1.jpg"
            alt="Traditional woven palm leaf handicrafts"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || message.trim().length < 10) {
      setError('Please enter your name, a valid email, and a message of at least 10 characters.');
      return;
    }
    setError('');
    setSent(true);
    showToast('Your message has been recorded for our customer support team.');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
          Customer Support
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mt-1">
          Contact MagalirMart
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-[#292929]">Store & Support Desk</h2>
          <div className="space-y-4 text-sm text-[#4A433E]">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#762D45] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#292929]">Store Address</p>
                <p className="mt-0.5">{BUSINESS_INFO.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#762D45] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#292929]">Store Hours</p>
                <p className="mt-0.5">{BUSINESS_INFO.hoursWeekday}</p>
                <p>{BUSINESS_INFO.hoursWeekend}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#762D45] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#292929]">Call Us</p>
                <p className="mt-0.5">{BUSINESS_INFO.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-[#315B45] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#292929]">WhatsApp Support</p>
                <p className="mt-0.5">{BUSINESS_INFO.whatsapp}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#292929] mb-4">
            Send an Inquiry
          </h2>

          {sent && (
            <div className="mb-4 p-4 rounded-xl bg-[#315B45]/10 border border-[#315B45]/25 text-sm text-[#315B45]">
              Thank you for writing to MagalirMart. For urgent order support, please call{' '}
              {BUSINESS_INFO.phone}.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">Your Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Order help, bulk gifting, or artisan inquiry"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>
            {error && <p className="text-xs text-[#762D45]">{error}</p>}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134]"
            >
              <Mail className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">Help Center</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mt-1">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, i) => {
          const open = openIdx === i;
          return (
            <div key={item.q} className="bg-white border border-[#E8DFD5] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : i)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[#292929]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#762D45] shrink-0 transition-transform ${
                    open ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {open && (
                <div className="px-5 pb-4 text-sm text-[#5E5751] leading-relaxed border-t border-[#F2EAE0] pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function JournalPage() {
  const [activeArticle, setActiveArticle] = useState(JOURNAL_ARTICLES[0]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
          MagalirMart Journal
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mt-1">
          Stories of Craft, Sustainability & Tradition
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 bg-white border border-[#E8DFD5] rounded-2xl overflow-hidden">
          <div className="aspect-[16/9] bg-[#FBF6EE]">
            <SafeImage
              src={activeArticle.image}
              alt={activeArticle.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-9 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#6B5E57]">
              <span className="font-semibold text-[#762D45]">{activeArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span>{activeArticle.readTime}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#292929]">
              {activeArticle.title}
            </h2>
            <div className="space-y-4 text-sm sm:text-base text-[#4A433E] leading-relaxed">
              {activeArticle.body.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </div>
        </article>

        <aside className="lg:col-span-4 space-y-4">
          <h3 className="font-serif text-xl font-semibold text-[#292929]">More Stories</h3>
          {JOURNAL_ARTICLES.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setActiveArticle(art)}
              className={`w-full text-left p-4 rounded-xl border transition-colors flex gap-3.5 ${
                activeArticle.id === art.id
                  ? 'bg-white border-[#762D45]'
                  : 'bg-white border-[#E8DFD5] hover:border-[#762D45]'
              }`}
            >
              <SafeImage
                src={art.image}
                alt={art.title}
                className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#FBF6EE]"
              />
              <div>
                <p className="text-[11px] font-semibold text-[#762D45]">{art.category}</p>
                <p className="text-sm font-semibold text-[#292929] line-clamp-2 mt-0.5">
                  {art.title}
                </p>
              </div>
            </button>
          ))}
        </aside>
      </div>
    </div>
  );
}

export function PolicyPage({ type }: { type: 'shipping' | 'return' | 'privacy' | 'terms' }) {
  const configs = {
    shipping: {
      title: 'Shipping & Delivery Information',
      sections: [
        {
          heading: 'Dispatch & Handling',
          body: 'Orders are prepared and dispatched from our Kanniyakumari store and partner artisan units within 1–2 business days.',
        },
        {
          heading: 'Shipping Rates in India',
          body: 'Orders totaling ₹999 or more qualify for complimentary standard shipping across India. Orders under ₹999 carry a ₹70 standard shipping charge or ₹140 for express dispatch.',
        },
        {
          heading: 'Delivery Timelines',
          body: 'South India deliveries typically arrive in 2–4 working days; rest of India deliveries take 4–7 working days depending on courier coverage.',
        },
      ],
    },
    return: {
      title: 'Return & Refund Policy',
      sections: [
        {
          heading: '7-Day Return Window',
          body: 'If an item arrives damaged in transit, defective, or mismatched from your order, please contact us within 7 days of delivery with photos and your Order ID.',
        },
        {
          heading: 'Eligibility',
          body: 'Returned items must be unused, unwashed, and accompanied by original packaging. Due to hygiene considerations, used personal care items cannot be returned unless damaged on arrival.',
        },
        {
          heading: 'Support Contact',
          body: `Reach our support desk on ${BUSINESS_INFO.phone} or WhatsApp ${BUSINESS_INFO.whatsapp} during store hours (${BUSINESS_INFO.hoursWeekday}).`,
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          heading: 'Information We Collect',
          body: 'When you browse, save a wishlist, place an order request, or apply to become a seller, we collect only the contact and delivery details necessary to fulfill your request.',
        },
        {
          heading: 'How We Use Your Details',
          body: 'Your address, phone number, and email are used strictly for order coordination, delivery updates, and customer support. We do not sell customer data to third parties.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      sections: [
        {
          heading: 'Marketplace Overview',
          body: 'MagalirMart connects shoppers with independent women entrepreneurs, Self-Help Groups (SHGs), and traditional Indian craftspeople. Natural fibre and hand-carved items may carry subtle artisanal variations.',
        },
        {
          heading: 'Pricing & Availability',
          body: 'All prices are listed in Indian Rupees (INR). Product availability is subject to batch stock from artisan workshops.',
        },
      ],
    },
  };

  const doc = configs[type];

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-10 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            MagalirMart Policies
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">{doc.title}</h1>
        </div>
        <div className="space-y-5">
          {doc.sections.map((s) => (
            <section key={s.heading} className="space-y-1.5">
              <h2 className="font-serif text-xl font-semibold text-[#292929]">{s.heading}</h2>
              <p className="text-sm text-[#4A433E] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
