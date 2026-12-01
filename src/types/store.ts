export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  subcategories: string[];
  featured?: boolean;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductVariantOption {
  name: string;
  values: string[];
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: string;
  subcategory: string;
  collectionTags: string[];
  maker: string;
  origin: string;
  inStock: boolean;
  stockLabel: string;
  images: string[];
  shortDescription: string;
  description: string;
  specifications: ProductSpecification[];
  options?: ProductVariantOption[];
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isCommunityProduct?: boolean;
  rating?: number;
  reviewCount?: number;
}

export interface CartItem {
  productId: number;
  quantity: number;
  selectedOptions?: Record<string, string>;
}

export interface CustomerAddress {
  fullName: string;
  phone: string;
  email: string;
  houseNo: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  items: {
    productId: number;
    name: string;
    price: number;
    quantity: number;
    image: string;
    selectedOptions?: Record<string, string>;
  }[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'cod';
  deliveryMethod: 'standard' | 'express';
  address: CustomerAddress;
  status: 'Order Request Recorded' | 'Awaiting Confirmation' | 'Packed by Artisan Unit' | 'Dispatched';
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  savedAddress?: CustomerAddress;
}

export interface ProductReview {
  id: string;
  productId: number;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface SellerApplication {
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  location: string;
  category: string;
  sellerType: 'Woman Entrepreneur' | 'Self-Help Group (SHG)' | 'Artisan Collective' | 'Home-Based Producer';
  description: string;
  sampleImageName?: string;
  submittedAt: string;
  status: 'Submitted for Onboarding Review';
}

export interface JournalArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedAt: string;
  excerpt: string;
  image: string;
  body: string[];
}
