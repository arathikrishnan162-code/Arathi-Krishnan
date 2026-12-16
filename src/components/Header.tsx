import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Headphones,
  Heart,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { BUSINESS_INFO, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { CategoryItem } from '../types/store';
import { SafeImage } from './SafeImage';

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Fashion', slug: 'fashion' },
  { label: 'Beauty & Care', slug: 'beauty-care' },
  { label: 'Home & Living', slug: 'home-living' },
  { label: 'Eco Green', slug: 'eco-green' },
  { label: 'Handicrafts', slug: 'handicrafts' },
  { label: 'Babies & Kids', slug: 'babies-kids' },
  { label: 'Traditional Collection', slug: 'traditional' },
  { label: 'Community Products', slug: 'community-products' },
  { label: 'Self-Help Groups', slug: 'self-help-groups' },
  { label: 'Native Special', slug: 'native-special' },
  { label: 'Offers', path: '/shop?filter=offers' },
];

export function Header() {
  const {
    currentPath,
    navigate,
    searchQuery,
    setSearchQuery,
    searchCategory,
    setSearchCategory,
    cartCount,
    cartSubtotal,
    wishlist,
    setCartDrawerOpen,
    user,
    userRole,
    sellerProfile,
    products,
    categories,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMegaCat, setActiveMegaCat] = useState<CategoryItem | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => {
      const catOk =
        searchCategory === 'all' ||
        p.category.toLowerCase() === searchCategory.toLowerCase();
      return (
        catOk &&
        (p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.maker.toLowerCase().includes(q))
      );
    }).slice(0, 5);
  }, [products, searchQuery, searchCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    if (searchCategory !== 'all') {
      const cat = categories.find((c) => c.name.toLowerCase() === searchCategory.toLowerCase());
      if (cat) {
        navigate(`/category/${cat.slug}`);
        return;
      }
    }
    navigate('/shop');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFF9F2] border-b border-[#E8DFD5]">
      {/* Slim Top Announcement Bar */}
      <div className="bg-[#762D45] text-[#FFF9F2] text-xs py-1.5 px-4">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <p className="truncate font-medium tracking-wide">
            {BUSINESS_INFO.announcement}
          </p>
          <div className="hidden md:flex items-center gap-4 shrink-0 text-[11px] text-[#FFF9F2]/90">
            <button
              type="button"
              onClick={() => navigate('/track-order')}
              className="hover:underline whitespace-nowrap"
            >
              Track Order
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/sell')}
              className="hover:underline whitespace-nowrap font-medium text-[#F5D9A6]"
            >
              Sell on MagalirMart
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hover:underline whitespace-nowrap text-[#FFF9F2]/90"
            >
              Admin
            </button>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-2.5 flex items-center justify-between gap-4 lg:gap-6">
        {/* Mobile Menu Trigger + Brand Lockup */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden w-10 h-10 rounded-lg border border-[#E8DFD5] bg-white flex items-center justify-center text-[#292929]"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#762D45] rounded-md"
          >
            <img
              src={BUSINESS_INFO.logoUrl}
              alt="MagalirMart"
              className="h-8 sm:h-9 w-auto object-contain rounded"
            />
          </button>
        </div>

        {/* Desktop Large Search Bar with Category Filter */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-2xl relative"
          role="search"
        >
          <div className="flex w-full items-center bg-white border border-[#D9CEC2] rounded-xl overflow-visible focus-within:border-[#762D45] focus-within:ring-1 focus-within:ring-[#762D45]">
            <select
              aria-label="Search category"
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              className="h-10 pl-3 pr-2 bg-[#FBF6EE] text-xs font-medium text-[#292929] border-r border-[#E8DFD5] rounded-l-xl focus:outline-none cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sarees, kurtis, coconut shell crafts, bamboo flasks..."
              className="flex-1 h-10 px-3.5 text-sm text-[#292929] placeholder:text-[#8C7F77] bg-transparent focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="h-10 px-4 bg-[#762D45] text-white rounded-r-xl hover:bg-[#5C2134] transition-colors flex items-center justify-center shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Search Suggestions Dropdown */}
          {searchFocused && searchSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-[#E8DFD5] rounded-xl shadow-lg overflow-hidden z-50">
              {searchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => {
                    setSearchFocused(false);
                    navigate(`/product/${item.id}`);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-[#FBF6EE] border-b border-[#F2EAE0] last:border-0"
                >
                  <SafeImage
                    src={item.images[0]}
                    alt={item.name}
                    className="w-10 h-10 rounded-md object-cover shrink-0 bg-[#FBF6EE]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#292929] truncate">{item.name}</p>
                    <p className="text-xs text-[#6B5E57] truncate">
                      {item.category} · {item.origin}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#762D45] tabular-nums shrink-0">
                    {formatINR(item.price)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </form>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#292929] hover:text-[#762D45] whitespace-nowrap"
          >
            <Headphones className="w-4 h-4" />
            <span>Support</span>
          </button>

          {userRole === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#762D45] bg-[#DDA6A7]/25 hover:bg-[#DDA6A7]/40 whitespace-nowrap rounded-lg transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
          )}

          {(userRole === 'seller' || (sellerProfile && userRole !== 'admin')) && (
            <button
              type="button"
              onClick={() => navigate('/seller/dashboard')}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-[#315B45] bg-[#315B45]/10 hover:bg-[#315B45]/15 whitespace-nowrap rounded-lg transition-colors"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Seller</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(user ? '/account' : '/login')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#292929] hover:text-[#762D45] whitespace-nowrap rounded-lg hover:bg-[#F5ECE1]/60"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Login'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label={`Wishlist (${wishlist.length})`}
            className="relative inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#292929] hover:text-[#762D45] whitespace-nowrap rounded-lg hover:bg-[#F5ECE1]/60"
          >
            <Heart className="w-4 h-4" />
            <span className="hidden sm:inline">Wishlist</span>
            {wishlist.length > 0 && (
              <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DDA6A7]/40 text-[#762D45] text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Shopping bag (${cartCount} items)`}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#762D45] text-white text-xs font-medium hover:bg-[#5C2134] transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              {cartCount} {cartCount === 1 ? 'Item' : 'Items'}
            </span>
            {cartSubtotal > 0 && (
              <span className="hidden sm:inline border-l border-white/25 pl-2 tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-2.5">
        <form onSubmit={handleSearchSubmit} className="flex items-center bg-white border border-[#D9CEC2] rounded-lg overflow-hidden">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sarees, handicrafts, eco-green..."
            className="flex-1 h-9 px-3 text-sm text-[#292929] placeholder:text-[#8C7F77] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="h-9 px-3.5 bg-[#762D45] text-white flex items-center justify-center"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Desktop Category Navigation Bar with Mega Menu */}
      <nav
        aria-label="Primary categories"
        className="hidden lg:block bg-white border-t border-[#EFE7DD] relative"
        onMouseLeave={() => setActiveMegaCat(null)}
      >
        <div className="max-w-[1440px] mx-auto px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar py-2.5">
            {NAV_ITEMS.map((item) => {
              const catObj = item.slug ? categories.find((c) => c.slug === item.slug) : null;
              const targetPath = item.path || `/category/${item.slug}`;
              const isActive = currentPath === targetPath;

              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setActiveMegaCat(catObj || null)}
                  className="shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMegaCat(null);
                      navigate(targetPath);
                    }}
                    className={`inline-flex items-center gap-1 text-[13px] font-medium whitespace-nowrap transition-colors py-0.5 border-b-2 ${
                      isActive
                        ? 'text-[#762D45] border-[#762D45]'
                        : 'text-[#292929] border-transparent hover:text-[#762D45] hover:border-[#DDA6A7]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {catObj && <ChevronDown className="w-3 h-3 opacity-60" />}
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate('/sell')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315B45] hover:text-[#762D45] whitespace-nowrap shrink-0 py-1.5"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Become a Seller</span>
          </button>
        </div>

        {/* Mega Menu Dropdown */}
        {activeMegaCat && (
          <div className="absolute left-0 right-0 top-full bg-white border-b border-[#E8DFD5] shadow-xl z-40">
            <div className="max-w-[1440px] mx-auto px-8 py-6 grid grid-cols-12 gap-8 items-center">
              <div className="col-span-4 space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
                  Department
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#292929]">
                  {activeMegaCat.name}
                </h3>
                <p className="text-sm text-[#5E5751] leading-relaxed">
                  {activeMegaCat.description}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const slug = activeMegaCat.slug;
                    setActiveMegaCat(null);
                    navigate(`/category/${slug}`);
                  }}
                  className="mt-2 inline-flex items-center text-xs font-semibold text-[#762D45] hover:underline"
                >
                  Shop All {activeMegaCat.name} →
                </button>
              </div>

              <div className="col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57] mb-3">
                  Subcategories
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {activeMegaCat.subcategories.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => {
                        const slug = activeMegaCat.slug;
                        setActiveMegaCat(null);
                        navigate(`/category/${slug}?sub=${encodeURIComponent(sub)}`);
                      }}
                      className="text-left text-sm text-[#292929] hover:text-[#762D45] py-1.5 px-2.5 rounded-lg hover:bg-[#FFF9F2] transition-colors"
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              <div className="col-span-3">
                <div
                  onClick={() => {
                    const slug = activeMegaCat.slug;
                    setActiveMegaCat(null);
                    navigate(`/category/${slug}`);
                  }}
                  className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E8DFD5] cursor-pointer bg-[#FBF6EE]"
                >
                  <SafeImage
                    src={activeMegaCat.image}
                    alt={activeMegaCat.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 lg:hidden flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] bg-[#FFF9F2] h-full overflow-y-auto p-5 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E8DFD5]">
                <span className="font-serif text-lg font-semibold text-[#762D45]">
                  MagalirMart Menu
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full hover:bg-[#F5ECE1] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const targetPath = item.path || `/category/${item.slug}`;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigate(targetPath);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#292929] hover:bg-[#F5ECE1] hover:text-[#762D45]"
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#E8DFD5] space-y-1">
                {(userRole === 'seller' || userRole === 'admin' || sellerProfile) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/seller/dashboard');
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#315B45] hover:bg-[#F5ECE1]"
                  >
                    Seller Dashboard
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/admin');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#762D45] hover:bg-[#F5ECE1]"
                >
                  Admin Panel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/sell');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-[#315B45] hover:bg-[#F5ECE1]"
                >
                  Sell on MagalirMart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/track-order');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#292929] hover:bg-[#F5ECE1]"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/about');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#292929] hover:bg-[#F5ECE1]"
                >
                  About Us
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/contact');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#292929] hover:bg-[#F5ECE1]"
                >
                  Contact Support
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8DFD5] text-xs text-[#5E5751]">
              <p className="font-medium text-[#292929]">Call: {BUSINESS_INFO.phone}</p>
              <p className="mt-0.5">WhatsApp: {BUSINESS_INFO.whatsapp}</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
