import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BUSINESS_INFO, CATEGORIES as STATIC_CATEGORIES, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import { getSupabaseClient, isSupabaseClientConfigured } from '../lib/supabaseClient';
import {
  AppRole,
  CartItem,
  CategoryItem,
  CustomerAddress,
  OrderRecord,
  Product,
  ProductReview,
  SellerApplication,
  SellerProfileInfo,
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

  products: Product[];
  categories: CategoryItem[];
  catalogSource: 'static' | 'supabase';
  refreshCatalog: () => Promise<void>;

  supabaseConfigured: boolean;
  authLoading: boolean;
  accessToken: string | null;
  adminToken: string | null;
  adminEmail: string | null;
  isStaticPreviewAdmin: boolean;
  staticAdminClaimed: boolean;
  syncPreviewCatalog: (nextProducts?: Product[], nextCategories?: CategoryItem[]) => void;
  userRole: AppRole;
  permissions: string[];
  sellerProfile: SellerProfileInfo | null;
  refreshAuthProfile: (tokenOverride?: string) => Promise<void>;

  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  claimAdminAccess: (
    email: string,
    password: string,
    options?: { forcePreview?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  signInAdmin: (
    email: string,
    password: string,
    options?: { forcePreview?: boolean }
  ) => Promise<{ ok: boolean; error?: string }>;
  signOutAdmin: () => Promise<void>;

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
  logoutUser: () => Promise<void>;
  saveUserAddress: (address: CustomerAddress) => void;

  orders: OrderRecord[];
  placeOrder: (params: {
    address: CustomerAddress;
    paymentMethod: OrderRecord['paymentMethod'];
    deliveryMethod: OrderRecord['deliveryMethod'];
  }) => Promise<OrderRecord>;

  reviews: ProductReview[];
  addReview: (review: Omit<ProductReview, 'id' | 'createdAt'>) => void;

  sellerApplications: SellerApplication[];
  submitSellerApplication: (
    app: Omit<SellerApplication, 'id' | 'submittedAt' | 'status'> & { sampleImageUrl?: string }
  ) => Promise<SellerApplication>;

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

  const [products, setProducts] = useState<Product[]>(STATIC_PRODUCTS);
  const [categories, setCategories] = useState<CategoryItem[]>(STATIC_CATEGORIES);
  const [catalogSource, setCatalogSource] = useState<'static' | 'supabase'>('static');

  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean>(isSupabaseClientConfigured);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseClientConfigured);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [staticPreviewCred, setStaticPreviewCred] = useState<{
    email: string;
    saltHex: string;
    hashHex: string;
  } | null>(null);
  const [userRole, setUserRole] = useState<AppRole>('customer');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [sellerProfile, setSellerProfile] = useState<SellerProfileInfo | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => readJson(STORAGE_KEYS.CART, []));
  const [wishlist, setWishlist] = useState<number[]>(() => readJson(STORAGE_KEYS.WISHLIST, []));
  const [user, setUser] = useState<UserProfile | null>(() =>
    isSupabaseClientConfigured ? null : readJson(STORAGE_KEYS.USER, null)
  );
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

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog');
      if (!res.ok) return;
      const data = await res.json();
      if (data.source === 'supabase' && Array.isArray(data.products) && data.products.length > 0) {
        const mappedCategories: CategoryItem[] = (data.categories || []).map(
          (c: Record<string, unknown>) => ({
            id: String(c.id),
            slug: String(c.slug),
            name: String(c.name),
            description: String(c.description || ''),
            image: String(c.image_url || '/assets/catalog/cat-handicraft.jpg'),
            subcategories: Array.isArray(c.subcategories) ? (c.subcategories as string[]) : [],
            featured: Boolean(c.is_featured),
          })
        );

        const mappedProducts: Product[] = (data.products || []).map((p: Record<string, unknown>) => {
          const variants = (p.variants || []) as Array<{ option_name: string; option_value: string }>;
          const optMap = new Map<string, string[]>();
          for (const v of variants) {
            const arr = optMap.get(v.option_name) || [];
            arr.push(v.option_value);
            optMap.set(v.option_name, arr);
          }
          const catObj = p.categories as { name?: string } | null;
          const sellerObj = p.seller_profiles as { business_name?: string } | null;
          const availableQty = typeof p.available_qty === 'number' ? p.available_qty : 10;

          return {
            id: Number(p.id),
            slug: String(p.slug),
            name: String(p.name),
            price: Number(p.price_inr),
            originalPrice: p.original_price_inr ? Number(p.original_price_inr) : undefined,
            category: catObj?.name || 'Handicrafts',
            subcategory: String(p.subcategory || ''),
            collectionTags: Array.isArray(p.collection_tags) ? (p.collection_tags as string[]) : [],
            maker: sellerObj?.business_name || 'MagalirMart Artisan Partner',
            origin: String(p.origin || 'Tamil Nadu'),
            inStock: availableQty > 0,
            stockLabel: availableQty > 0 ? 'In Stock' : 'Out of Stock',
            availableQty,
            images:
              Array.isArray(p.images) && p.images.length > 0
                ? (p.images as string[])
                : ['/assets/catalog/prod-60-palm-basket-1.jpg'],
            shortDescription: String(p.short_description || ''),
            description: String(p.description || ''),
            specifications: Array.isArray(p.specifications)
              ? (p.specifications as Array<{ label: string; value: string }>)
              : [],
            options:
              optMap.size > 0
                ? Array.from(optMap.entries()).map(([name, values]) => ({ name, values }))
                : undefined,
            isBestSeller: Boolean(p.is_best_seller),
            isNewArrival: Boolean(p.is_new_arrival),
            isCommunityProduct: Boolean(p.is_community_product),
          };
        });

        if (mappedCategories.length > 0) setCategories(mappedCategories);
        if (mappedProducts.length > 0) setProducts(mappedProducts);
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(
            data.reviews.map((r: Record<string, unknown>) => ({
              id: String(r.id),
              productId: Number(r.product_id),
              author: String(r.author_name),
              rating: Number(r.rating),
              title: String(r.title),
              comment: String(r.comment),
              createdAt: new Date(String(r.created_at)).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
            }))
          );
        }
        setCatalogSource('supabase');
      }
    } catch {
      // Static catalog remains active seamlessly
    }
  }, []);

  const refreshAuthProfile = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || accessToken;
      if (!token) return;
      try {
        const res = await fetch('/api/auth/sync-profile', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.profile) {
          setUserRole(data.profile.role);
          setPermissions(data.permissions || []);
          setSellerProfile(data.sellerProfile || null);

          const [custRes, wishRes, ordRes] = await Promise.all([
            fetch('/api/customer/profile', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('/api/customer/wishlist', { headers: { Authorization: `Bearer ${token}` } }),
            fetch('/api/orders', { headers: { Authorization: `Bearer ${token}` } }),
          ]);

          let savedAddress: CustomerAddress | undefined;
          if (custRes.ok) {
            const custData = await custRes.json();
            const defAddr = (custData.addresses || [])[0];
            if (defAddr) {
              savedAddress = {
                fullName: defAddr.full_name,
                phone: defAddr.phone,
                email: data.profile.email,
                houseNo: defAddr.house_no,
                street: defAddr.street,
                landmark: defAddr.landmark || '',
                city: defAddr.city,
                state: defAddr.state,
                pincode: defAddr.pincode,
              };
            }
          }

          if (wishRes.ok) {
            const wishData = await wishRes.json();
            if (Array.isArray(wishData.productIds)) {
              setWishlist(wishData.productIds);
            }
          }

          if (ordRes.ok) {
            const ordData = await ordRes.json();
            if (Array.isArray(ordData.orders)) {
              setOrders(
                ordData.orders.map((o: Record<string, unknown>) => {
                  const addr = (o.shipping_address || {}) as CustomerAddress;
                  const oItems = ((o.order_items || []) as Array<Record<string, unknown>>).map(
                    (oi) => ({
                      productId: Number(oi.product_id),
                      name: String(oi.product_name_snapshot),
                      price: Number(oi.unit_price_inr),
                      quantity: Number(oi.quantity),
                      image:
                        STATIC_PRODUCTS.find((sp) => sp.id === Number(oi.product_id))?.images[0] ||
                        '/assets/catalog/prod-60-palm-basket-1.jpg',
                      selectedOptions: (oi.selected_options || {}) as Record<string, string>,
                    })
                  );
                  return {
                    orderId: String(o.order_number),
                    createdAt: String(o.created_at),
                    items: oItems,
                    subtotal: Number(o.subtotal_inr),
                    shippingFee: Number(o.shipping_fee_inr),
                    total: Number(o.total_inr),
                    paymentMethod: o.payment_method as OrderRecord['paymentMethod'],
                    deliveryMethod: o.delivery_method as OrderRecord['deliveryMethod'],
                    address: addr,
                    status: o.order_status as OrderRecord['status'],
                  };
                })
              );
            }
          }

          setUser({
            id: data.profile.id,
            name: data.profile.full_name || data.profile.email.split('@')[0],
            email: data.profile.email,
            phone: data.profile.phone || '',
            role: data.profile.role,
            savedAddress,
          });
        }
      } catch {
        // Keep session gracefully
      }
    },
    [accessToken]
  );

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPath(normalizeHashPath());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.supabaseConfigured === 'boolean') {
          setSupabaseConfigured(isSupabaseClientConfigured && d.supabaseConfigured);
        }
      })
      .catch(() => {});

    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    client.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const token = data.session?.access_token || null;
      setAccessToken(token);
      if (token) {
        await refreshAuthProfile(token);
      }
      setAuthLoading(false);
    });

    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      const token = session?.access_token || null;
      setAccessToken(token);
      if (token) {
        void refreshAuthProfile(token);
      } else {
        setUser(null);
        setUserRole('customer');
        setPermissions([]);
        setSellerProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshAuthProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (!isSupabaseClientConfigured) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }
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
        const prod = products.find((p) => p.id === item.productId);
        return sum + (prod ? prod.price * item.quantity : 0);
      }, 0),
    [cart, products]
  );

  const addToCart = (productId: number, quantity = 1, selectedOptions?: Record<string, string>) => {
    const prod = products.find((p) => p.id === productId);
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
    const prod = products.find((p) => p.id === productId);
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

    if (accessToken) {
      void fetch('/api/customer/wishlist/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ productId }),
      });
    }
  };

  const isWishlisted = (productId: number) => wishlist.includes(productId);

  const signInWithPassword = async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        error:
          'Supabase authentication keys are not configured yet. Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY in Secrets.',
      };
    }

    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      return { ok: false, error: error?.message || 'Unable to sign in.' };
    }

    setAccessToken(data.session.access_token);
    await refreshAuthProfile(data.session.access_token);
    showToast('Signed in to MagalirMart.');
    return { ok: true };
  };

  const signUpWithPassword = async ({
    name,
    email,
    phone,
    password,
  }: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        error:
          'Supabase authentication keys are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Secrets.',
      };
    }

    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          phone: phone.trim(),
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data.session) {
      setAccessToken(data.session.access_token);
      await refreshAuthProfile(data.session.access_token);
      showToast(`Account created for ${name.trim()}.`);
      return { ok: true, needsConfirmation: false };
    }

    showToast('Check your email to confirm your MagalirMart account.', 'info');
    return { ok: true, needsConfirmation: true };
  };

  const loginUser = (email: string, name?: string) => {
    const existing = user && user.email.toLowerCase() === email.toLowerCase() ? user : null;
    const derivedName =
      name?.trim() || existing?.name || email.split('@')[0].replace(/[._-]/g, ' ');
    setUser({
      name: derivedName,
      email,
      phone: existing?.phone || '',
      role: existing?.role || 'customer',
      savedAddress: existing?.savedAddress,
    });
    showToast(`Welcome back, ${derivedName}.`);
  };

  const registerUser = (profile: UserProfile) => {
    setUser(profile);
    showToast(`Account profile created for ${profile.name}.`);
  };

  const hashPreviewSecret = async (password: string, saltHex: string): Promise<string> => {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(`${saltHex}:${password}`);
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const syncPreviewCatalog = useCallback(
    (nextProducts?: Product[], nextCategories?: CategoryItem[]) => {
      if (nextProducts) setProducts(nextProducts);
      if (nextCategories) setCategories(nextCategories);
    },
    []
  );

  const postAdminAuthJson = async (
    url: string,
    payload: { email: string; password: string }
  ): Promise<{
    ok: boolean;
    status: number;
    nonJson?: boolean;
    data: Record<string, unknown>;
    error?: string;
  }> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt === 0) {
          await new Promise((r) => window.setTimeout(r, 1200));
          continue;
        }

        const text = await res.text();
        let parsed: Record<string, unknown> = {};
        try {
          parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
        } catch {
          const redirectedToAuth =
            res.redirected ||
            text.toLowerCase().includes('accounts.google.com');
          return {
            ok: false,
            status: res.status,
            nonJson: true,
            data: {},
            error: redirectedToAuth
              ? 'Your browser session expired on this device. Please refresh the page and try again.'
              : `Backend API returned an unexpected response (HTTP ${res.status}).`,
          };
        }

        return { ok: res.ok, status: res.status, data: parsed };
      } catch {
        if (attempt === 0) {
          await new Promise((r) => window.setTimeout(r, 1200));
          continue;
        }
        return {
          ok: false,
          status: 0,
          data: {},
          error:
            'Could not reach the MagalirMart server. Please refresh the page or check your connection.',
        };
      }
    }
    return { ok: false, status: 0, data: {}, error: 'Unable to reach the MagalirMart server.' };
  };

  const claimPreviewAdmin = async (normalizedEmail: string, password: string) => {
    if (staticPreviewCred) {
      return {
        ok: false,
        error: 'Admin access has already been claimed for this preview session. Sign in instead.',
      };
    }
    const saltArr = window.crypto.getRandomValues(new Uint8Array(16));
    const saltHex = Array.from(saltArr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const hashHex = await hashPreviewSecret(password, saltHex);
    setStaticPreviewCred({ email: normalizedEmail, saltHex, hashHex });
    setAdminToken('static_preview_admin');
    setAdminEmail(normalizedEmail);
    showToast('Admin Panel opened in Preview Mode.');
    return { ok: true };
  };

  const signInPreviewAdmin = async (normalizedEmail: string, password: string) => {
    if (!staticPreviewCred) {
      return {
        ok: false,
        error: 'No preview admin password set yet. Complete the initial setup first.',
      };
    }
    const candidateHash = await hashPreviewSecret(password, staticPreviewCred.saltHex);
    if (
      normalizedEmail !== staticPreviewCred.email ||
      candidateHash !== staticPreviewCred.hashHex
    ) {
      return { ok: false, error: 'Invalid admin email or password.' };
    }
    setAdminToken('static_preview_admin');
    setAdminEmail(normalizedEmail);
    showToast('Signed in to MagalirMart Admin Panel.');
    return { ok: true };
  };

  const claimAdminAccess = async (
    email: string,
    password: string,
    options?: { forcePreview?: boolean }
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (options?.forcePreview) {
      return claimPreviewAdmin(normalizedEmail, password);
    }

    const res = await postAdminAuthJson('/api/admin/auth/claim', {
      email: normalizedEmail,
      password,
    });
    if (res.ok && typeof res.data.token === 'string') {
      setAdminToken(res.data.token);
      setAdminEmail(
        typeof res.data.email === 'string' ? res.data.email : normalizedEmail
      );
      showToast('Admin access configured and signed in.');
      return { ok: true };
    }

    // Static hosting fallback (e.g., Shared App URL or unrewritten static host without Express /api)
    const staticHostMissingApi =
      (res.status === 404 || res.status === 405 || res.nonJson) &&
      typeof res.data.error !== 'string';

    if (staticHostMissingApi) {
      return claimPreviewAdmin(normalizedEmail, password);
    }

    return {
      ok: false,
      error:
        res.error ||
        (typeof res.data.error === 'string' ? res.data.error : 'Unable to set up admin access.'),
    };
  };

  const signInAdmin = async (
    email: string,
    password: string,
    options?: { forcePreview?: boolean }
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (options?.forcePreview) {
      if (staticPreviewCred) {
        return signInPreviewAdmin(normalizedEmail, password);
      }
      if (supabaseConfigured) {
        const supaResult = await signInWithPassword(email, password);
        if (supaResult.ok) return { ok: true };
      }
      return signInPreviewAdmin(normalizedEmail, password);
    }

    const res = await postAdminAuthJson('/api/admin/auth/login', {
      email: normalizedEmail,
      password,
    });
    if (res.ok && typeof res.data.token === 'string') {
      setAdminToken(res.data.token);
      setAdminEmail(
        typeof res.data.email === 'string' ? res.data.email : normalizedEmail
      );
      showToast('Signed in to MagalirMart Admin Panel.');
      return { ok: true };
    }

    const staticHostMissingApi =
      (res.status === 404 || res.status === 405 || res.nonJson) &&
      typeof res.data.error !== 'string';

    if (staticHostMissingApi) {
      if (staticPreviewCred || !supabaseConfigured) {
        return signInPreviewAdmin(normalizedEmail, password);
      }
      const supaResult = await signInWithPassword(email, password);
      if (supaResult.ok) {
        return { ok: true };
      }
      return {
        ok: false,
        error: supaResult.error || 'Invalid admin email or password.',
      };
    }

    if (supabaseConfigured && res.status !== 0) {
      const supaResult = await signInWithPassword(email, password);
      if (supaResult.ok) {
        return { ok: true };
      }
      return {
        ok: false,
        error:
          res.error ||
          (typeof res.data.error === 'string' ? res.data.error : undefined) ||
          supaResult.error ||
          'Invalid admin credentials.',
      };
    }

    return {
      ok: false,
      error:
        res.error ||
        (typeof res.data.error === 'string' ? res.data.error : 'Invalid admin email or password.'),
    };
  };

  const signOutAdmin = async () => {
    setAdminToken(null);
    setAdminEmail(null);
    if (userRole === 'admin') {
      const client = getSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
      setAccessToken(null);
      setUser(null);
      setUserRole('customer');
      setPermissions([]);
      setSellerProfile(null);
    }
    showToast('Signed out of Admin Panel.', 'info');
  };

  const logoutUser = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setAccessToken(null);
    setAdminToken(null);
    setAdminEmail(null);
    setUser(null);
    setUserRole('customer');
    setPermissions([]);
    setSellerProfile(null);
    showToast('Signed out of your MagalirMart profile.', 'info');
  };

  const saveUserAddress = (address: CustomerAddress) => {
    setUser((prev) =>
      prev
        ? { ...prev, savedAddress: address }
        : {
            name: address.fullName,
            email: address.email,
            phone: address.phone,
            role: 'customer',
            savedAddress: address,
          }
    );

    if (accessToken) {
      void fetch('/api/customer/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ ...address, isDefault: true }),
      });
    }
  };

  const placeOrder = async ({
    address,
    paymentMethod,
    deliveryMethod,
  }: {
    address: CustomerAddress;
    paymentMethod: OrderRecord['paymentMethod'];
    deliveryMethod: OrderRecord['deliveryMethod'];
  }): Promise<OrderRecord> => {
    if (accessToken && catalogSource === 'supabase') {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          items: cart,
          address,
          paymentMethod,
          deliveryMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to place order.');
      }

      const items = cart
        .map((item) => {
          const prod = products.find((p) => p.id === item.productId);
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

      const record: OrderRecord = {
        orderId: data.order.order_number,
        createdAt: data.order.created_at,
        items,
        subtotal: Number(data.order.subtotal_inr),
        shippingFee: Number(data.order.shipping_fee_inr),
        total: Number(data.order.total_inr),
        paymentMethod,
        deliveryMethod,
        address,
        status: 'Order Request Recorded',
      };

      setOrders((prev) => [record, ...prev]);
      saveUserAddress(address);
      clearCart();
      void refreshCatalog();
      return record;
    }

    const items = cart
      .map((item) => {
        const prod = products.find((p) => p.id === item.productId);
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

    if (accessToken && catalogSource === 'supabase') {
      void fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          productId: review.productId,
          authorName: review.author,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
        }),
      });
    }

    showToast('Thank you for sharing your review.');
  };

  const submitSellerApplication = async (
    app: Omit<SellerApplication, 'id' | 'submittedAt' | 'status'> & { sampleImageUrl?: string }
  ): Promise<SellerApplication> => {
    if (accessToken && supabaseConfigured) {
      const res = await fetch('/api/seller/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(app),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit seller application.');
      }
      await refreshAuthProfile();
      const created: SellerApplication = {
        id: String(data.sellerProfile.id).slice(0, 8).toUpperCase(),
        businessName: app.businessName,
        contactPerson: app.contactPerson,
        phone: app.phone,
        email: app.email,
        location: app.location,
        category: app.category,
        sellerType: app.sellerType,
        description: app.description,
        sampleImageName: app.sampleImageName,
        submittedAt: data.sellerProfile.created_at,
        status: 'Submitted for Onboarding Review',
      };
      setSellerApplications((prev) => [created, ...prev]);
      showToast('Seller application recorded in database for review.');
      return created;
    }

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
    if (accessToken && supabaseConfigured) {
      void fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ newsletterOptIn: true }),
      });
    }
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
        products,
        categories,
        catalogSource,
        refreshCatalog,
        supabaseConfigured,
        authLoading,
        accessToken,
        adminToken,
        adminEmail,
        isStaticPreviewAdmin: adminToken === 'static_preview_admin',
        staticAdminClaimed: staticPreviewCred !== null,
        syncPreviewCatalog,
        userRole: adminToken ? 'admin' : userRole,
        permissions,
        sellerProfile,
        refreshAuthProfile,
        signInWithPassword,
        signUpWithPassword,
        claimAdminAccess,
        signInAdmin,
        signOutAdmin,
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
