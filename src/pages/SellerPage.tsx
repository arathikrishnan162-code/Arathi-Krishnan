import React, { useState } from 'react';
import {
  CheckCircle2,
  HandHeart,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { uploadToSupabaseStorage } from '../lib/supabaseClient';
import { SellerApplication } from '../types/store';

export function SellerPage() {
  const {
    submitSellerApplication,
    sellerApplications,
    user,
    userRole,
    sellerProfile,
    supabaseConfigured,
    categories,
    navigate,
  } = useStore();

  const [businessName, setBusinessName] = useState(sellerProfile?.business_name || '');
  const [contactPerson, setContactPerson] = useState(
    sellerProfile?.contact_person || user?.name || ''
  );
  const [phone, setPhone] = useState(sellerProfile?.phone || user?.phone || '');
  const [email, setEmail] = useState(sellerProfile?.email || user?.email || '');
  const [location, setLocation] = useState(sellerProfile?.location || '');
  const [category, setCategory] = useState(
    sellerProfile?.primary_category || categories[0]?.name || 'Handicrafts'
  );
  const [sellerType, setSellerType] = useState<SellerApplication['sellerType']>(
    (sellerProfile?.seller_type as SellerApplication['sellerType']) || 'Woman Entrepreneur'
  );
  const [description, setDescription] = useState(sellerProfile?.description || '');
  const [sampleImageFile, setSampleImageFile] = useState<File | null>(null);
  const [sampleImagePreview, setSampleImagePreview] = useState<string | null>(null);
  const [sampleImageName, setSampleImageName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<SellerApplication | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSampleImageFile(file);
    setSampleImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSampleImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !contactPerson.trim() || !location.trim()) {
      setError('Please enter your business/SHG name, contact person, and city/district.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ''))) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (description.trim().length < 20) {
      setError('Please describe your products and craft process in at least 20 characters.');
      return;
    }

    if (supabaseConfigured && !user) {
      setError('Please sign in or register an account first so your seller profile links securely.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      let sampleImageUrl: string | undefined;
      if (sampleImageFile && supabaseConfigured && user?.id) {
        const uploaded = await uploadToSupabaseStorage('seller-samples', user.id, sampleImageFile);
        if (uploaded.path) {
          sampleImageUrl = uploaded.path;
        }
      }

      const record = await submitSellerApplication({
        businessName: businessName.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        email: email.trim(),
        location: location.trim(),
        category,
        sellerType,
        description: description.trim(),
        sampleImageName: sampleImageName || undefined,
        sampleImageUrl,
      });
      setSubmittedApp(record);
      setSampleImageFile(null);
      setSampleImagePreview(null);
      setSampleImageName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit seller application.');
    } finally {
      setSubmitting(false);
    }
  };

  const sellerBenefits = [
    {
      icon: Store,
      title: 'Dedicated Digital Storefront',
      desc: 'Showcase handwoven textiles, crafts, or natural foods to customers across India.',
    },
    {
      icon: HandHeart,
      title: 'SHG & Women-First Onboarding',
      desc: 'Guided catalog listing support tailored for rural Self-Help Groups and home makers.',
    },
    {
      icon: TrendingUp,
      title: 'Fair Direct Pricing',
      desc: 'Transparent product listing without hidden middleman markups.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Quality Curation',
      desc: 'Manual onboarding verification builds lasting shopper trust in every maker’s work.',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-12">
      {/* Hero Banner */}
      <section className="bg-[#762D45] text-[#FFF9F2] rounded-2xl p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F5D9A6]">
            Women Entrepreneur Ecosystem
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-white leading-tight">
            Sell on MagalirMart – Grow Your Business
          </h1>
          <p className="text-sm sm:text-base text-[#FFF9F2]/85 leading-relaxed max-w-2xl">
            Are you a woman entrepreneur, artisan collective, home-based producer, or Self-Help
            Group (SHG)? Express your interest to partner with MagalirMart and bring your authentic
            creations to conscious households across India.
          </p>
          {(userRole === 'seller' || userRole === 'admin' || sellerProfile) && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/seller/dashboard')}
                className="px-5 py-2.5 rounded-lg bg-[#FFF9F2] text-[#762D45] text-sm font-semibold hover:bg-white transition-colors"
              >
                Open Seller Portal
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white/10 border border-white/20 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#F5D9A6] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Onboarding Process</span>
          </div>
          <ol className="space-y-2 text-sm text-white/90 list-decimal list-inside">
            <li>Sign in and submit your business profile & sample product photo below.</li>
            <li>Our Kanniyakumari team reviews quality & craft alignment.</li>
            <li>Once approved, manage products, stock, and orders in your Seller Portal.</li>
          </ol>
        </div>
      </section>

      {/* Seller Benefits */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {sellerBenefits.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="bg-white border border-[#E8DFD5] rounded-xl p-5">
              <div className="w-10 h-10 rounded-lg bg-[#FFF9F2] border border-[#E8DFD5] text-[#762D45] flex items-center justify-center mb-3">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="font-sans text-sm font-semibold text-[#292929]">{b.title}</h2>
              <p className="text-xs text-[#5E5751] mt-1 leading-relaxed">{b.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Form + Direct Help */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#292929]">
            Seller Expression of Interest Form
          </h2>
          <p className="text-sm text-[#5E5751] mt-1">
            Submitting this form records your interest for manual verification by MagalirMart—no
            automatic store activation occurs without team review.
          </p>

          {supabaseConfigured && !user && (
            <div className="mt-4 p-4 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A433E]">
              <span>Sign in with your email to link your seller application to your account.</span>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-3.5 py-1.5 rounded-lg bg-[#762D45] text-white font-semibold"
              >
                Sign In / Register
              </button>
            </div>
          )}

          {sellerProfile && (
            <div className="mt-5 p-4 rounded-xl bg-[#315B45]/10 border border-[#315B45]/30 text-sm text-[#292929] flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[#315B45]">
                  Seller Profile Status: {sellerProfile.verification_status.toUpperCase()}
                </p>
                <p className="text-xs text-[#4A433E] mt-1">
                  {sellerProfile.business_name} · {sellerProfile.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/seller/dashboard')}
                className="px-3.5 py-1.5 rounded-lg bg-[#315B45] text-white text-xs font-semibold shrink-0"
              >
                Seller Portal
              </button>
            </div>
          )}

          {submittedApp && (
            <div className="mt-5 p-4 rounded-xl bg-[#315B45]/10 border border-[#315B45]/30 text-sm text-[#292929] flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#315B45] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#315B45]">
                  Application #{submittedApp.id} — Submitted for Onboarding Review
                </p>
                <p className="text-xs text-[#4A433E] mt-1">
                  Thank you, {submittedApp.contactPerson}. Our onboarding coordinator will contact{' '}
                  {submittedApp.phone} during store hours ({BUSINESS_INFO.hoursWeekday}).
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Business / SHG Name *
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Nanjil Women Craft SHG"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Seller Type *
                </label>
                <select
                  value={sellerType}
                  onChange={(e) =>
                    setSellerType(e.target.value as SellerApplication['sellerType'])
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                >
                  <option value="Woman Entrepreneur">Woman Entrepreneur</option>
                  <option value="Self-Help Group (SHG)">Self-Help Group (SHG)</option>
                  <option value="Artisan Collective">Artisan Collective</option>
                  <option value="Home-Based Producer">Home-Based Producer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Contact Person *
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Mobile / WhatsApp (10 digits) *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9488522966"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maker@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  City / District & State *
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Nagercoil, Tamil Nadu"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Primary Product Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Business & Product Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us about your crafts, materials, monthly production capacity, and artisan team..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#292929] mb-1.5">
                  Sample Product Photo (Optional)
                </label>
                <label className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-[#C6A15B] bg-[#FFF9F2] cursor-pointer hover:bg-[#F5ECE1]/50">
                  <ImagePlus className="w-5 h-5 text-[#762D45] shrink-0" />
                  <span className="text-xs text-[#5E5751]">
                    {sampleImageName || 'Choose a JPG or PNG image of your handcrafted product'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {sampleImagePreview && (
                  <img
                    src={sampleImagePreview}
                    alt="Uploaded sample preview"
                    className="mt-3 w-28 h-28 rounded-lg object-cover border border-[#E8DFD5]"
                  />
                )}
              </div>
            </div>

            {error && <p className="text-xs text-[#762D45] font-medium">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Seller Application'}
            </button>
          </form>
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-[#FFF9F2] border border-[#E8DFD5] rounded-2xl p-6 space-y-3">
            <h3 className="font-serif text-xl font-semibold text-[#292929]">
              Direct Artisan Desk
            </h3>
            <p className="text-sm text-[#5E5751] leading-relaxed">
              Prefer speaking directly in Tamil or English? Reach our Kanniyakumari SHG support
              desk:
            </p>
            <p className="text-sm font-medium text-[#292929]">Phone: {BUSINESS_INFO.phone}</p>
            <p className="text-sm font-medium text-[#292929]">WhatsApp: {BUSINESS_INFO.whatsapp}</p>
            <p className="text-xs text-[#6B5E57]">{BUSINESS_INFO.address}</p>
          </div>

          {sellerApplications.length > 0 && (
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#292929]">
                Your Submitted Applications
              </h3>
              <div className="space-y-3">
                {sellerApplications.map((app) => (
                  <div key={app.id} className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5]">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-[#762D45] tabular-nums">#{app.id}</span>
                      <span className="text-[#315B45] font-medium">{app.status}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#292929] mt-1">{app.businessName}</p>
                    <p className="text-xs text-[#5E5751]">
                      {app.sellerType} · {app.category}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
