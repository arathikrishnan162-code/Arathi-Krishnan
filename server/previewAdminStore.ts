// Server-side in-memory preview store used when Supabase PostgreSQL secrets are not configured yet.
// When Supabase IS configured, all admin routes read and write PostgreSQL directly.

interface PreviewSeller {
  id: string;
  business_name: string;
  seller_type: string;
  contact_person: string;
  phone: string;
  email: string;
  location: string;
  primary_category: string;
  description: string;
  verification_status: 'pending' | 'approved' | 'suspended';
  created_at: string;
}

interface PreviewCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  subcategories: string[];
  is_featured: boolean;
  sort_order: number;
}

interface PreviewProduct {
  id: number;
  slug: string;
  seller_id: string;
  category_id: string;
  name: string;
  short_description: string;
  description: string;
  price_inr: number;
  original_price_inr: number | null;
  subcategory: string;
  origin: string;
  images: string[];
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_community_product: boolean;
  is_active: boolean;
  seller_profiles: { business_name: string } | null;
  categories: { id: string; name: string; slug: string } | null;
}

interface PreviewInventory {
  id: string;
  product_id: number;
  seller_id: string;
  stock_qty: number;
  reserved_qty: number;
  low_stock_threshold: number;
  products: { name: string; price_inr: number } | null;
  seller_profiles: { business_name: string } | null;
}

interface PreviewOrder {
  id: string;
  order_number: string;
  customer_email: string;
  subtotal_inr: number;
  shipping_fee_inr: number;
  total_inr: number;
  payment_method: string;
  payment_status: string;
  delivery_method: string;
  order_status: string;
  shipping_address: Record<string, string>;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name_snapshot: string;
    unit_price_inr: number;
    quantity: number;
    fulfillment_status: string;
  }>;
}

interface PreviewUser {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'customer' | 'seller' | 'admin';
  is_active: boolean;
  created_at: string;
}

const previewSellers: PreviewSeller[] = [
  {
    id: 'seller-kanyakumari-weavers',
    business_name: 'Kanyakumari Weavers Collective',
    seller_type: 'Self-Help Group (SHG)',
    contact_person: 'Meenakshi Sundaram',
    phone: '+91 94884 11855',
    email: 'weavers@magalirmart.in',
    location: 'Kanniyakumari, Tamil Nadu',
    primary_category: 'Fashion',
    description: 'Women-led handloom silk & Kumari Pattu saree weaving collective.',
    verification_status: 'approved',
    created_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'seller-therivilai-ecoshg',
    business_name: 'Therivilai Eco Craft SHG',
    seller_type: 'Self-Help Group (SHG)',
    contact_person: 'Selvi Natarajan',
    phone: '+91 94885 22966',
    email: 'ecocraft@magalirmart.in',
    location: 'Therivilai Kundal, Tamil Nadu',
    primary_category: 'Eco Green',
    description: 'Zero-plastic coconut shell, palm leaf, and bamboo home essentials.',
    verification_status: 'approved',
    created_at: '2026-01-14T10:30:00.000Z',
  },
  {
    id: 'seller-nagercoil-botanicals',
    business_name: 'Kumari Herbal Women Unit',
    seller_type: 'Woman Entrepreneur',
    contact_person: 'Kavitha Devi',
    phone: '+91 98421 55310',
    email: 'kavitha@kumariherbal.in',
    location: 'Nagercoil, Tamil Nadu',
    primary_category: 'Beauty & Care',
    description: 'Small-batch cold-process vegetable oil soaps and herbal hair oils.',
    verification_status: 'pending',
    created_at: '2026-02-01T11:15:00.000Z',
  },
];

const previewCategories: PreviewCategory[] = [
  {
    id: 'cat-fashion',
    slug: 'fashion',
    name: 'Fashion',
    description: 'Handwoven Pattu sarees, soft silk drapes, and printed kurtis.',
    image_url: '/assets/catalog/cat-fashion.jpg',
    subcategories: ['Pattu & Soft Silk Sarees', 'Short Kurtis', 'Chudithar Sets'],
    is_featured: true,
    sort_order: 1,
  },
  {
    id: 'cat-beauty',
    slug: 'beauty-care',
    name: 'Beauty & Care',
    description: 'All-natural vegetable oil soaps and botanical personal care.',
    image_url: '/assets/catalog/cat-beauty.jpg',
    subcategories: ['Vegetable Oil Soaps', 'Herbal Hair Care', 'Botanical Skin Care'],
    is_featured: true,
    sort_order: 2,
  },
  {
    id: 'cat-homeliving',
    slug: 'home-living',
    name: 'Home & Living',
    description: 'Natural clay coolers, woven utility baskets, and home essentials.',
    image_url: '/assets/catalog/cat-homeliving.jpg',
    subcategories: ['Clay Kitchenware', 'Storage Baskets', 'Eco Home Decor'],
    is_featured: true,
    sort_order: 3,
  },
  {
    id: 'cat-ecogreen',
    slug: 'eco-green',
    name: 'Eco Green',
    description: 'Plastic-free alternatives shaped from coconut shell, bamboo, and palm leaf.',
    image_url: '/assets/catalog/cat-ecogreen.jpg',
    subcategories: ['Coconut Shell Craft', 'Bamboo Essentials', 'Palm Leaf Weaves'],
    is_featured: true,
    sort_order: 4,
  },
  {
    id: 'cat-handicrafts',
    slug: 'handicrafts',
    name: 'Handicrafts',
    description: 'Artisan-carved coconut shell sculptures and traditional fibre treasures.',
    image_url: '/assets/catalog/cat-handicraft.jpg',
    subcategories: ['Coconut Shell Decor', 'Traditional Instruments', 'Woven Baskets'],
    is_featured: true,
    sort_order: 5,
  },
  {
    id: 'cat-native',
    slug: 'native-special',
    name: 'Native Special',
    description: 'Traditional rice, cold-pressed oils, millets, and palm sweeteners.',
    image_url: '/assets/catalog/cat-dryfruits.png',
    subcategories: ['Traditional Rice', 'Organic Oil', 'Millets & Pulses'],
    is_featured: false,
    sort_order: 6,
  },
];

let nextProductId = 100;

const previewProducts: PreviewProduct[] = [
  {
    id: 68,
    slug: 'kumari-pattu-saree',
    seller_id: 'seller-kanyakumari-weavers',
    category_id: 'cat-fashion',
    name: 'Kumari Pattu Saree',
    short_description: 'Traditional South Indian Kumari Pattu saree with luminous border detailing.',
    description: 'Handwoven heritage silk saree curated from Kanniyakumari weavers.',
    price_inr: 799,
    original_price_inr: 1199,
    subcategory: 'Pattu & Soft Silk Sarees',
    origin: 'Kanniyakumari, Tamil Nadu',
    images: ['/assets/catalog/prod-68-kumari-pattu.jpg'],
    is_best_seller: true,
    is_new_arrival: false,
    is_community_product: true,
    is_active: true,
    seller_profiles: { business_name: 'Kanyakumari Weavers Collective' },
    categories: { id: 'cat-fashion', name: 'Fashion', slug: 'fashion' },
  },
  {
    id: 67,
    slug: 'soft-silk-saree-hand-woven',
    seller_id: 'seller-kanyakumari-weavers',
    category_id: 'cat-fashion',
    name: 'Soft Silk Saree Hand Woven',
    short_description: 'Lightweight Korvai hand-woven soft silk saree with contrast pallu.',
    description: 'Breathable hand-woven soft silk saree crafted for festive occasions.',
    price_inr: 799,
    original_price_inr: 1099,
    subcategory: 'Pattu & Soft Silk Sarees',
    origin: 'Tamil Nadu',
    images: ['/assets/catalog/prod-67-soft-silk-saree.jpg'],
    is_best_seller: true,
    is_new_arrival: true,
    is_community_product: true,
    is_active: true,
    seller_profiles: { business_name: 'Kanyakumari Weavers Collective' },
    categories: { id: 'cat-fashion', name: 'Fashion', slug: 'fashion' },
  },
  {
    id: 60,
    slug: 'palm-leaf-utility-basket',
    seller_id: 'seller-therivilai-ecoshg',
    category_id: 'cat-ecogreen',
    name: 'Palm Leaf Woven Utility Basket',
    short_description: 'Hand-braided sustainable palm leaf basket crafted by rural SHG artisans.',
    description: 'Natural sun-dried palmyra fibre basket for kitchen and home organization.',
    price_inr: 349,
    original_price_inr: 450,
    subcategory: 'Palm Leaf Weaves',
    origin: 'Kanniyakumari, Tamil Nadu',
    images: ['/assets/catalog/prod-60-palm-basket-1.jpg'],
    is_best_seller: true,
    is_new_arrival: false,
    is_community_product: true,
    is_active: true,
    seller_profiles: { business_name: 'Therivilai Eco Craft SHG' },
    categories: { id: 'cat-ecogreen', name: 'Eco Green', slug: 'eco-green' },
  },
  {
    id: 62,
    slug: 'coconut-shell-tea-cup-set',
    seller_id: 'seller-therivilai-ecoshg',
    category_id: 'cat-handicrafts',
    name: 'Coconut Shell Polished Bowl & Cup Set',
    short_description: 'Hand-turned zero-waste coconut shell artisan tableware.',
    description: 'Polished with natural beeswax and food-safe coconut oil finish.',
    price_inr: 499,
    original_price_inr: null,
    subcategory: 'Coconut Shell Decor',
    origin: 'Therivilai, Tamil Nadu',
    images: ['/assets/catalog/cat-ecogreen.jpg'],
    is_best_seller: false,
    is_new_arrival: true,
    is_community_product: true,
    is_active: true,
    seller_profiles: { business_name: 'Therivilai Eco Craft SHG' },
    categories: { id: 'cat-handicrafts', name: 'Handicrafts', slug: 'handicrafts' },
  },
];

const previewInventory: PreviewInventory[] = [
  {
    id: 'inv-68',
    product_id: 68,
    seller_id: 'seller-kanyakumari-weavers',
    stock_qty: 18,
    reserved_qty: 2,
    low_stock_threshold: 5,
    products: { name: 'Kumari Pattu Saree', price_inr: 799 },
    seller_profiles: { business_name: 'Kanyakumari Weavers Collective' },
  },
  {
    id: 'inv-67',
    product_id: 67,
    seller_id: 'seller-kanyakumari-weavers',
    stock_qty: 4,
    reserved_qty: 1,
    low_stock_threshold: 5,
    products: { name: 'Soft Silk Saree Hand Woven', price_inr: 799 },
    seller_profiles: { business_name: 'Kanyakumari Weavers Collective' },
  },
  {
    id: 'inv-60',
    product_id: 60,
    seller_id: 'seller-therivilai-ecoshg',
    stock_qty: 26,
    reserved_qty: 0,
    low_stock_threshold: 6,
    products: { name: 'Palm Leaf Woven Utility Basket', price_inr: 349 },
    seller_profiles: { business_name: 'Therivilai Eco Craft SHG' },
  },
  {
    id: 'inv-62',
    product_id: 62,
    seller_id: 'seller-therivilai-ecoshg',
    stock_qty: 12,
    reserved_qty: 0,
    low_stock_threshold: 5,
    products: { name: 'Coconut Shell Polished Bowl & Cup Set', price_inr: 499 },
    seller_profiles: { business_name: 'Therivilai Eco Craft SHG' },
  },
];

const previewOrders: PreviewOrder[] = [
  {
    id: 'ord-1001',
    order_number: 'MM-482910',
    customer_email: 'lakshmi.nair@example.in',
    subtotal_inr: 1598,
    shipping_fee_inr: 0,
    total_inr: 1598,
    payment_method: 'upi',
    payment_status: 'paid',
    delivery_method: 'standard',
    order_status: 'confirmed',
    shipping_address: {
      fullName: 'Lakshmi Nair',
      phone: '9840123456',
      houseNo: '42B',
      street: 'Temple West Street',
      city: 'Madurai',
      state: 'Tamil Nadu',
      pincode: '625001',
    },
    created_at: '2026-02-10T08:45:00.000Z',
    order_items: [
      {
        id: 'oi-1',
        product_name_snapshot: 'Kumari Pattu Saree',
        unit_price_inr: 799,
        quantity: 2,
        fulfillment_status: 'confirmed',
      },
    ],
  },
  {
    id: 'ord-1002',
    order_number: 'MM-483045',
    customer_email: 'priya.sharma@example.in',
    subtotal_inr: 349,
    shipping_fee_inr: 70,
    total_inr: 419,
    payment_method: 'cod',
    payment_status: 'cod_pending',
    delivery_method: 'standard',
    order_status: 'recorded',
    shipping_address: {
      fullName: 'Priya Sharma',
      phone: '9443011223',
      houseNo: '14',
      street: 'Bharathi Nagar',
      city: 'Tirunelveli',
      state: 'Tamil Nadu',
      pincode: '627002',
    },
    created_at: '2026-02-12T12:10:00.000Z',
    order_items: [
      {
        id: 'oi-2',
        product_name_snapshot: 'Palm Leaf Woven Utility Basket',
        unit_price_inr: 349,
        quantity: 1,
        fulfillment_status: 'recorded',
      },
    ],
  },
];

const previewUsers: PreviewUser[] = [
  {
    id: 'usr-admin-1',
    email: 'admin@magalirmart.in',
    full_name: 'Primary Administrator',
    phone: '+91 94884 11855',
    role: 'admin',
    is_active: true,
    created_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-seller-1',
    email: 'weavers@magalirmart.in',
    full_name: 'Meenakshi Sundaram',
    phone: '+91 94884 11855',
    role: 'seller',
    is_active: true,
    created_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'usr-cust-1',
    email: 'lakshmi.nair@example.in',
    full_name: 'Lakshmi Nair',
    phone: '+91 98401 23456',
    role: 'customer',
    is_active: true,
    created_at: '2026-01-22T14:20:00.000Z',
  },
];

function makeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function getPreviewAdminOverview(activeAdminEmail?: string) {
  if (activeAdminEmail) {
    const normalized = activeAdminEmail.trim().toLowerCase();
    const exists = previewUsers.some((u) => u.email.toLowerCase() === normalized);
    if (!exists) {
      previewUsers.unshift({
        id: 'usr-active-admin',
        email: normalized,
        full_name: 'MagalirMart Admin',
        phone: '',
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      });
    }
  }

  const totalRevenueInr = previewOrders
    .filter((o) => o.order_status !== 'cancelled')
    .reduce((sum, o) => sum + o.total_inr, 0);

  const metrics = {
    totalRevenueInr,
    totalOrdersCount: previewOrders.length,
    pendingOrdersCount: previewOrders.filter((o) =>
      ['recorded', 'confirmed', 'packed'].includes(o.order_status)
    ).length,
    pendingSellersCount: previewSellers.filter((s) => s.verification_status === 'pending').length,
    approvedSellersCount: previewSellers.filter((s) => s.verification_status === 'approved').length,
    activeProductsCount: previewProducts.filter((p) => p.is_active).length,
    lowStockCount: previewInventory.filter(
      (i) => i.stock_qty - i.reserved_qty <= i.low_stock_threshold
    ).length,
    totalUsersCount: previewUsers.length,
  };

  return {
    previewMode: true,
    metrics,
    sellers: previewSellers,
    orders: previewOrders,
    inventory: previewInventory,
    users: previewUsers,
    products: previewProducts,
    categories: previewCategories,
  };
}

export function updatePreviewSellerStatus(
  sellerId: string,
  status: 'pending' | 'approved' | 'suspended'
) {
  const seller = previewSellers.find((s) => s.id === sellerId);
  if (!seller) return null;
  seller.verification_status = status;
  return seller;
}

export function createPreviewProduct(input: {
  name: string;
  sellerId: string;
  categoryId: string;
  subcategory: string;
  priceInr: number;
  originalPriceInr: number | null;
  stockQty: number;
  origin: string;
  shortDescription: string;
  description: string;
  imageUrl: string | null;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isCommunityProduct: boolean;
}) {
  const seller = previewSellers.find((s) => s.id === input.sellerId);
  const cat = previewCategories.find((c) => c.id === input.categoryId);
  const id = nextProductId++;
  const prod: PreviewProduct = {
    id,
    slug: `${makeSlug(input.name)}-${id}`,
    seller_id: input.sellerId,
    category_id: input.categoryId,
    name: input.name,
    short_description: input.shortDescription,
    description: input.description,
    price_inr: input.priceInr,
    original_price_inr: input.originalPriceInr,
    subcategory: input.subcategory,
    origin: input.origin,
    images: input.imageUrl ? [input.imageUrl] : ['/assets/catalog/prod-60-palm-basket-1.jpg'],
    is_best_seller: input.isBestSeller,
    is_new_arrival: input.isNewArrival,
    is_community_product: input.isCommunityProduct,
    is_active: true,
    seller_profiles: seller ? { business_name: seller.business_name } : null,
    categories: cat ? { id: cat.id, name: cat.name, slug: cat.slug } : null,
  };
  previewProducts.unshift(prod);

  const inv: PreviewInventory = {
    id: `inv-${id}`,
    product_id: id,
    seller_id: input.sellerId,
    stock_qty: input.stockQty,
    reserved_qty: 0,
    low_stock_threshold: 5,
    products: { name: prod.name, price_inr: prod.price_inr },
    seller_profiles: seller ? { business_name: seller.business_name } : null,
  };
  previewInventory.unshift(inv);

  return { product: prod, inventory: inv };
}

export function updatePreviewProduct(
  productId: number,
  patch: {
    name?: string;
    priceInr?: number;
    originalPriceInr?: number | null;
    isActive?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    isCommunityProduct?: boolean;
  }
) {
  const prod = previewProducts.find((p) => p.id === productId);
  if (!prod) return null;
  if (patch.name) prod.name = patch.name;
  if (patch.priceInr !== undefined) {
    prod.price_inr = patch.priceInr;
    const inv = previewInventory.find((i) => i.product_id === productId);
    if (inv && inv.products) inv.products.price_inr = patch.priceInr;
  }
  if (patch.originalPriceInr !== undefined) prod.original_price_inr = patch.originalPriceInr;
  if (typeof patch.isActive === 'boolean') prod.is_active = patch.isActive;
  if (typeof patch.isBestSeller === 'boolean') prod.is_best_seller = patch.isBestSeller;
  if (typeof patch.isNewArrival === 'boolean') prod.is_new_arrival = patch.isNewArrival;
  if (typeof patch.isCommunityProduct === 'boolean') {
    prod.is_community_product = patch.isCommunityProduct;
  }
  return prod;
}

export function createPreviewCategory(input: {
  name: string;
  description: string;
  imageUrl: string;
  subcategories: string[];
  isFeatured: boolean;
  sortOrder: number;
}) {
  const slug = makeSlug(input.name);
  if (previewCategories.some((c) => c.slug === slug)) return null;
  const cat: PreviewCategory = {
    id: `cat-${slug}-${Date.now().toString(36)}`,
    slug,
    name: input.name,
    description: input.description,
    image_url: input.imageUrl,
    subcategories: input.subcategories,
    is_featured: input.isFeatured,
    sort_order: input.sortOrder,
  };
  previewCategories.push(cat);
  return cat;
}

export function updatePreviewCategory(
  categoryId: string,
  patch: { name?: string; description?: string; isFeatured?: boolean; subcategories?: string[] }
) {
  const cat = previewCategories.find((c) => c.id === categoryId);
  if (!cat) return null;
  if (patch.name) cat.name = patch.name;
  if (patch.description !== undefined) cat.description = patch.description;
  if (typeof patch.isFeatured === 'boolean') cat.is_featured = patch.isFeatured;
  if (patch.subcategories) cat.subcategories = patch.subcategories;
  return cat;
}

export function updatePreviewInventory(
  inventoryId: string,
  stockQty: number,
  lowStockThreshold?: number
) {
  const inv = previewInventory.find((i) => i.id === inventoryId);
  if (!inv) return null;
  inv.stock_qty = stockQty;
  if (lowStockThreshold !== undefined) inv.low_stock_threshold = lowStockThreshold;
  return inv;
}

export function updatePreviewOrderStatus(
  orderId: string,
  patch: { orderStatus?: string; paymentStatus?: string }
) {
  const ord = previewOrders.find((o) => o.id === orderId);
  if (!ord) return null;
  if (patch.orderStatus) ord.order_status = patch.orderStatus;
  if (patch.paymentStatus) ord.payment_status = patch.paymentStatus;
  return ord;
}

export function updatePreviewUserRole(userId: string, role: 'customer' | 'seller' | 'admin') {
  const u = previewUsers.find((usr) => usr.id === userId);
  if (!u) return null;
  u.role = role;
  return u;
}

export function updatePreviewUserStatus(userId: string, isActive: boolean) {
  const u = previewUsers.find((usr) => usr.id === userId);
  if (!u) return null;
  u.is_active = isActive;
  return u;
}
