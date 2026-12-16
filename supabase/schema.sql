-- ============================================================================
-- MagalirMart Multi-Vendor Marketplace — Phase 1 PostgreSQL Schema & RLS
-- Run this script once in your Supabase SQL Editor (idempotent).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ROLES & PERMISSIONS
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('customer', 'seller', 'admin');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  role public.app_role NOT NULL DEFAULT 'customer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  id serial PRIMARY KEY,
  role public.app_role NOT NULL,
  permission text NOT NULL,
  description text NOT NULL DEFAULT '',
  UNIQUE (role, permission)
);

-- Helper function to check user role in RLS policies without policy recursion
CREATE OR REPLACE FUNCTION public.has_role(target_uid uuid, target_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = target_uid
      AND role = target_role
      AND is_active = true
  );
$$;

-- Automatically create a customer profile row when a Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    LOWER(COALESCE(NEW.email, '')),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 2. CUSTOMER PROFILES & INDIAN ADDRESS BOOK
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_language text NOT NULL DEFAULT 'en',
  newsletter_opt_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  house_no text NOT NULL,
  street text NOT NULL,
  landmark text NOT NULL DEFAULT '',
  city text NOT NULL,
  state text NOT NULL,
  pincode char(6) NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. SELLER PROFILES (WOMEN ENTREPRENEURS & SHGs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  slug text NOT NULL UNIQUE,
  seller_type text NOT NULL CHECK (
    seller_type IN (
      'Woman Entrepreneur',
      'Self-Help Group (SHG)',
      'Artisan Collective',
      'Home-Based Producer'
    )
  ),
  contact_person text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  location text NOT NULL,
  primary_category text NOT NULL,
  description text NOT NULL DEFAULT '',
  sample_image_url text,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'approved', 'suspended')
  ),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. CATEGORIES & MULTI-VENDOR PRODUCTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  subcategories jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_featured boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  seller_id uuid NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  short_description text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  price_inr numeric(10, 2) NOT NULL CHECK (price_inr >= 0),
  original_price_inr numeric(10, 2) CHECK (original_price_inr IS NULL OR original_price_inr >= 0),
  subcategory text NOT NULL DEFAULT '',
  origin text NOT NULL DEFAULT 'Tamil Nadu',
  collection_tags text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  specifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_best_seller boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_community_product boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  option_name text NOT NULL,
  option_value text NOT NULL,
  sku text UNIQUE,
  price_override_inr numeric(10, 2) CHECK (price_override_inr IS NULL OR price_override_inr >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, option_name, option_value)
);

-- ----------------------------------------------------------------------------
-- 5. INVENTORY MANAGEMENT & LEDGER
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  reserved_qty integer NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_unique_product_variant
  ON public.inventory_items (product_id, COALESCE(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  change_qty integer NOT NULL,
  reason text NOT NULL CHECK (
    reason IN ('initial_seed', 'restock', 'order_reserved', 'order_cancelled', 'manual_adjustment')
  ),
  reference_order_id uuid,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. MULTI-VENDOR ORDERS & ORDER ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_email text NOT NULL,
  subtotal_inr numeric(10, 2) NOT NULL CHECK (subtotal_inr >= 0),
  shipping_fee_inr numeric(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee_inr >= 0),
  total_inr numeric(10, 2) NOT NULL CHECK (total_inr >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('upi', 'card', 'netbanking', 'cod')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'cod_pending', 'refunded')
  ),
  delivery_method text NOT NULL CHECK (delivery_method IN ('standard', 'express')),
  order_status text NOT NULL DEFAULT 'recorded' CHECK (
    order_status IN ('recorded', 'confirmed', 'packed', 'dispatched', 'delivered', 'cancelled')
  ),
  shipping_address jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  product_name_snapshot text NOT NULL,
  unit_price_inr numeric(10, 2) NOT NULL CHECK (unit_price_inr >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  selected_options jsonb NOT NULL DEFAULT '{}'::jsonb,
  fulfillment_status text NOT NULL DEFAULT 'recorded' CHECK (
    fulfillment_status IN ('recorded', 'packed', 'dispatched', 'delivered', 'cancelled')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. WISHLISTS & CUSTOMER REVIEWS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wishlist_items (
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id bigint NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text NOT NULL,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_seller ON public.products(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_seller ON public.order_items(seller_id);
CREATE INDEX IF NOT EXISTS idx_inventory_seller ON public.inventory_items(seller_id);

-- ----------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "Profiles: self or admin read" ON public.profiles;
CREATE POLICY "Profiles: self or admin read" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Profiles: self update non-role" ON public.profiles;
CREATE POLICY "Profiles: self update non-role" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

DROP POLICY IF EXISTS "Profiles: admin manage all" ON public.profiles;
CREATE POLICY "Profiles: admin manage all" ON public.profiles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Role Permissions
DROP POLICY IF EXISTS "Role permissions: authenticated read" ON public.role_permissions;
CREATE POLICY "Role permissions: authenticated read" ON public.role_permissions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Customer Profiles & Addresses
DROP POLICY IF EXISTS "Customer profile: self or admin" ON public.customer_profiles;
CREATE POLICY "Customer profile: self or admin" ON public.customer_profiles
  FOR ALL USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Customer addresses: self or admin" ON public.customer_addresses;
CREATE POLICY "Customer addresses: self or admin" ON public.customer_addresses
  FOR ALL USING (auth.uid() = customer_id OR public.has_role(auth.uid(), 'admin'));

-- Seller Profiles
DROP POLICY IF EXISTS "Seller profiles: public read approved" ON public.seller_profiles;
CREATE POLICY "Seller profiles: public read approved" ON public.seller_profiles
  FOR SELECT USING (
    verification_status = 'approved'
    OR auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Seller profiles: owner insert pending" ON public.seller_profiles;
CREATE POLICY "Seller profiles: owner insert pending" ON public.seller_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id AND verification_status = 'pending');

DROP POLICY IF EXISTS "Seller profiles: owner update non-status" ON public.seller_profiles;
CREATE POLICY "Seller profiles: owner update non-status" ON public.seller_profiles
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND verification_status = (
      SELECT s.verification_status FROM public.seller_profiles s WHERE s.id = seller_profiles.id
    )
  );

DROP POLICY IF EXISTS "Seller profiles: admin manage" ON public.seller_profiles;
CREATE POLICY "Seller profiles: admin manage" ON public.seller_profiles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Categories
DROP POLICY IF EXISTS "Categories: public read" ON public.categories;
CREATE POLICY "Categories: public read" ON public.categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Categories: admin write" ON public.categories;
CREATE POLICY "Categories: admin write" ON public.categories
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Products & Variants
DROP POLICY IF EXISTS "Products: public read active" ON public.products;
CREATE POLICY "Products: public read active" ON public.products
  FOR SELECT USING (
    (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.seller_profiles s
        WHERE s.id = products.seller_id AND s.verification_status = 'approved'
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.seller_profiles s
      WHERE s.id = products.seller_id AND s.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Products: approved seller manage own" ON public.products;
CREATE POLICY "Products: approved seller manage own" ON public.products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.seller_profiles s
      WHERE s.id = products.seller_id
        AND s.user_id = auth.uid()
        AND s.verification_status = 'approved'
    )
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Product variants: public read" ON public.product_variants;
CREATE POLICY "Product variants: public read" ON public.product_variants
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Product variants: seller or admin write" ON public.product_variants;
CREATE POLICY "Product variants: seller or admin write" ON public.product_variants
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.seller_profiles s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id
        AND s.user_id = auth.uid()
        AND s.verification_status = 'approved'
    )
    OR public.has_role(auth.uid(), 'admin')
  );

-- Inventory
DROP POLICY IF EXISTS "Inventory: public read availability" ON public.inventory_items;
CREATE POLICY "Inventory: public read availability" ON public.inventory_items
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Inventory: seller or admin manage" ON public.inventory_items;
CREATE POLICY "Inventory: seller or admin manage" ON public.inventory_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.seller_profiles s
      WHERE s.id = inventory_items.seller_id
        AND s.user_id = auth.uid()
        AND s.verification_status = 'approved'
    )
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Inventory movements: seller or admin read" ON public.inventory_movements;
CREATE POLICY "Inventory movements: seller or admin read" ON public.inventory_movements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.inventory_items inv
      JOIN public.seller_profiles s ON s.id = inv.seller_id
      WHERE inv.id = inventory_movements.inventory_id AND s.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

-- Orders & Order Items
DROP POLICY IF EXISTS "Orders: customer own or admin" ON public.orders;
CREATE POLICY "Orders: customer own or admin" ON public.orders
  FOR SELECT USING (auth.uid() = customer_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Orders: customer create own" ON public.orders;
CREATE POLICY "Orders: customer create own" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Orders: admin update" ON public.orders;
CREATE POLICY "Orders: admin update" ON public.orders
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Order items: customer, seller, or admin read" ON public.order_items;
CREATE POLICY "Order items: customer, seller, or admin read" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.customer_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.seller_profiles s
      WHERE s.id = order_items.seller_id AND s.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Order items: seller update own fulfillment" ON public.order_items;
CREATE POLICY "Order items: seller update own fulfillment" ON public.order_items
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.seller_profiles s
      WHERE s.id = order_items.seller_id AND s.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

-- Wishlists & Reviews
DROP POLICY IF EXISTS "Wishlist: customer own" ON public.wishlist_items;
CREATE POLICY "Wishlist: customer own" ON public.wishlist_items
  FOR ALL USING (auth.uid() = customer_id);

DROP POLICY IF EXISTS "Reviews: public read" ON public.product_reviews;
CREATE POLICY "Reviews: public read" ON public.product_reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Reviews: authenticated insert" ON public.product_reviews;
CREATE POLICY "Reviews: authenticated insert" ON public.product_reviews
  FOR INSERT WITH CHECK (auth.uid() = customer_id OR customer_id IS NULL);

-- ----------------------------------------------------------------------------
-- 10. SUPABASE STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', true),
  ('seller-samples', 'seller-samples', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Product images: public read" ON storage.objects;
CREATE POLICY "Product images: public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Product images: seller or admin upload" ON storage.objects;
CREATE POLICY "Product images: seller or admin upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'product-images'
    AND (
      public.has_role(auth.uid(), 'seller')
      OR public.has_role(auth.uid(), 'admin')
    )
  );

DROP POLICY IF EXISTS "Seller samples: authenticated upload own" ON storage.objects;
CREATE POLICY "Seller samples: authenticated upload own" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'seller-samples'
    AND auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Seller samples: admin or owner read" ON storage.objects;
CREATE POLICY "Seller samples: admin or owner read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'seller-samples'
    AND (auth.uid() = owner OR public.has_role(auth.uid(), 'admin'))
  );
