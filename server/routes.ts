import { Router, type Response } from 'express';
import { getSupabaseAdmin, isSupabaseServerConfigured } from './supabaseAdmin.ts';
import {
  claimFirstRunAdmin,
  getAdminAuthStatus,
  loginAdminWithPassword,
} from './adminAuth.ts';
import {
  createPreviewCategory,
  createPreviewProduct,
  getPreviewAdminOverview,
  updatePreviewCategory,
  updatePreviewInventory,
  updatePreviewOrderStatus,
  updatePreviewProduct,
  updatePreviewSellerStatus,
  updatePreviewUserRole,
  updatePreviewUserStatus,
} from './previewAdminStore.ts';
import {
  requireAdminAccess,
  requireAuth,
  requireRole,
  type AppRole,
  type AuthenticatedRequest,
} from './authMiddleware.ts';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function sanitizeImageUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function createApiRouter(): Router {
  const router = Router();

  // Health & backend readiness status (never leaks secrets)
  router.get('/health', (_req, res: Response) => {
    res.json({
      ok: true,
      supabaseConfigured: isSupabaseServerConfigured(),
    });
  });

  // Public Catalog Read (Categories + Products + Variants + Stock Availability)
  router.get('/catalog', async (_req, res: Response) => {
    const admin = getSupabaseAdmin();
    if (!admin) {
      res.json({ source: 'fallback', categories: [], products: [] });
      return;
    }

    try {
      const [catRes, prodRes, varRes, invRes, revRes] = await Promise.all([
        admin.from('categories').select('*').order('sort_order', { ascending: true }),
        admin
          .from('products')
          .select(
            'id, slug, seller_id, category_id, name, short_description, description, price_inr, original_price_inr, subcategory, origin, collection_tags, images, specifications, is_best_seller, is_new_arrival, is_community_product, is_active, seller_profiles(id, business_name, verification_status), categories(id, slug, name)'
          )
          .eq('is_active', true)
          .order('id', { ascending: false }),
        admin.from('product_variants').select('*'),
        admin.from('inventory_items').select('id, product_id, variant_id, stock_qty, reserved_qty'),
        admin
          .from('product_reviews')
          .select('id, product_id, author_name, rating, title, comment, created_at')
          .order('created_at', { ascending: false }),
      ]);

      if (catRes.error || prodRes.error) {
        res.status(500).json({ error: 'Failed to load catalog from database.' });
        return;
      }

      const variantsByProduct = new Map<number, Array<{ option_name: string; option_value: string }>>();
      for (const v of varRes.data || []) {
        const list = variantsByProduct.get(Number(v.product_id)) || [];
        list.push({ option_name: v.option_name, option_value: v.option_value });
        variantsByProduct.set(Number(v.product_id), list);
      }

      const stockByProduct = new Map<number, number>();
      for (const inv of invRes.data || []) {
        const pid = Number(inv.product_id);
        const available = Math.max(0, Number(inv.stock_qty) - Number(inv.reserved_qty));
        stockByProduct.set(pid, (stockByProduct.get(pid) || 0) + available);
      }

      res.json({
        source: 'supabase',
        categories: catRes.data || [],
        products: (prodRes.data || [])
          .filter((p: Record<string, unknown>) => {
            const seller = p.seller_profiles as { verification_status?: string } | null;
            return !seller || seller.verification_status === 'approved';
          })
          .map((p: Record<string, unknown>) => {
            const pid = Number(p.id);
            const available = stockByProduct.has(pid) ? stockByProduct.get(pid)! : 10;
            return {
              ...p,
              available_qty: available,
              variants: variantsByProduct.get(pid) || [],
            };
          }),
        reviews: revRes.data || [],
      });
    } catch (err) {
      console.error('Catalog read error:', err);
      res.status(500).json({ error: 'Unable to fetch catalog.' });
    }
  });

  // Sync & return authenticated user's profile, role, seller status & permissions
  router.post('/auth/sync-profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      profile: req.auth!.profile,
      sellerProfile: req.auth!.sellerProfile,
      permissions: req.auth!.permissions,
    });
  });

  // Customer Profile & Indian Addresses
  router.get('/customer/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const uid = req.auth!.profile.id;

    const [custRes, addrRes] = await Promise.all([
      admin.from('customer_profiles').select('*').eq('user_id', uid).maybeSingle(),
      admin
        .from('customer_addresses')
        .select('*')
        .eq('customer_id', uid)
        .order('is_default', { ascending: false }),
    ]);

    res.json({
      profile: req.auth!.profile,
      customerProfile: custRes.data || null,
      addresses: addrRes.data || [],
    });
  });

  router.put('/customer/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const uid = req.auth!.profile.id;
    const { fullName, phone, newsletterOptIn } = req.body as {
      fullName?: string;
      phone?: string;
      newsletterOptIn?: boolean;
    };

    if (typeof fullName === 'string' || typeof phone === 'string') {
      await admin
        .from('profiles')
        .update({
          ...(typeof fullName === 'string' ? { full_name: fullName.trim().slice(0, 120) } : {}),
          ...(typeof phone === 'string' ? { phone: phone.trim().slice(0, 20) } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq('id', uid);
    }

    if (typeof newsletterOptIn === 'boolean') {
      await admin
        .from('customer_profiles')
        .upsert({ user_id: uid, newsletter_opt_in: newsletterOptIn }, { onConflict: 'user_id' });
    }

    res.json({ ok: true });
  });

  router.post('/customer/addresses', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const uid = req.auth!.profile.id;
    const body = req.body as Record<string, string | boolean | undefined>;

    const pincode = String(body.pincode || '').trim();
    if (!/^\d{6}$/.test(pincode)) {
      res.status(400).json({ error: 'A valid 6-digit Indian PIN code is required.' });
      return;
    }

    if (body.isDefault) {
      await admin.from('customer_addresses').update({ is_default: false }).eq('customer_id', uid);
    }

    const { data, error } = await admin
      .from('customer_addresses')
      .insert({
        customer_id: uid,
        full_name: String(body.fullName || '').trim(),
        phone: String(body.phone || '').trim(),
        house_no: String(body.houseNo || '').trim(),
        street: String(body.street || '').trim(),
        landmark: String(body.landmark || '').trim(),
        city: String(body.city || '').trim(),
        state: String(body.state || '').trim(),
        pincode,
        is_default: Boolean(body.isDefault),
      })
      .select('*')
      .single();

    if (error) {
      res.status(400).json({ error: 'Unable to save delivery address.' });
      return;
    }

    res.status(201).json({ address: data });
  });

  router.delete(
    '/customer/addresses/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const uid = req.auth!.profile.id;
      const { error } = await admin
        .from('customer_addresses')
        .delete()
        .eq('id', req.params.id)
        .eq('customer_id', uid);

      if (error) {
        res.status(400).json({ error: 'Unable to delete address.' });
        return;
      }
      res.json({ ok: true });
    }
  );

  // Wishlist Persistence
  router.get('/customer/wishlist', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const { data, error } = await admin
      .from('wishlist_items')
      .select('product_id')
      .eq('customer_id', req.auth!.profile.id);

    if (error) {
      res.status(500).json({ error: 'Unable to load wishlist.' });
      return;
    }
    res.json({ productIds: (data || []).map((row: { product_id: number }) => Number(row.product_id)) });
  });

  router.post(
    '/customer/wishlist/toggle',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const uid = req.auth!.profile.id;
      const productId = Number((req.body as { productId?: number }).productId);
      if (!Number.isInteger(productId) || productId <= 0) {
        res.status(400).json({ error: 'Valid productId is required.' });
        return;
      }

      const { data: existing } = await admin
        .from('wishlist_items')
        .select('product_id')
        .eq('customer_id', uid)
        .eq('product_id', productId)
        .maybeSingle();

      if (existing) {
        await admin
          .from('wishlist_items')
          .delete()
          .eq('customer_id', uid)
          .eq('product_id', productId);
        res.json({ saved: false });
      } else {
        await admin.from('wishlist_items').insert({ customer_id: uid, product_id: productId });
        res.json({ saved: true });
      }
    }
  );

  // Customer Orders & Multi-Vendor Line Items + Inventory Reservation
  router.get('/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const { data, error } = await admin
      .from('orders')
      .select('*, order_items(*)')
      .eq('customer_id', req.auth!.profile.id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(500).json({ error: 'Unable to load orders.' });
      return;
    }
    res.json({ orders: data || [] });
  });

  router.get('/orders/:orderNumber', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const { data, error } = await admin
      .from('orders')
      .select('*, order_items(*)')
      .eq('order_number', req.params.orderNumber)
      .maybeSingle();

    if (error || !data) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (data.customer_id !== req.auth!.profile.id && req.auth!.profile.role !== 'admin') {
      res.status(403).json({ error: 'Access denied to this order.' });
      return;
    }

    res.json({ order: data });
  });

  router.post('/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const uid = req.auth!.profile.id;
    const { items, address, paymentMethod, deliveryMethod } = req.body as {
      items: Array<{ productId: number; quantity: number; selectedOptions?: Record<string, string> }>;
      address: Record<string, string>;
      paymentMethod: 'upi' | 'card' | 'netbanking' | 'cod';
      deliveryMethod: 'standard' | 'express';
    };

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Cart items are required.' });
      return;
    }
    if (!address || !/^\d{6}$/.test(String(address.pincode || '').trim())) {
      res.status(400).json({ error: 'Valid 6-digit Indian PIN code is required.' });
      return;
    }

    const productIds = items.map((i) => Number(i.productId)).filter((id) => Number.isInteger(id));
    const { data: dbProducts, error: prodErr } = await admin
      .from('products')
      .select('id, name, price_inr, seller_id, is_active')
      .in('id', productIds);

    if (prodErr || !dbProducts || dbProducts.length === 0) {
      res.status(400).json({ error: 'Unable to verify product pricing from catalog.' });
      return;
    }

    const prodMap = new Map<
      number,
      { id: number; name: string; price_inr: number; seller_id: string; is_active: boolean }
    >();
    for (const p of dbProducts) {
      prodMap.set(Number(p.id), {
        id: Number(p.id),
        name: p.name,
        price_inr: Number(p.price_inr),
        seller_id: p.seller_id,
        is_active: p.is_active,
      });
    }

    let subtotal = 0;
    const verifiedItems: Array<{
      productId: number;
      sellerId: string;
      name: string;
      unitPrice: number;
      quantity: number;
      selectedOptions: Record<string, string>;
    }> = [];

    for (const reqItem of items) {
      const prod = prodMap.get(Number(reqItem.productId));
      const qty = Number(reqItem.quantity);
      if (!prod || !prod.is_active || !Number.isInteger(qty) || qty <= 0) {
        res.status(400).json({ error: 'One or more requested items are unavailable.' });
        return;
      }

      // Check stock availability
      const { data: inv } = await admin
        .from('inventory_items')
        .select('id, stock_qty, reserved_qty')
        .eq('product_id', prod.id)
        .is('variant_id', null)
        .maybeSingle();

      if (inv && inv.stock_qty - inv.reserved_qty < qty) {
        res.status(409).json({ error: `Insufficient stock for ${prod.name}.` });
        return;
      }

      subtotal += prod.price_inr * qty;
      verifiedItems.push({
        productId: prod.id,
        sellerId: prod.seller_id,
        name: prod.name,
        unitPrice: prod.price_inr,
        quantity: qty,
        selectedOptions: reqItem.selectedOptions || {},
      });
    }

    const shippingFee = deliveryMethod === 'express' ? 140 : subtotal >= 999 ? 0 : 70;
    const total = subtotal + shippingFee;
    const orderNumber = `MM-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: createdOrder, error: orderErr } = await admin
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: uid,
        customer_email: address.email || req.auth!.profile.email,
        subtotal_inr: subtotal,
        shipping_fee_inr: shippingFee,
        total_inr: total,
        payment_method: paymentMethod,
        payment_status: paymentMethod === 'cod' ? 'cod_pending' : 'pending',
        delivery_method: deliveryMethod,
        order_status: 'recorded',
        shipping_address: address,
      })
      .select('*')
      .single();

    if (orderErr || !createdOrder) {
      res.status(500).json({ error: 'Unable to record order.' });
      return;
    }

    await admin.from('order_items').insert(
      verifiedItems.map((vi) => ({
        order_id: createdOrder.id,
        product_id: vi.productId,
        seller_id: vi.sellerId,
        product_name_snapshot: vi.name,
        unit_price_inr: vi.unitPrice,
        quantity: vi.quantity,
        selected_options: vi.selectedOptions,
        fulfillment_status: 'recorded',
      }))
    );

    // Reserve inventory and record movements
    for (const vi of verifiedItems) {
      const { data: inv } = await admin
        .from('inventory_items')
        .select('id, reserved_qty')
        .eq('product_id', vi.productId)
        .is('variant_id', null)
        .maybeSingle();
      if (inv) {
        await admin
          .from('inventory_items')
          .update({
            reserved_qty: Number(inv.reserved_qty) + vi.quantity,
            updated_at: new Date().toISOString(),
          })
          .eq('id', inv.id);
        await admin.from('inventory_movements').insert({
          inventory_id: inv.id,
          change_qty: -vi.quantity,
          reason: 'order_reserved',
          reference_order_id: createdOrder.id,
          actor_id: uid,
          notes: `Reserved for order ${orderNumber}`,
        });
      }
    }

    res.status(201).json({ order: createdOrder });
  });

  // Reviews
  router.post('/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const { productId, authorName, rating, title, comment } = req.body as {
      productId: number;
      authorName: string;
      rating: number;
      title: string;
      comment: string;
    };

    if (!Number.isInteger(Number(productId)) || rating < 1 || rating > 5 || !title?.trim()) {
      res.status(400).json({ error: 'Valid productId, rating (1-5), and title are required.' });
      return;
    }

    const { data, error } = await admin
      .from('product_reviews')
      .insert({
        product_id: Number(productId),
        customer_id: req.auth!.profile.id,
        author_name: authorName?.trim() || req.auth!.profile.full_name || 'Verified Shopper',
        rating: Number(rating),
        title: title.trim(),
        comment: (comment || '').trim(),
      })
      .select('*')
      .single();

    if (error) {
      res.status(400).json({ error: 'Unable to submit review.' });
      return;
    }
    res.status(201).json({ review: data });
  });

  // Seller Application (Women Entrepreneurs / SHGs)
  router.post('/seller/apply', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const admin = getSupabaseAdmin()!;
    const uid = req.auth!.profile.id;
    const body = req.body as Record<string, string | undefined>;

    const businessName = String(body.businessName || '').trim();
    const contactPerson = String(body.contactPerson || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || req.auth!.profile.email).trim();
    const location = String(body.location || '').trim();
    const primaryCategory = String(body.category || 'Handicrafts').trim();
    const sellerType = String(body.sellerType || 'Woman Entrepreneur').trim();
    const description = String(body.description || '').trim();

    if (!businessName || !contactPerson || !phone || !location || description.length < 10) {
      res.status(400).json({ error: 'Complete business, contact, location, and craft details.' });
      return;
    }

    const uniqueSlug = `${slugify(businessName)}-${uid.slice(0, 6)}`;
    const { data, error } = await admin
      .from('seller_profiles')
      .upsert(
        {
          user_id: uid,
          business_name: businessName,
          slug: uniqueSlug,
          seller_type: sellerType,
          contact_person: contactPerson,
          phone,
          email,
          location,
          primary_category: primaryCategory,
          description,
          sample_image_url: sanitizeImageUrl(body.sampleImageUrl),
          verification_status: 'pending',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) {
      res.status(400).json({ error: 'Unable to submit seller application.' });
      return;
    }
    res.status(201).json({ sellerProfile: data });
  });

  // Seller Dashboard & Operations
  router.get(
    '/seller/dashboard',
    requireAuth,
    requireRole('seller', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const seller = req.auth!.sellerProfile;

      if (!seller && req.auth!.profile.role !== 'admin') {
        res.status(404).json({ error: 'Seller profile not found for this account.' });
        return;
      }

      if (!seller) {
        res.json({ sellerProfile: null, products: [], inventory: [], orderItems: [] });
        return;
      }

      const [prodRes, invRes, itemsRes] = await Promise.all([
        admin
          .from('products')
          .select('*, categories(name, slug)')
          .eq('seller_id', seller.id)
          .order('created_at', { ascending: false }),
        admin
          .from('inventory_items')
          .select('*, products(name)')
          .eq('seller_id', seller.id),
        admin
          .from('order_items')
          .select('*, orders(order_number, order_status, created_at, shipping_address)')
          .eq('seller_id', seller.id)
          .order('created_at', { ascending: false }),
      ]);

      res.json({
        sellerProfile: seller,
        products: prodRes.data || [],
        inventory: invRes.data || [],
        orderItems: itemsRes.data || [],
      });
    }
  );

  router.post(
    '/seller/products',
    requireAuth,
    requireRole('seller', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const seller = req.auth!.sellerProfile;
      if (!seller || (seller.verification_status !== 'approved' && req.auth!.profile.role !== 'admin')) {
        res.status(403).json({ error: 'Seller account must be approved before publishing products.' });
        return;
      }

      const body = req.body as {
        name: string;
        categorySlug: string;
        subcategory?: string;
        priceInr: number;
        stockQty?: number;
        origin?: string;
        shortDescription: string;
        description?: string;
        imageUrl?: string;
      };

      const { data: cat } = await admin
        .from('categories')
        .select('id')
        .eq('slug', body.categorySlug)
        .maybeSingle();

      if (!cat || !body.name?.trim() || Number(body.priceInr) <= 0) {
        res.status(400).json({ error: 'Valid product name, category, and INR price are required.' });
        return;
      }

      const slug = `${slugify(body.name)}-${Date.now().toString(36)}`;
      const { data: prod, error: prodErr } = await admin
        .from('products')
        .insert({
          slug,
          seller_id: seller.id,
          category_id: cat.id,
          name: body.name.trim(),
          short_description: (body.shortDescription || '').trim(),
          description: (body.description || body.shortDescription || '').trim(),
          price_inr: Number(body.priceInr),
          subcategory: (body.subcategory || '').trim(),
          origin: (body.origin || seller.location).trim(),
          images: body.imageUrl ? [body.imageUrl] : [],
          is_new_arrival: true,
          is_community_product: seller.seller_type.includes('SHG'),
          is_active: true,
        })
        .select('*')
        .single();

      if (prodErr || !prod) {
        res.status(400).json({ error: 'Unable to create product listing.' });
        return;
      }

      const initialStock = Math.max(0, Number(body.stockQty ?? 10));
      const { data: inv } = await admin
        .from('inventory_items')
        .insert({
          product_id: prod.id,
          seller_id: seller.id,
          stock_qty: initialStock,
          reserved_qty: 0,
          low_stock_threshold: 5,
        })
        .select('*')
        .single();

      if (inv) {
        await admin.from('inventory_movements').insert({
          inventory_id: inv.id,
          change_qty: initialStock,
          reason: 'initial_seed',
          actor_id: req.auth!.profile.id,
          notes: 'Seller created initial listing stock',
        });
      }

      res.status(201).json({ product: prod, inventory: inv });
    }
  );

  router.patch(
    '/seller/inventory/:inventoryId',
    requireAuth,
    requireRole('seller', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const stockQty = Number((req.body as { stockQty?: number }).stockQty);
      if (!Number.isInteger(stockQty) || stockQty < 0) {
        res.status(400).json({ error: 'Valid non-negative integer stockQty is required.' });
        return;
      }

      const { data: inv } = await admin
        .from('inventory_items')
        .select('id, seller_id, stock_qty')
        .eq('id', req.params.inventoryId)
        .maybeSingle();

      if (!inv) {
        res.status(404).json({ error: 'Inventory item not found.' });
        return;
      }

      if (
        req.auth!.profile.role !== 'admin' &&
        inv.seller_id !== req.auth!.sellerProfile?.id
      ) {
        res.status(403).json({ error: 'Cannot adjust inventory belonging to another seller.' });
        return;
      }

      const delta = stockQty - Number(inv.stock_qty);
      const { data: updated, error } = await admin
        .from('inventory_items')
        .update({ stock_qty: stockQty, updated_at: new Date().toISOString() })
        .eq('id', inv.id)
        .select('*')
        .single();

      if (error) {
        res.status(400).json({ error: 'Unable to update stock count.' });
        return;
      }

      await admin.from('inventory_movements').insert({
        inventory_id: inv.id,
        change_qty: delta,
        reason: delta >= 0 ? 'restock' : 'manual_adjustment',
        actor_id: req.auth!.profile.id,
        notes: 'Stock updated from portal',
      });

      res.json({ inventory: updated });
    }
  );

  router.patch(
    '/seller/order-items/:itemId',
    requireAuth,
    requireRole('seller', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin()!;
      const status = String((req.body as { fulfillmentStatus?: string }).fulfillmentStatus || '');
      if (!['recorded', 'packed', 'dispatched', 'delivered', 'cancelled'].includes(status)) {
        res.status(400).json({ error: 'Invalid fulfillment status.' });
        return;
      }

      const { data: item } = await admin
        .from('order_items')
        .select('id, seller_id')
        .eq('id', req.params.itemId)
        .maybeSingle();

      if (!item) {
        res.status(404).json({ error: 'Order item not found.' });
        return;
      }
      if (
        req.auth!.profile.role !== 'admin' &&
        item.seller_id !== req.auth!.sellerProfile?.id
      ) {
        res.status(403).json({ error: 'Cannot update another seller’s order item.' });
        return;
      }

      const { data: updated, error } = await admin
        .from('order_items')
        .update({ fulfillment_status: status })
        .eq('id', item.id)
        .select('*')
        .single();

      if (error) {
        res.status(400).json({ error: 'Unable to update fulfillment status.' });
        return;
      }
      res.json({ orderItem: updated });
    }
  );

  // Admin Console Authentication Routes
  router.get('/admin/auth/status', (_req, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...getAdminAuthStatus(),
      supabaseConfigured: isSupabaseServerConfigured(),
    });
  });

  router.post('/admin/auth/claim', (req, res: Response) => {
    const { email, password } = (req.body || {}) as { email?: string; password?: string };
    const result = claimFirstRunAdmin({
      email: String(email || ''),
      password: String(password || ''),
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({
      token: result.token,
      email: result.email,
      role: 'admin',
    });
  });

  router.post('/admin/auth/login', (req, res: Response) => {
    const { email, password } = (req.body || {}) as { email?: string; password?: string };
    const result = loginAdminWithPassword({
      email: String(email || ''),
      password: String(password || ''),
      clientIp: req.ip || req.socket.remoteAddress || 'unknown',
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      email: result.email,
      role: 'admin',
    });
  });

  router.get('/admin/auth/me', requireAdminAccess, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      ok: true,
      email: req.adminEmail || req.auth?.profile.email || '',
      role: 'admin',
    });
  });

  // Admin Console Operations Routes
  router.get(
    '/admin/overview',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const admin = getSupabaseAdmin();
      if (!admin) {
        res.json(getPreviewAdminOverview(req.adminEmail));
        return;
      }

      const [sellersRes, ordersRes, invRes, usersRes, prodsRes, catsRes] = await Promise.all([
        admin.from('seller_profiles').select('*').order('created_at', { ascending: false }),
        admin
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false })
          .limit(100),
        admin
          .from('inventory_items')
          .select('*, products(name, price_inr), seller_profiles(business_name)')
          .order('stock_qty', { ascending: true }),
        admin
          .from('profiles')
          .select('id, email, full_name, phone, role, is_active, created_at')
          .order('created_at', { ascending: false })
          .limit(150),
        admin
          .from('products')
          .select('*, seller_profiles(business_name), categories(id, name, slug)')
          .order('id', { ascending: false }),
        admin.from('categories').select('*').order('sort_order', { ascending: true }),
      ]);

      const sellers = sellersRes.data || [];
      const orders = ordersRes.data || [];
      const inventory = invRes.data || [];
      const users = usersRes.data || [];
      const products = prodsRes.data || [];
      const categories = catsRes.data || [];

      const totalRevenueInr = orders
        .filter((o: { order_status: string }) => o.order_status !== 'cancelled')
        .reduce((sum: number, o: { total_inr: number }) => sum + Number(o.total_inr || 0), 0);

      const metrics = {
        totalRevenueInr,
        totalOrdersCount: orders.length,
        pendingOrdersCount: orders.filter((o: { order_status: string }) =>
          ['recorded', 'confirmed', 'packed'].includes(o.order_status)
        ).length,
        pendingSellersCount: sellers.filter(
          (s: { verification_status: string }) => s.verification_status === 'pending'
        ).length,
        approvedSellersCount: sellers.filter(
          (s: { verification_status: string }) => s.verification_status === 'approved'
        ).length,
        activeProductsCount: products.filter((p: { is_active: boolean }) => p.is_active).length,
        lowStockCount: inventory.filter(
          (i: { stock_qty: number; reserved_qty: number; low_stock_threshold: number }) =>
            Number(i.stock_qty) - Number(i.reserved_qty) <= Number(i.low_stock_threshold)
        ).length,
        totalUsersCount: users.length,
      };

      res.json({
        previewMode: false,
        metrics,
        sellers,
        orders,
        inventory,
        users,
        products,
        categories,
      });
    }
  );

  router.patch(
    '/admin/sellers/:sellerId/status',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const status = String((req.body as { status?: string }).status || '');
      if (!['pending', 'approved', 'suspended'].includes(status)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewSellerStatus(
          req.params.sellerId,
          status as 'pending' | 'approved' | 'suspended'
        );
        if (!updated) {
          res.status(404).json({ error: 'Seller not found.' });
          return;
        }
        res.json({ seller: updated });
        return;
      }

      const { data: seller, error } = await admin
        .from('seller_profiles')
        .update({
          verification_status: status,
          reviewed_by: req.adminActorId ?? null,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', req.params.sellerId)
        .select('*')
        .single();

      if (error || !seller) {
        res.status(400).json({ error: 'Unable to update seller status.' });
        return;
      }

      // Promote linked account to 'seller' role upon approval (unless already 'admin')
      if (status === 'approved' && seller.user_id) {
        const { data: userProfile } = await admin
          .from('profiles')
          .select('role')
          .eq('id', seller.user_id)
          .maybeSingle();
        if (userProfile && userProfile.role === 'customer') {
          await admin
            .from('profiles')
            .update({ role: 'seller', updated_at: new Date().toISOString() })
            .eq('id', seller.user_id);
        }
      }

      res.json({ seller });
    }
  );

  router.post(
    '/admin/products',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        name?: string;
        sellerId?: string;
        categoryId?: string;
        subcategory?: string;
        priceInr?: number;
        originalPriceInr?: number | null;
        stockQty?: number;
        origin?: string;
        shortDescription?: string;
        description?: string;
        imageUrl?: string;
        isBestSeller?: boolean;
        isNewArrival?: boolean;
        isCommunityProduct?: boolean;
      };

      const name = String(body.name || '').trim();
      const priceInr = Number(body.priceInr);
      const origPrice =
        body.originalPriceInr !== undefined && body.originalPriceInr !== null && String(body.originalPriceInr) !== ''
          ? Number(body.originalPriceInr)
          : null;

      if (!name || !body.sellerId || !body.categoryId || !Number.isFinite(priceInr) || priceInr <= 0) {
        res.status(400).json({ error: 'Product name, seller, category, and positive INR price are required.' });
        return;
      }
      if (origPrice !== null && (!Number.isFinite(origPrice) || origPrice < priceInr)) {
        res.status(400).json({ error: 'Original MRP must be greater than or equal to selling price.' });
        return;
      }

      const safeImage = sanitizeImageUrl(body.imageUrl);
      const initialStock = Math.max(0, Math.floor(Number(body.stockQty ?? 10)));

      const admin = getSupabaseAdmin();
      if (!admin) {
        const created = createPreviewProduct({
          name,
          sellerId: body.sellerId,
          categoryId: body.categoryId,
          subcategory: String(body.subcategory || '').trim(),
          priceInr,
          originalPriceInr: origPrice,
          stockQty: initialStock,
          origin: String(body.origin || 'Tamil Nadu').trim(),
          shortDescription: String(body.shortDescription || '').trim(),
          description: String(body.description || body.shortDescription || '').trim(),
          imageUrl: safeImage,
          isBestSeller: Boolean(body.isBestSeller),
          isNewArrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : true,
          isCommunityProduct: Boolean(body.isCommunityProduct),
        });
        res.status(201).json(created);
        return;
      }

      const slug = `${slugify(name)}-${Date.now().toString(36)}`;

      const { data: prod, error: prodErr } = await admin
        .from('products')
        .insert({
          slug,
          seller_id: body.sellerId,
          category_id: body.categoryId,
          name,
          short_description: String(body.shortDescription || '').trim(),
          description: String(body.description || body.shortDescription || '').trim(),
          price_inr: priceInr,
          original_price_inr: origPrice,
          subcategory: String(body.subcategory || '').trim(),
          origin: String(body.origin || 'Tamil Nadu').trim(),
          images: safeImage ? [safeImage] : [],
          is_best_seller: Boolean(body.isBestSeller),
          is_new_arrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : true,
          is_community_product: Boolean(body.isCommunityProduct),
          is_active: true,
        })
        .select('*')
        .single();

      if (prodErr || !prod) {
        res.status(400).json({ error: 'Unable to create product listing.' });
        return;
      }

      const { data: inv } = await admin
        .from('inventory_items')
        .insert({
          product_id: prod.id,
          seller_id: body.sellerId,
          stock_qty: initialStock,
          reserved_qty: 0,
          low_stock_threshold: 5,
        })
        .select('*')
        .single();

      if (inv) {
        await admin.from('inventory_movements').insert({
          inventory_id: inv.id,
          change_qty: initialStock,
          reason: 'initial_seed',
          actor_id: req.adminActorId ?? null,
          notes: 'Admin created product listing',
        });
      }

      res.status(201).json({ product: prod, inventory: inv });
    }
  );

  router.patch(
    '/admin/products/:productId',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        name?: string;
        priceInr?: number;
        originalPriceInr?: number | null;
        isActive?: boolean;
        isBestSeller?: boolean;
        isNewArrival?: boolean;
        isCommunityProduct?: boolean;
      };

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
      if (body.priceInr !== undefined) {
        const p = Number(body.priceInr);
        if (!Number.isFinite(p) || p <= 0) {
          res.status(400).json({ error: 'Price must be a positive number.' });
          return;
        }
        patch.price_inr = p;
      }
      if (body.originalPriceInr !== undefined) {
        if (body.originalPriceInr === null || String(body.originalPriceInr) === '') {
          patch.original_price_inr = null;
        } else {
          const op = Number(body.originalPriceInr);
          if (!Number.isFinite(op) || op <= 0) {
            res.status(400).json({ error: 'Original MRP must be a positive number.' });
            return;
          }
          patch.original_price_inr = op;
        }
      }
      if (typeof body.isActive === 'boolean') patch.is_active = body.isActive;
      if (typeof body.isBestSeller === 'boolean') patch.is_best_seller = body.isBestSeller;
      if (typeof body.isNewArrival === 'boolean') patch.is_new_arrival = body.isNewArrival;
      if (typeof body.isCommunityProduct === 'boolean') patch.is_community_product = body.isCommunityProduct;

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewProduct(Number(req.params.productId), {
          name: typeof body.name === 'string' ? body.name.trim() : undefined,
          priceInr: body.priceInr !== undefined ? Number(body.priceInr) : undefined,
          originalPriceInr:
            patch.original_price_inr !== undefined
              ? (patch.original_price_inr as number | null)
              : undefined,
          isActive: body.isActive,
          isBestSeller: body.isBestSeller,
          isNewArrival: body.isNewArrival,
          isCommunityProduct: body.isCommunityProduct,
        });
        if (!updated) {
          res.status(404).json({ error: 'Product not found.' });
          return;
        }
        res.json({ product: updated });
        return;
      }

      const { data, error } = await admin
        .from('products')
        .update(patch)
        .eq('id', req.params.productId)
        .select('*')
        .single();

      if (error || !data) {
        res.status(400).json({ error: 'Unable to update product.' });
        return;
      }
      res.json({ product: data });
    }
  );

  router.post(
    '/admin/categories',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        name?: string;
        description?: string;
        imageUrl?: string;
        subcategories?: string[];
        isFeatured?: boolean;
        sortOrder?: number;
      };

      const name = String(body.name || '').trim();
      if (!name) {
        res.status(400).json({ error: 'Category name is required.' });
        return;
      }

      const safeImg = sanitizeImageUrl(body.imageUrl) || '/assets/catalog/cat-handicraft.jpg';
      const subcategories = Array.isArray(body.subcategories)
        ? body.subcategories.map((s) => String(s).trim()).filter(Boolean)
        : [];
      const isFeatured = body.isFeatured !== undefined ? Boolean(body.isFeatured) : true;
      const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 20;

      const admin = getSupabaseAdmin();
      if (!admin) {
        const created = createPreviewCategory({
          name,
          description: String(body.description || '').trim(),
          imageUrl: safeImg,
          subcategories,
          isFeatured,
          sortOrder,
        });
        if (!created) {
          res.status(400).json({ error: 'Category with this name already exists.' });
          return;
        }
        res.status(201).json({ category: created });
        return;
      }

      const slug = slugify(name);
      const { data, error } = await admin
        .from('categories')
        .insert({
          slug,
          name,
          description: String(body.description || '').trim(),
          image_url: safeImg,
          subcategories,
          is_featured: isFeatured,
          sort_order: sortOrder,
        })
        .select('*')
        .single();

      if (error || !data) {
        res.status(400).json({ error: 'Unable to create category (slug may already exist).' });
        return;
      }
      res.status(201).json({ category: data });
    }
  );

  router.patch(
    '/admin/categories/:categoryId',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as {
        name?: string;
        description?: string;
        isFeatured?: boolean;
        subcategories?: string[];
      };

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewCategory(req.params.categoryId, body);
        if (!updated) {
          res.status(404).json({ error: 'Category not found.' });
          return;
        }
        res.json({ category: updated });
        return;
      }

      const patch: Record<string, unknown> = {};
      if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
      if (typeof body.description === 'string') patch.description = body.description.trim();
      if (typeof body.isFeatured === 'boolean') patch.is_featured = body.isFeatured;
      if (Array.isArray(body.subcategories)) {
        patch.subcategories = body.subcategories.map((s) => String(s).trim()).filter(Boolean);
      }

      const { data, error } = await admin
        .from('categories')
        .update(patch)
        .eq('id', req.params.categoryId)
        .select('*')
        .single();

      if (error || !data) {
        res.status(400).json({ error: 'Unable to update category.' });
        return;
      }
      res.json({ category: data });
    }
  );

  router.patch(
    '/admin/inventory/:inventoryId',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const body = req.body as { stockQty?: number; lowStockThreshold?: number };
      const stockQty = Number(body.stockQty);
      const lowStockThreshold =
        body.lowStockThreshold !== undefined ? Number(body.lowStockThreshold) : undefined;

      if (!Number.isInteger(stockQty) || stockQty < 0) {
        res.status(400).json({ error: 'Valid non-negative integer stockQty is required.' });
        return;
      }
      if (
        lowStockThreshold !== undefined &&
        (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0)
      ) {
        res.status(400).json({ error: 'Valid non-negative integer lowStockThreshold is required.' });
        return;
      }

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewInventory(req.params.inventoryId, stockQty, lowStockThreshold);
        if (!updated) {
          res.status(404).json({ error: 'Inventory item not found.' });
          return;
        }
        res.json({ inventory: updated });
        return;
      }

      const { data: existing } = await admin
        .from('inventory_items')
        .select('id, stock_qty')
        .eq('id', req.params.inventoryId)
        .maybeSingle();

      if (!existing) {
        res.status(404).json({ error: 'Inventory item not found.' });
        return;
      }

      const delta = stockQty - Number(existing.stock_qty);
      const patch: Record<string, unknown> = {
        stock_qty: stockQty,
        updated_at: new Date().toISOString(),
      };
      if (lowStockThreshold !== undefined) patch.low_stock_threshold = lowStockThreshold;

      const { data: updated, error } = await admin
        .from('inventory_items')
        .update(patch)
        .eq('id', existing.id)
        .select('*')
        .single();

      if (error || !updated) {
        res.status(400).json({ error: 'Unable to update inventory.' });
        return;
      }

      if (delta !== 0) {
        await admin.from('inventory_movements').insert({
          inventory_id: existing.id,
          change_qty: delta,
          reason: delta >= 0 ? 'restock' : 'manual_adjustment',
          actor_id: req.adminActorId ?? null,
          notes: 'Stock updated from Admin Console',
        });
      }

      res.json({ inventory: updated });
    }
  );

  router.patch(
    '/admin/orders/:orderId/status',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const { orderStatus, paymentStatus } = req.body as {
        orderStatus?: string;
        paymentStatus?: string;
      };

      const allowedOrderStatuses = [
        'recorded',
        'confirmed',
        'packed',
        'dispatched',
        'delivered',
        'cancelled',
      ];
      const allowedPaymentStatuses = ['pending', 'paid', 'cod_pending', 'refunded'];

      const patch: Record<string, string> = { updated_at: new Date().toISOString() };
      if (orderStatus) {
        if (!allowedOrderStatuses.includes(orderStatus)) {
          res.status(400).json({ error: 'Invalid order status.' });
          return;
        }
        patch.order_status = orderStatus;
      }
      if (paymentStatus) {
        if (!allowedPaymentStatuses.includes(paymentStatus)) {
          res.status(400).json({ error: 'Invalid payment status.' });
          return;
        }
        patch.payment_status = paymentStatus;
      }

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewOrderStatus(req.params.orderId, { orderStatus, paymentStatus });
        if (!updated) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }
        res.json({ order: updated });
        return;
      }

      const { data, error } = await admin
        .from('orders')
        .update(patch)
        .eq('id', req.params.orderId)
        .select('*')
        .single();

      if (error) {
        res.status(400).json({ error: 'Unable to update order status.' });
        return;
      }
      res.json({ order: data });
    }
  );

  router.patch(
    '/admin/users/:userId/role',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const role = String((req.body as { role?: AppRole }).role || '');
      if (!['customer', 'seller', 'admin'].includes(role)) {
        res.status(400).json({ error: 'Invalid role.' });
        return;
      }
      if (req.adminActorId && req.params.userId === req.adminActorId && role !== 'admin') {
        res.status(400).json({ error: 'Cannot remove your own admin role.' });
        return;
      }

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewUserRole(req.params.userId, role as AppRole);
        if (!updated) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }
        res.json({ user: updated });
        return;
      }

      const { data, error } = await admin
        .from('profiles')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('id', req.params.userId)
        .select('id, email, full_name, role, is_active')
        .single();

      if (error) {
        res.status(400).json({ error: 'Unable to update user role.' });
        return;
      }
      res.json({ user: data });
    }
  );

  router.patch(
    '/admin/users/:userId/status',
    requireAdminAccess,
    async (req: AuthenticatedRequest, res: Response) => {
      const isActive = (req.body as { isActive?: boolean }).isActive;
      if (typeof isActive !== 'boolean') {
        res.status(400).json({ error: 'Boolean isActive value is required.' });
        return;
      }
      if (req.adminActorId && req.params.userId === req.adminActorId && !isActive) {
        res.status(400).json({ error: 'Cannot deactivate your own admin account.' });
        return;
      }

      const admin = getSupabaseAdmin();
      if (!admin) {
        const updated = updatePreviewUserStatus(req.params.userId, isActive);
        if (!updated) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }
        res.json({ user: updated });
        return;
      }

      const { data, error } = await admin
        .from('profiles')
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq('id', req.params.userId)
        .select('id, email, full_name, role, is_active')
        .single();

      if (error) {
        res.status(400).json({ error: 'Unable to update account status.' });
        return;
      }
      res.json({ user: data });
    }
  );

  return router;
}
