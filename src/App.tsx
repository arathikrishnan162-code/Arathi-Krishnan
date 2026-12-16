import React, { useEffect } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import {
  AccountPage,
  LoginPage,
  OrdersPage,
  RegisterPage,
  TrackOrderPage,
  WishlistPage,
} from './pages/AccountPages';
import { AdminDashboardPage, SellerDashboardPage } from './pages/PortalPages';
import { SellerPage } from './pages/SellerPage';
import { AboutPage, ContactPage, FaqPage, JournalPage, PolicyPage } from './pages/ContentPages';

function AppShell() {
  const { currentPath, toast, products, categories } = useStore();
  const cleanPath = currentPath.split('?')[0];

  // Dynamic SEO page titles
  useEffect(() => {
    let title = 'MagalirMart — Empowering Women. Celebrating Tradition.';
    if (cleanPath === '/shop') title = 'Shop All Products | MagalirMart';
    else if (cleanPath.startsWith('/category/')) {
      const slug = cleanPath.replace('/category/', '');
      const cat = categories.find((c) => c.slug === slug);
      if (cat) title = `${cat.name} | MagalirMart`;
    } else if (cleanPath.startsWith('/product/')) {
      const id = Number(cleanPath.replace('/product/', ''));
      const prod = products.find((p) => p.id === id);
      if (prod) title = `${prod.name} | MagalirMart`;
    } else if (cleanPath === '/cart') title = 'Shopping Bag | MagalirMart';
    else if (cleanPath === '/checkout') title = 'Checkout | MagalirMart';
    else if (cleanPath === '/sell') title = 'Sell on MagalirMart — Grow Your Business';
    else if (cleanPath === '/seller/dashboard') title = 'Seller Portal | MagalirMart';
    else if (cleanPath === '/admin') title = 'Admin Console | MagalirMart';
    else if (cleanPath === '/about') title = 'About Us | MagalirMart';
    else if (cleanPath === '/contact') title = 'Contact Us | MagalirMart';
    else if (cleanPath === '/faq') title = 'FAQ | MagalirMart';
    else if (cleanPath === '/journal') title = 'Journal | MagalirMart';
    else if (cleanPath === '/wishlist') title = 'My Wishlist | MagalirMart';
    else if (cleanPath === '/orders') title = 'My Orders | MagalirMart';
    else if (cleanPath === '/track-order') title = 'Track Order | MagalirMart';
    else if (cleanPath === '/account') title = 'My Account | MagalirMart';
    else if (cleanPath === '/login') title = 'Login | MagalirMart';
    else if (cleanPath === '/register') title = 'Create Account | MagalirMart';

    document.title = title;
  }, [cleanPath, categories, products]);

  const renderPage = () => {
    if (cleanPath === '/' || cleanPath === '') return <HomePage />;
    if (cleanPath === '/shop') return <ShopPage />;
    if (cleanPath.startsWith('/category/')) {
      const slug = cleanPath.replace('/category/', '');
      return <ShopPage categorySlug={slug} />;
    }
    if (cleanPath.startsWith('/product/')) {
      const id = Number(cleanPath.replace('/product/', ''));
      return <ProductDetailPage productId={id} />;
    }
    if (cleanPath === '/cart') return <CartPage />;
    if (cleanPath === '/checkout') return <CheckoutPage />;
    if (cleanPath === '/login') return <LoginPage />;
    if (cleanPath === '/register') return <RegisterPage />;
    if (cleanPath === '/account') return <AccountPage />;
    if (cleanPath === '/orders') return <OrdersPage />;
    if (cleanPath === '/track-order') return <TrackOrderPage />;
    if (cleanPath === '/wishlist') return <WishlistPage />;
    if (cleanPath === '/about') return <AboutPage />;
    if (cleanPath === '/contact') return <ContactPage />;
    if (cleanPath === '/faq') return <FaqPage />;
    if (cleanPath === '/journal') return <JournalPage />;
    if (cleanPath === '/shipping-policy') return <PolicyPage type="shipping" />;
    if (cleanPath === '/return-policy') return <PolicyPage type="return" />;
    if (cleanPath === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (cleanPath === '/terms') return <PolicyPage type="terms" />;
    if (cleanPath === '/sell') return <SellerPage />;
    if (cleanPath === '/seller/dashboard') return <SellerDashboardPage />;
    if (cleanPath === '/admin') return <AdminDashboardPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] text-[#292929]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <MobileBottomNav />
      <CartDrawer />
      <QuickViewModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 right-4 z-50 max-w-sm bg-[#292929] text-white px-4 py-3 rounded-xl shadow-lg border border-white/10 flex items-center gap-2.5 text-xs font-medium"
        >
          {toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-[#DDA6A7] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#8BD4A8] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
