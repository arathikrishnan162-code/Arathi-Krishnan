import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BUSINESS_INFO, PRODUCTS } from '../data/catalog';
import {
  CartItem,
  CustomerAddress,
  OrderRecord,
  Product,
  ProductReview,
  SellerApplication,
  UserProfile,
} from '../types/store';

interface ToastState {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchCategory: string;
  setSearchCategory: (cat: string) => void;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (productId: number, quantity?: number, selectedOptions?: Record<string, string>) => void;
  updateCartQuantity: (productId: number, quantity: number, selectedOptions?: Record<string, string>) => void;
  removeFromCart: (productId: number, selectedOptions?: Record<string, string>) => void;
  clearCart: () => void;

  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  isWishlisted: (productId: number) => boolean;

  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  user: UserProfile | null;
  loginUser: (email: string, name?: string) => void;
  registerUser: (profile: UserProfile) => void;
  logoutUser: () => void;
  saveUserAddress: (address: CustomerAddress) => void;

  orders: OrderRecord[];
  placeOrder: (params: {
    address: CustomerAddress;
    paymentMethod: OrderRecord['paymentMethod'];
    deliveryMethod: OrderRecord['deliveryMethod'];
  }) => OrderRecord;

  reviews: ProductReview[];
  addReview: (review: Omit<ProductReview, 'id' | 'createdAt'>) => void;

  sellerApplications: SellerApplication[];
  submitSellerApplication: (app: Omit<SellerApplication, 'id' | 'submittedAt' | 'status'>) => SellerApplication;

  newsletterEmail: string | null;
  subscribeNewsletter: (email: string) => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEYS = {
  CART: 'magalirmart_cart_v1',
  WISHLIST: 'magalirmart_wishlist_v1',
  USER: 'magalirmart_user_v1',
  ORDERS: 'magalirmart_orders_v1',
  REVIEWS: 'magalirmart_reviews_v1',
  SELLERS: 'magalirmart_sellers_v1',
  NEWSLETTER: 'magalirmart_newsletter_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function optionsMatch(a?: Record<string, string>, b?: Record<string, string>): boolean {
  const keysA = a ? Object.keys(a).sort() : [];
  const keysB = b ? Object.keys(b).sort() : [];
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k, i) => k === keysB[i] && a?.[k] === b?.[k]);
}

function normalizeHashPath(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentPath, setCurrentPath] = useState<string>(() => normalizeHashPath());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');

  const [cart, setCart] = useState<CartItem[]>(() => readJson(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<number[]>(() => readJson(STORAGE_KEYS.WISHLIST, []));
  const [user, setUser] = useState<UserProfile | null>(() => readJson(STORAGE_KEYS.USER, null));
  const [orders, setOrders] = useState<OrderRecord[]>(() => readJson(STORAGE_KEYS.ORDERS, []));
  const [reviews, setReviews] = useState<ProductReview[]>(() => readJson(STORAGE_KEYS.REVIEWS, []));
  const [sellerApplications, setSellerApplications] = useState<SellerApplication[]>(() =>
    readJson(STORAGE_KEYS.SELLERS, [])
  );
  const [newsletterEmail, setNewsletterEmail] = useState<string | null>(() =>
    readJson(STORAGE_KEYS.NEWSLETTER, null)
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPath(normalizeHashPath());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SELLERS, JSON.stringify(sellerApplications));
  }, [sellerApplications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(newsletterEmail));
  }, [newsletterEmail]);

  const showToast = (message: string, tone: ToastState['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  };

  const navigate = (path: string) => {
    const target = path.startsWith('/') ? path : `/${path}`;
    window.location.hash = target;
    setCurrentPath(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const prod = PRODUCTS.find((p) => p.id === item.productId);
        return sum + (prod ? prod.price * item.quantity : 0);
      }, 0),
    [cart]
  );

  const addToCart = (productId: number, quantity = 1, selectedOptions?: Record<string, string>) => {
    const prod = PRODUCTS.find((p) => p.id === productId);
    if (!prod) return;
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === productId && optionsMatch(item.selectedOptions, selectedOptions)
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + quantity };
        return updated;
      }
      return [...prev, { productId, quantity, selectedOptions }];
    });
    showToast(`Added "${prod.name}" to your bag.`);
  };

  const updateCartQuantity = (
    productId: number,
    quantity: number,
    selectedOptions?: Record<string, string>
  ) => {
    if (quantity <= 0) {
      removeFromCart(productId, selectedOptions);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && optionsMatch(item.selectedOptions, selectedOptions)
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeFromCart = (productId: number, selectedOptions?: Record<string, string>) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && optionsMatch(item.selectedOptions, selectedOptions))
      )
    );
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: number) => {
    const prod = PRODUCTS.find((p) => p.id === productId);
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      if (prod) {
        showToast(
          exists ? `Removed "${prod.name}" from wishlist.` : `Saved "${prod.name}" to wishlist.`,
          'info'
        );
      }
      return next;
    });
  };

  const isWishlisted = (productId: number) => wishlist.includes(productId);

  const loginUser = (email: string, name?: string) => {
    const existing = user && user.email.toLowerCase() === email.toLowerCase() ? user : null;
    const derivedName =
      name?.trim() || existing?.name || email.split('@')[0].replace(/[._-]/g, ' ');
    setUser({
      name: derivedName,
      email,
      phone: existing?.phone || '',
      savedAddress: existing?.savedAddress,
    });
    showToast(`Welcome back, ${derivedName}.`);
  };

  const registerUser = (profile: UserProfile) => {
    setUser(profile);
    showToast(`Account profile created for ${profile.name}.`);
  };

  const logoutUser = () => {
    setUser(null);
    showToast('Signed out of your MagalirMart profile.', 'info');
  };

  const saveUserAddress = (address: CustomerAddress) => {
    setUser((prev) =>
      prev ? { ...prev, savedAddress: address } : { name: address.fullName, email: address.email, phone: address.phone, savedAddress: address }
    );
  };

  const placeOrder = ({
    address,
    paymentMethod,
    deliveryMethod,
  }: {
    address: CustomerAddress;
    paymentMethod: OrderRecord['paymentMethod'];
    deliveryMethod: OrderRecord['deliveryMethod'];
  }): OrderRecord => {
    const items = cart
      .map((item) => {
        const prod = PRODUCTS.find((p) => p.id === item.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: item.quantity,
          image: prod.images[0],
          selectedOptions: item.selectedOptions,
        };
      })
      .filter(Boolean) as OrderRecord['items'];

    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingFee =
      deliveryMethod === 'express'
        ? BUSINESS_INFO.expressShippingFee
        : subtotal >= BUSINESS_INFO.freeShippingThreshold
          ? 0
          : BUSINESS_INFO.standardShippingFee;

    const record: OrderRecord = {
      orderId: `MM-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      items,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
      paymentMethod,
      deliveryMethod,
      address,
      status: 'Order Request Recorded',
    };

    setOrders((prev) => [record, ...prev]);
    saveUserAddress(address);
    clearCart();
    return record;
  };

  const addReview = (review: Omit<ProductReview, 'id' | 'createdAt'>) => {
    const next: ProductReview = {
      ...review,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };
    setReviews((prev) => [next, ...prev]);
    showToast('Thank you for sharing your review.');
  };

  const submitSellerApplication = (
    app: Omit<SellerApplication, 'id' | 'submittedAt' | 'status'>
  ): SellerApplication => {
    const next: SellerApplication = {
      ...app,
      id: `SLR-${Math.floor(10000 + Math.random() * 90000)}`,
      submittedAt: new Date().toISOString(),
      status: 'Submitted for Onboarding Review',
    };
    setSellerApplications((prev) => [next, ...prev]);
    showToast('Seller application recorded for onboarding review.');
    return next;
  };

  const subscribeNewsletter = (email: string) => {
    setNewsletterEmail(email);
    showToast('Subscribed to MagalirMart artisan updates.');
  };

  return (
    <StoreContext.Provider
      value={{
        currentPath,
        navigate,
        searchQuery,
        setSearchQuery,
        searchCategory,
        setSearchCategory,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        isWishlisted,
        cartDrawerOpen,
        setCartDrawerOpen,
        quickViewProduct,
        setQuickViewProduct,
        user,
        loginUser,
        registerUser,
        logoutUser,
        saveUserAddress,
        orders,
        placeOrder,
        reviews,
        addReview,
        sellerApplications,
        submitSellerApplication,
        newsletterEmail,
        subscribeNewsletter,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
