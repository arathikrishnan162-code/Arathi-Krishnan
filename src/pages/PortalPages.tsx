import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FolderTree,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { uploadToSupabaseStorage } from '../lib/supabaseClient';
import { AppRole } from '../types/store';

interface SellerInventoryRow {
  id: string;
  product_id: number;
  stock_qty: number;
  reserved_qty: number;
  low_stock_threshold: number;
  products?: { name?: string } | null;
}

interface SellerOrderItemRow {
  id: string;
  product_name_snapshot: string;
  unit_price_inr: number;
  quantity: number;
  fulfillment_status: string;
  orders?: {
    order_number?: string;
    order_status?: string;
    created_at?: string;
    shipping_address?: { city?: string; state?: string; pincode?: string };
  } | null;
}

interface SellerProductRow {
  id: number;
  name: string;
  price_inr: number;
  subcategory: string;
  is_active: boolean;
  categories?: { name?: string } | null;
}

export function SellerDashboardPage() {
  const {
    user,
    userRole,
    sellerProfile,
    accessToken,
    authLoading,
    categories,
    refreshCatalog,
    showToast,
    navigate,
  } = useStore();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sellerProducts, setSellerProducts] = useState<SellerProductRow[]>([]);
  const [inventory, setInventory] = useState<SellerInventoryRow[]>([]);
  const [orderItems, setOrderItems] = useState<SellerOrderItemRow[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});

  // New Product form
  const [name, setName] = useState('');
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug || 'handicrafts');
  const [subcategory, setSubcategory] = useState('');
  const [priceInr, setPriceInr] = useState('');
  const [stockQty, setStockQty] = useState('10');
  const [origin, setOrigin] = useState(sellerProfile?.location || '');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/seller/dashboard', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to load seller dashboard.');
        return;
      }
      setSellerProducts(data.products || []);
      setInventory(data.inventory || []);
      setOrderItems(data.orderItems || []);
      const drafts: Record<string, string> = {};
      for (const inv of data.inventory || []) {
        drafts[inv.id] = String(inv.stock_qty);
      }
      setStockDrafts(drafts);
    } catch {
      setError('Network error while loading seller dashboard.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken && (userRole === 'seller' || userRole === 'admin')) {
      void loadDashboard();
    }
  }, [accessToken, userRole, loadDashboard]);

  if (authLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 text-center text-sm text-[#5E5751]">
        Loading Seller Portal...
      </div>
    );
  }

  if (!user || !accessToken) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <Store className="w-12 h-12 text-[#762D45]/45 mx-auto" strokeWidth={1.5} />
        <h1 className="font-serif text-3xl font-semibold text-[#292929]">Seller Portal</h1>
        <p className="text-sm text-[#5E5751]">
          Sign in with your MagalirMart seller account to manage products, stock levels, and order fulfillments.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (userRole === 'customer' && !sellerProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <Store className="w-12 h-12 text-[#315B45]/50 mx-auto" strokeWidth={1.5} />
        <h1 className="font-serif text-3xl font-semibold text-[#292929]">
          Partner With MagalirMart
        </h1>
        <p className="text-sm text-[#5E5751]">
          Submit your Women Entrepreneur or Self-Help Group (SHG) onboarding application to unlock the Seller Portal.
        </p>
        <button
          type="button"
          onClick={() => navigate('/sell')}
          className="px-6 py-2.5 rounded-lg bg-[#315B45] text-white text-sm font-semibold"
        >
          Apply as a Seller
        </button>
      </div>
    );
  }

  if (userRole === 'customer' && sellerProfile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-8 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Seller Verification Status: {sellerProfile.verification_status.toUpperCase()}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929]">
            {sellerProfile.business_name}
          </h1>
          <p className="text-sm text-[#5E5751] leading-relaxed">
            {sellerProfile.verification_status === 'pending'
              ? 'Your seller onboarding application is awaiting review by the MagalirMart Admin team. Once approved, product creation, inventory controls, and order fulfillment tools will appear here.'
              : 'Your seller storefront is currently paused or awaiting administrative clearance. Please contact our Kanniyakumari support desk for details.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#762D45] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Account</span>
          </button>
        </div>
      </div>
    );
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || Number(priceInr) <= 0 || !shortDescription.trim()) {
      setError('Product name, positive INR price, and short description are required.');
      return;
    }

    setError('');
    setCreatingProduct(true);
    try {
      let imageUrl: string | undefined;
      if (imageFile && sellerProfile) {
        const uploaded = await uploadToSupabaseStorage('product-images', sellerProfile.id, imageFile);
        if (uploaded.error) {
          throw new Error(uploaded.error);
        }
        if (uploaded.publicUrl) {
          imageUrl = uploaded.publicUrl;
        }
      }

      const res = await fetch('/api/seller/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          categorySlug,
          subcategory: subcategory.trim(),
          priceInr: Number(priceInr),
          stockQty: Number(stockQty || 10),
          origin: origin.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim() || shortDescription.trim(),
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to publish product.');
      }

      setName('');
      setSubcategory('');
      setPriceInr('');
      setStockQty('10');
      setShortDescription('');
      setDescription('');
      setImageFile(null);
      showToast('Product published to catalog.');
      await Promise.all([loadDashboard(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product.');
    } finally {
      setCreatingProduct(false);
    }
  };

  const handleUpdateStock = async (inventoryId: string) => {
    const qty = Number(stockDrafts[inventoryId]);
    if (!Number.isInteger(qty) || qty < 0) {
      setError('Enter a valid whole number for stock quantity.');
      return;
    }

    setError('');
    const res = await fetch(`/api/seller/inventory/${inventoryId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ stockQty: qty }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to update stock.');
      return;
    }
    showToast('Inventory updated.');
    await Promise.all([loadDashboard(), refreshCatalog()]);
  };

  const handleUpdateFulfillment = async (itemId: string, fulfillmentStatus: string) => {
    const res = await fetch(`/api/seller/order-items/${itemId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ fulfillmentStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to update order fulfillment.');
      return;
    }
    showToast(`Order item marked ${fulfillmentStatus}.`);
    await loadDashboard();
  };

  const totalStock = inventory.reduce((sum, i) => sum + Math.max(0, i.stock_qty - i.reserved_qty), 0);
  const lowStockCount = inventory.filter(
    (i) => i.stock_qty - i.reserved_qty <= i.low_stock_threshold
  ).length;

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-8">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#315B45]">
            Seller Workspace · {sellerProfile?.verification_status?.toUpperCase() || userRole.toUpperCase()}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
            {sellerProfile?.business_name || 'MagalirMart Seller Portal'}
          </h1>
          <p className="text-sm text-[#5E5751] mt-0.5">
            {sellerProfile?.location || 'Manage artisan catalog listings, stock, and order dispatch.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D9CEC2] text-sm font-medium text-[#292929] hover:border-[#762D45]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/account')}
            className="px-4 py-2 rounded-lg bg-[#FFF9F2] border border-[#E8DFD5] text-sm font-medium text-[#762D45]"
          >
            Account
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#762D45]/10 border border-[#762D45]/30 text-sm text-[#762D45]">
          {error}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-5">
          <p className="text-xs text-[#6B5E57]">Listed Products</p>
          <p className="font-serif text-3xl font-semibold text-[#292929] mt-1 tabular-nums">
            {sellerProducts.length}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-5">
          <p className="text-xs text-[#6B5E57]">Available Stock Units</p>
          <p className="font-serif text-3xl font-semibold text-[#315B45] mt-1 tabular-nums">
            {totalStock}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-5">
          <p className="text-xs text-[#6B5E57]">Low-Stock Alerts</p>
          <p className="font-serif text-3xl font-semibold text-[#762D45] mt-1 tabular-nums">
            {lowStockCount}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-5">
          <p className="text-xs text-[#6B5E57]">Order Line Items</p>
          <p className="font-serif text-3xl font-semibold text-[#292929] mt-1 tabular-nums">
            {orderItems.length}
          </p>
        </div>
      </div>

      {/* Add Product + Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#762D45]" />
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">Add New Product</h2>
          </div>

          {!sellerProfile ? (
            <p className="text-sm text-[#5E5751]">
              Link a Seller Profile under{' '}
              <button
                type="button"
                onClick={() => navigate('/sell')}
                className="text-[#762D45] font-semibold underline"
              >
                Sell on MagalirMart
              </button>{' '}
              to publish products directly as a vendor.
            </p>
          ) : (
            <form onSubmit={handleCreateProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Handwoven Chettinad Cotton Saree"
                  className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Department *
                  </label>
                  <select
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Subcategory
                  </label>
                  <input
                    type="text"
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    placeholder="e.g. Cotton Sarees"
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Price (INR) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="899"
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">Origin</label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Tamil Nadu"
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Short Summary *
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="One-line highlight shown on product cards"
                  className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Craft Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Materials, weave/carving process, dimensions, care notes..."
                  className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Product Photo (Supabase Storage)
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-dashed border-[#C6A15B] bg-[#FFF9F2] cursor-pointer text-xs text-[#5E5751]">
                  <ImagePlus className="w-4 h-4 text-[#762D45]" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Upload product image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={creatingProduct}
                className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60"
              >
                {creatingProduct ? 'Publishing...' : 'Publish Product'}
              </button>
            </form>
          )}
        </div>

        {/* Inventory Table */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">Inventory Control</h2>
            {inventory.length === 0 ? (
              <p className="text-sm text-[#5E5751]">
                No inventory items linked to this seller profile yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-[#6B5E57] border-b border-[#EFE7DD]">
                    <tr>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 px-3">Available</th>
                      <th className="py-2 px-3">Reserved</th>
                      <th className="py-2 pl-3 text-right">Stock Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EAE0]">
                    {inventory.map((inv) => {
                      const available = Math.max(0, inv.stock_qty - inv.reserved_qty);
                      const isLow = available <= inv.low_stock_threshold;
                      return (
                        <tr key={inv.id}>
                          <td className="py-3 pr-3 font-medium text-[#292929]">
                            {inv.products?.name || `Product #${inv.product_id}`}
                            {isLow && (
                              <span className="ml-2 text-[11px] font-semibold text-[#762D45]">
                                Low stock
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 tabular-nums">{available}</td>
                          <td className="py-3 px-3 tabular-nums text-[#6B5E57]">
                            {inv.reserved_qty}
                          </td>
                          <td className="py-3 pl-3">
                            <div className="flex items-center justify-end gap-2">
                              <input
                                type="number"
                                min="0"
                                value={stockDrafts[inv.id] ?? String(inv.stock_qty)}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [inv.id]: e.target.value,
                                  }))
                                }
                                className="w-20 px-2 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => void handleUpdateStock(inv.id)}
                                className="px-2.5 py-1 rounded bg-[#315B45] text-white text-xs font-medium"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Seller Order Fulfillments */}
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Order Line Fulfillments
            </h2>
            {orderItems.length === 0 ? (
              <p className="text-sm text-[#5E5751]">
                No customer orders contain your products yet.
              </p>
            ) : (
              <div className="space-y-3">
                {orderItems.map((oi) => (
                  <div
                    key={oi.id}
                    className="p-4 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#292929]">
                        {oi.orders?.order_number ? `#${oi.orders.order_number} · ` : ''}
                        {oi.product_name_snapshot} × {oi.quantity}
                      </p>
                      <p className="text-xs text-[#5E5751] mt-0.5 tabular-nums">
                        {formatINR(oi.unit_price_inr * oi.quantity)} ·{' '}
                        {oi.orders?.shipping_address?.city || 'India'}{' '}
                        {oi.orders?.shipping_address?.pincode || ''}
                      </p>
                    </div>
                    <select
                      value={oi.fulfillment_status}
                      onChange={(e) => void handleUpdateFulfillment(oi.id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-[#D9CEC2] bg-white text-xs font-medium text-[#292929]"
                    >
                      <option value="recorded">Recorded</option>
                      <option value="packed">Packed</option>
                      <option value="dispatched">Dispatched</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface AdminMetrics {
  totalRevenueInr: number;
  totalOrdersCount: number;
  pendingOrdersCount: number;
  pendingSellersCount: number;
  approvedSellersCount: number;
  activeProductsCount: number;
  lowStockCount: number;
  totalUsersCount: number;
}

interface AdminSellerRow {
  id: string;
  user_id: string | null;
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

interface AdminOrderItemRow {
  id: string;
  product_id: number;
  product_name_snapshot: string;
  unit_price_inr: number;
  quantity: number;
  fulfillment_status: string;
}

interface AdminOrderRow {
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
  shipping_address?: {
    fullName?: string;
    phone?: string;
    houseNo?: string;
    street?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  order_items?: AdminOrderItemRow[];
  created_at: string;
}

interface AdminInventoryRow {
  id: string;
  product_id: number;
  stock_qty: number;
  reserved_qty: number;
  low_stock_threshold: number;
  products?: { name?: string; price_inr?: number } | null;
  seller_profiles?: { business_name?: string } | null;
}

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: AppRole;
  is_active: boolean;
  created_at: string;
}

interface AdminProductRow {
  id: number;
  slug: string;
  seller_id: string;
  category_id: string;
  name: string;
  price_inr: number;
  original_price_inr: number | null;
  subcategory: string;
  origin: string;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_community_product: boolean;
  is_active: boolean;
  seller_profiles?: { business_name?: string } | null;
  categories?: { id?: string; name?: string; slug?: string } | null;
}

interface AdminCategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  subcategories: string[];
  is_featured: boolean;
  sort_order: number;
}

export function AdminDashboardPage() {
  const {
    user,
    userRole,
    accessToken,
    adminToken,
    adminEmail,
    isStaticPreviewAdmin,
    staticAdminClaimed,
    syncPreviewCatalog,
    products: storeProducts,
    categories: storeCategories,
    orders: storeOrders,
    sellerApplications,
    authLoading,
    supabaseConfigured,
    refreshCatalog,
    claimAdminAccess,
    signInAdmin,
    signOutAdmin,
    showToast,
    navigate,
  } = useStore();

  const effectiveAdminToken = adminToken || (userRole === 'admin' ? accessToken : null);

  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    envConfigured: boolean;
    claimed: boolean;
    apiReachable: boolean;
    staticPreview: boolean;
    statusError: string;
  }>({
    loaded: false,
    envConfigured: false,
    claimed: false,
    apiReachable: true,
    staticPreview: false,
    statusError: '',
  });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'sellers' | 'products' | 'categories' | 'orders' | 'inventory' | 'users'
  >('overview');
  const [loading, setLoading] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [error, setError] = useState('');

  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [sellers, setSellers] = useState<AdminSellerRow[]>([]);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [inventory, setInventory] = useState<AdminInventoryRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<AdminCategoryRow[]>([]);

  // Filters & drafts
  const [sellerFilter, setSellerFilter] = useState<'all' | 'pending' | 'approved' | 'suspended'>('all');
  const [sellerSearch, setSellerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  const [invDrafts, setInvDrafts] = useState<Record<string, { stock: string; threshold: string }>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<number, { price: string; orig: string }>>({});

  // Create Product Form
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodSellerId, setProdSellerId] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodSubcategory, setProdSubcategory] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodOrigPrice, setProdOrigPrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodOrigin, setProdOrigin] = useState('Tamil Nadu');
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodBestSeller, setProdBestSeller] = useState(false);
  const [prodNewArrival, setProdNewArrival] = useState(true);
  const [prodCommunity, setProdCommunity] = useState(true);
  const [prodImageFile, setProdImageFile] = useState<File | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Create Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [catFeatured, setCatFeatured] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);

  const loadAuthStatus = useCallback(async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/admin/auth/status', {
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt === 0) {
          await new Promise((r) => window.setTimeout(r, 1200));
          continue;
        }
        const contentType = res.headers.get('content-type') || '';
        const text = await res.text();
        if (!res.ok || !contentType.includes('application/json')) {
          if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
            setAuthStatus({
              loaded: true,
              envConfigured: false,
              claimed: staticAdminClaimed,
              apiReachable: false,
              staticPreview: true,
              statusError: '',
            });
            return;
          }
          setAuthStatus({
            loaded: true,
            envConfigured: false,
            claimed: false,
            apiReachable: false,
            staticPreview: false,
            statusError: res.redirected
              ? 'Session expired on this device. Please refresh this page.'
              : `Backend API unreachable (HTTP ${res.status}). Refresh the page or open the Development App URL.`,
          });
          return;
        }
        const data = JSON.parse(text) as {
          envConfigured?: boolean;
          claimed?: boolean;
          statelessPreview?: boolean;
        };
        if (data.statelessPreview) {
          setAuthStatus({
            loaded: true,
            envConfigured: false,
            claimed: staticAdminClaimed,
            apiReachable: true,
            staticPreview: true,
            statusError: '',
          });
          return;
        }
        setAuthStatus({
          loaded: true,
          envConfigured: Boolean(data.envConfigured),
          claimed: Boolean(data.claimed),
          apiReachable: true,
          staticPreview: false,
          statusError: '',
        });
        return;
      } catch {
        if (attempt === 0) {
          await new Promise((r) => window.setTimeout(r, 1200));
          continue;
        }
        if (!supabaseConfigured) {
          setAuthStatus({
            loaded: true,
            envConfigured: false,
            claimed: staticAdminClaimed,
            apiReachable: false,
            staticPreview: true,
            statusError: '',
          });
          return;
        }
        setAuthStatus({
          loaded: true,
          envConfigured: false,
          claimed: false,
          apiReachable: false,
          staticPreview: false,
          statusError:
            'Cannot connect to the MagalirMart server right now. Check your connection or refresh the page.',
        });
      }
    }
  }, [supabaseConfigured, staticAdminClaimed]);

  const staticHydratedRef = useRef(false);

  useEffect(() => {
    if (!effectiveAdminToken) {
      staticHydratedRef.current = false;
      void loadAuthStatus();
    }
  }, [effectiveAdminToken, loadAuthStatus]);

  const hydrateStaticPreview = useCallback(() => {
    const mappedCats: AdminCategoryRow[] = storeCategories.map((c, idx) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      image_url: c.image,
      subcategories: c.subcategories,
      is_featured: Boolean(c.featured),
      sort_order: idx + 1,
    }));

    const sellerMap = new Map<string, AdminSellerRow>();
    for (const p of storeProducts) {
      const makerName = p.maker || 'MagalirMart Artisan Partner';
      const sid = `seller-${makerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`;
      if (!sellerMap.has(sid)) {
        sellerMap.set(sid, {
          id: sid,
          user_id: null,
          business_name: makerName,
          seller_type: p.isCommunityProduct ? 'Self-Help Group (SHG)' : 'Woman Entrepreneur',
          contact_person: 'Artisan Coordinator',
          phone: '+91 94884 11855',
          email: 'sellers@magalirmart.in',
          location: p.origin || 'Tamil Nadu',
          primary_category: p.category,
          description: `Verified maker collective for ${p.category}.`,
          verification_status: 'approved',
          created_at: new Date().toISOString(),
        });
      }
    }
    for (const app of sellerApplications) {
      if (!sellerMap.has(app.id)) {
        sellerMap.set(app.id, {
          id: app.id,
          user_id: null,
          business_name: app.businessName,
          seller_type: app.sellerType,
          contact_person: app.contactPerson,
          phone: app.phone,
          email: app.email,
          location: app.location,
          primary_category: app.category,
          description: app.description,
          verification_status:
            app.status === 'approved' || app.status === 'suspended' ? app.status : 'pending',
          created_at: app.submittedAt,
        });
      }
    }
    const mappedSellers = Array.from(sellerMap.values());

    const mappedProducts: AdminProductRow[] = storeProducts.map((p) => {
      const sid = `seller-${(p.maker || 'MagalirMart Artisan Partner')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32)}`;
      const cat = storeCategories.find((c) => c.name === p.category) || storeCategories[0];
      return {
        id: p.id,
        slug: p.slug,
        seller_id: sid,
        category_id: cat?.id || '',
        name: p.name,
        price_inr: p.price,
        original_price_inr: p.originalPrice ?? null,
        subcategory: p.subcategory,
        origin: p.origin,
        is_active: true,
        is_best_seller: Boolean(p.isBestSeller),
        is_new_arrival: Boolean(p.isNewArrival),
        is_community_product: Boolean(p.isCommunityProduct),
        seller_profiles: { business_name: p.maker },
        categories: cat ? { id: cat.id, name: cat.name, slug: cat.slug } : null,
      };
    });

    const mappedInventory: AdminInventoryRow[] = storeProducts.map((p, idx) => ({
      id: `inv-${p.id}`,
      product_id: p.id,
      stock_qty: typeof p.availableQty === 'number' ? p.availableQty : idx % 5 === 0 ? 4 : 18,
      reserved_qty: 0,
      low_stock_threshold: 5,
      products: { name: p.name, price_inr: p.price },
      seller_profiles: { business_name: p.maker },
    }));

    const mappedOrders: AdminOrderRow[] =
      storeOrders.length > 0
        ? storeOrders.map((o) => ({
            id: o.orderId,
            order_number: o.orderId,
            customer_email: o.address.email || 'customer@magalirmart.in',
            subtotal_inr: typeof o.subtotal === 'number' ? o.subtotal : o.total,
            shipping_fee_inr: typeof o.shippingFee === 'number' ? o.shippingFee : 0,
            total_inr: o.total,
            payment_method: o.paymentMethod,
            payment_status: o.paymentMethod === 'cod' ? 'cod_pending' : 'paid',
            delivery_method: o.deliveryMethod || 'Standard Delivery',
            order_status: o.status === 'Order Request Recorded' ? 'recorded' : String(o.status),
            created_at: o.createdAt,
            shipping_address: {
              fullName: o.address.fullName,
              phone: o.address.phone,
              houseNo: o.address.houseNo,
              street: o.address.street,
              city: o.address.city,
              state: o.address.state,
              pincode: o.address.pincode,
            },
            order_items: o.items.map((oi, i) => ({
              id: `${o.orderId}-${i}`,
              product_id: oi.productId,
              product_name_snapshot: oi.name,
              unit_price_inr: oi.price,
              quantity: oi.quantity,
              fulfillment_status: 'recorded',
            })),
          }))
        : [
            {
              id: 'ord-preview-1',
              order_number: 'MM-482910',
              customer_email: 'lakshmi.nair@example.in',
              subtotal_inr: 1598,
              shipping_fee_inr: 0,
              total_inr: 1598,
              payment_method: 'upi',
              payment_status: 'paid',
              delivery_method: 'Standard Delivery',
              order_status: 'confirmed',
              created_at: new Date().toISOString(),
              shipping_address: {
                fullName: 'Lakshmi Nair',
                phone: '9840123456',
                houseNo: '42B',
                street: 'Temple West Street',
                city: 'Madurai',
                state: 'Tamil Nadu',
                pincode: '625001',
              },
              order_items: [
                {
                  id: 'oi-preview-1',
                  product_id: 1,
                  product_name_snapshot: 'Kumari Pattu Saree',
                  unit_price_inr: 799,
                  quantity: 2,
                  fulfillment_status: 'confirmed',
                },
              ],
            },
          ];

    const mappedUsers: AdminUserRow[] = [
      {
        id: 'usr-preview-admin',
        email: adminEmail || 'admin@magalirmart.in',
        full_name: 'MagalirMart Administrator',
        phone: '+91 94884 11855',
        role: 'admin',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 'usr-preview-seller',
        email: 'weavers@magalirmart.in',
        full_name: 'Meenakshi Sundaram',
        phone: '+91 94884 11855',
        role: 'seller',
        is_active: true,
        created_at: new Date().toISOString(),
      },
      {
        id: 'usr-preview-customer',
        email: 'lakshmi.nair@example.in',
        full_name: 'Lakshmi Nair',
        phone: '+91 98401 23456',
        role: 'customer',
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ];

    const totalRev = mappedOrders
      .filter((o) => o.order_status !== 'cancelled')
      .reduce((sum, o) => sum + o.total_inr, 0);

    setPreviewMode(true);
    setCategories(mappedCats);
    setSellers(mappedSellers);
    setProducts(mappedProducts);
    setInventory(mappedInventory);
    setOrders(mappedOrders);
    setUsers(mappedUsers);
    setMetrics({
      totalRevenueInr: totalRev,
      totalOrdersCount: mappedOrders.length,
      pendingOrdersCount: mappedOrders.filter((o) =>
        ['recorded', 'confirmed', 'packed'].includes(o.order_status)
      ).length,
      pendingSellersCount: mappedSellers.filter((s) => s.verification_status === 'pending').length,
      approvedSellersCount: mappedSellers.filter((s) => s.verification_status === 'approved').length,
      activeProductsCount: mappedProducts.filter((p) => p.is_active).length,
      lowStockCount: mappedInventory.filter((i) => i.stock_qty - i.reserved_qty <= i.low_stock_threshold).length,
      totalUsersCount: mappedUsers.length,
    });

    const nextInvDrafts: Record<string, { stock: string; threshold: string }> = {};
    for (const inv of mappedInventory) {
      nextInvDrafts[inv.id] = {
        stock: String(inv.stock_qty),
        threshold: String(inv.low_stock_threshold),
      };
    }
    setInvDrafts(nextInvDrafts);

    const nextPriceDrafts: Record<number, { price: string; orig: string }> = {};
    for (const p of mappedProducts) {
      nextPriceDrafts[p.id] = {
        price: String(p.price_inr),
        orig: p.original_price_inr ? String(p.original_price_inr) : '',
      };
    }
    setPriceDrafts(nextPriceDrafts);

    setProdSellerId((prev) => prev || (mappedSellers.length > 0 ? mappedSellers[0].id : ''));
    setProdCategoryId((prev) => prev || (mappedCats.length > 0 ? mappedCats[0].id : ''));
  }, [storeCategories, storeProducts, storeOrders, sellerApplications, adminEmail]);

  const loadOverview = useCallback(
    async (forceStatic = false) => {
      if (!effectiveAdminToken) return;
      if (isStaticPreviewAdmin) {
        if (!forceStatic && staticHydratedRef.current) return;
        staticHydratedRef.current = true;
        hydrateStaticPreview();
        return;
      }

      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${effectiveAdminToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401 && adminToken) {
            await signOutAdmin();
          }
          setError(data.error || 'Unable to load admin overview.');
          return;
        }
        setPreviewMode(Boolean(data.previewMode));
        setMetrics(data.metrics || null);
        setSellers(data.sellers || []);
        setOrders(data.orders || []);
        setInventory(data.inventory || []);
        setUsers(data.users || []);
        setProducts(data.products || []);
        setCategories(data.categories || []);

        const nextInvDrafts: Record<string, { stock: string; threshold: string }> = {};
        for (const inv of data.inventory || []) {
          nextInvDrafts[inv.id] = {
            stock: String(inv.stock_qty),
            threshold: String(inv.low_stock_threshold),
          };
        }
        setInvDrafts(nextInvDrafts);

        const nextPriceDrafts: Record<number, { price: string; orig: string }> = {};
        for (const p of data.products || []) {
          nextPriceDrafts[p.id] = {
            price: String(p.price_inr),
            orig: p.original_price_inr ? String(p.original_price_inr) : '',
          };
        }
        setPriceDrafts(nextPriceDrafts);

        if (Array.isArray(data.sellers)) {
          const firstApproved = data.sellers.find(
            (s: AdminSellerRow) => s.verification_status === 'approved'
          );
          if (firstApproved) {
            setProdSellerId((prev) => prev || firstApproved.id);
          }
        }
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setProdCategoryId((prev) => prev || data.categories[0].id);
        }
      } catch {
        setError('Network error loading admin data.');
      } finally {
        setLoading(false);
      }
    },
    [effectiveAdminToken, isStaticPreviewAdmin, hydrateStaticPreview, adminToken, signOutAdmin]
  );

  useEffect(() => {
    if (effectiveAdminToken) {
      void loadOverview();
    }
  }, [effectiveAdminToken, loadOverview]);

  useEffect(() => {
    if (!isStaticPreviewAdmin || !staticHydratedRef.current) return;
    const totalRev = orders
      .filter((o) => o.order_status !== 'cancelled')
      .reduce((sum, o) => sum + o.total_inr, 0);
    setMetrics({
      totalRevenueInr: totalRev,
      totalOrdersCount: orders.length,
      pendingOrdersCount: orders.filter((o) =>
        ['recorded', 'confirmed', 'packed'].includes(o.order_status)
      ).length,
      pendingSellersCount: sellers.filter((s) => s.verification_status === 'pending').length,
      approvedSellersCount: sellers.filter((s) => s.verification_status === 'approved').length,
      activeProductsCount: products.filter((p) => p.is_active).length,
      lowStockCount: inventory.filter((i) => i.stock_qty - i.reserved_qty <= i.low_stock_threshold).length,
      totalUsersCount: users.length,
    });
  }, [isStaticPreviewAdmin, orders, sellers, products, inventory, users]);

  const filteredSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();
    return sellers.filter((s) => {
      if (sellerFilter !== 'all' && s.verification_status !== sellerFilter) return false;
      if (
        q &&
        !(
          s.business_name.toLowerCase().includes(q) ||
          s.contact_person.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [sellers, sellerFilter, sellerSearch]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.seller_profiles?.business_name || '').toLowerCase().includes(q) ||
        (p.categories?.name || '').toLowerCase().includes(q)
      );
    });
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.order_status !== orderStatusFilter) return false;
      if (
        q &&
        !(
          o.order_number.toLowerCase().includes(q) ||
          o.customer_email.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredInventory = useMemo(() => {
    return inventory.filter((i) => {
      const available = Math.max(0, i.stock_qty - i.reserved_qty);
      if (lowStockOnly && available > i.low_stock_threshold) return false;
      return true;
    });
  }, [inventory, lowStockOnly]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.phone || '').includes(q)
      );
    });
  }, [users, userSearch]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isClaimMode = authStatus.loaded && !authStatus.envConfigured && !authStatus.claimed;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setAuthError('Please enter a valid administrator email address.');
      return;
    }
    if (loginPassword.length < 6) {
      setAuthError('Admin password must be at least 6 characters.');
      return;
    }
    if (isClaimMode && loginPassword !== confirmPassword) {
      setAuthError('Password and confirmation do not match.');
      return;
    }

    setAuthError('');
    setAuthSubmitting(true);
    const result = isClaimMode
      ? await claimAdminAccess(loginEmail.trim(), loginPassword, {
          forcePreview: authStatus.staticPreview,
        })
      : await signInAdmin(loginEmail.trim(), loginPassword, {
          forcePreview: authStatus.staticPreview,
        });
    setAuthSubmitting(false);

    if (!result.ok) {
      setAuthError(result.error || 'Authentication failed.');
      await loadAuthStatus();
      return;
    }

    setLoginPassword('');
    setConfirmPassword('');
  };

  if (authLoading && !adminToken) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 text-center text-sm text-[#5E5751]">
        Verifying admin session...
      </div>
    );
  }

  if (!effectiveAdminToken) {
    const isClaimMode = authStatus.loaded && !authStatus.envConfigured && !authStatus.claimed;

    return (
      <div className="max-w-md mx-auto px-4 py-6 sm:py-12">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-5 sm:p-8 space-y-4">
          <div className="text-center space-y-1.5">
            <div className="w-11 h-11 rounded-2xl bg-[#762D45]/10 text-[#762D45] flex items-center justify-center mx-auto">
              {isClaimMode ? <KeyRound className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45] pt-1">
              {isClaimMode ? 'Initial Admin Setup' : 'Protected Operations Console'}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#292929]">
              MagalirMart Admin Panel
            </h1>
            <p className="text-xs text-[#5E5751] leading-relaxed">
              {isClaimMode
                ? 'Claim your Administrator email and password for this preview session. For production deployments, set ADMIN_EMAIL and ADMIN_PASSCODE in Settings → Secrets.'
                : 'Sign in with your verified Administrator email and password to manage sellers, products, categories, orders, and inventory.'}
            </p>
          </div>

          {authStatus.staticPreview && (
            <div className="p-3 rounded-xl bg-[#FFF9F2] border border-[#C6A15B]/60 text-xs text-[#4A433E]">
              Preview Session Mode — enter your Admin Email & Password below to open the console. To lock access via environment secrets across deployments, set ADMIN_EMAIL and ADMIN_PASSCODE in Environment Variables.
            </div>
          )}

          {!authStatus.apiReachable && !authStatus.staticPreview && authStatus.statusError && (
            <div className="p-3 rounded-xl bg-[#FFF9F2] border border-[#C6A15B] text-xs text-[#4A433E] space-y-2">
              <p className="font-medium text-[#762D45]">{authStatus.statusError}</p>
              <button
                type="button"
                onClick={() => void loadAuthStatus()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#762D45] text-white text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Connection</span>
              </button>
            </div>
          )}

          {user && userRole !== 'admin' && (
            <div className="p-3 rounded-xl bg-[#FFF9F2] border border-[#C6A15B]/40 text-xs text-[#5E5751]">
              Currently signed into storefront as <span className="font-medium text-[#292929]">{user.email}</span> ({userRole}). Enter Administrator credentials below to open the Admin Console.
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">
                {isClaimMode ? 'Create Admin Password' : 'Admin Password'}
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password (min 6 chars)"
                autoComplete={isClaimMode ? 'new-password' : 'current-password'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
              />
            </div>

            {isClaimMode && (
              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Confirm Admin Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter admin password"
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs text-[#762D45] bg-[#762D45]/10 px-3 py-2 rounded-lg">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting || !authStatus.loaded}
              className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60"
            >
              {authSubmitting
                ? 'Verifying...'
                : isClaimMode
                  ? 'Claim Admin Access & Open Console'
                  : 'Sign In to Admin Panel'}
            </button>
          </form>

          {!supabaseConfigured && (
            <p className="text-[11px] text-center text-[#6B5E57] pt-2 border-t border-[#EFE7DD]">
              Preview store data is ready immediately; connect Supabase keys in Secrets anytime for persistent PostgreSQL storage.
            </p>
          )}
        </div>
      </div>
    );
  }

  const updateSellerStatus = async (sellerId: string, status: 'pending' | 'approved' | 'suspended') => {
    if (isStaticPreviewAdmin) {
      setSellers((prev) =>
        prev.map((s) => (s.id === sellerId ? { ...s, verification_status: status } : s))
      );
      showToast(`Seller marked ${status}.`);
      return;
    }

    const res = await fetch(`/api/admin/sellers/${sellerId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || 'Unable to update seller status.');
      return;
    }
    showToast(`Seller marked ${status}.`);
    await Promise.all([loadOverview(), refreshCatalog()]);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodSellerId || !prodCategoryId || Number(prodPrice) <= 0) {
      setError('Product name, seller, category, and positive INR price are required.');
      return;
    }
    setError('');
    setSavingProduct(true);
    try {
      if (isStaticPreviewAdmin) {
        const nextId = Math.max(100, ...products.map((p) => p.id), ...storeProducts.map((p) => p.id)) + 1;
        const sellerObj = sellers.find((s) => s.id === prodSellerId);
        const catObj = categories.find((c) => c.id === prodCategoryId);
        const priceNum = Number(prodPrice);
        const origNum = prodOrigPrice ? Number(prodOrigPrice) : null;
        const stockNum = Math.max(0, Math.floor(Number(prodStock || 10)));
        const slug = `${prodName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${nextId}`;

        const newAdminProd: AdminProductRow = {
          id: nextId,
          slug,
          seller_id: prodSellerId,
          category_id: prodCategoryId,
          name: prodName.trim(),
          price_inr: priceNum,
          original_price_inr: origNum,
          subcategory: prodSubcategory.trim(),
          origin: prodOrigin.trim() || 'Tamil Nadu',
          is_active: true,
          is_best_seller: prodBestSeller,
          is_new_arrival: prodNewArrival,
          is_community_product: prodCommunity,
          seller_profiles: sellerObj ? { business_name: sellerObj.business_name } : null,
          categories: catObj ? { id: catObj.id, name: catObj.name, slug: catObj.slug } : null,
        };
        const newInv: AdminInventoryRow = {
          id: `inv-${nextId}`,
          product_id: nextId,
          stock_qty: stockNum,
          reserved_qty: 0,
          low_stock_threshold: 5,
          products: { name: newAdminProd.name, price_inr: priceNum },
          seller_profiles: sellerObj ? { business_name: sellerObj.business_name } : null,
        };

        setProducts((prev) => [newAdminProd, ...prev]);
        setPriceDrafts((prev) => ({
          ...prev,
          [nextId]: { price: String(priceNum), orig: origNum ? String(origNum) : '' },
        }));
        setInventory((prev) => [newInv, ...prev]);
        setInvDrafts((prev) => ({
          ...prev,
          [newInv.id]: { stock: String(stockNum), threshold: '5' },
        }));
        syncPreviewCatalog([
          {
            id: nextId,
            slug,
            name: prodName.trim(),
            price: priceNum,
            originalPrice: origNum ?? undefined,
            category: catObj?.name || 'Handicrafts',
            subcategory: prodSubcategory.trim(),
            collectionTags: [],
            maker: sellerObj?.business_name || 'MagalirMart Artisan Partner',
            origin: prodOrigin.trim() || 'Tamil Nadu',
            inStock: stockNum > 0,
            stockLabel: stockNum > 0 ? 'In Stock' : 'Out of Stock',
            availableQty: stockNum,
            images: ['/assets/catalog/prod-60-palm-basket-1.jpg'],
            shortDescription: prodShortDesc.trim() || prodName.trim(),
            description: prodDesc.trim() || prodShortDesc.trim() || prodName.trim(),
            specifications: [],
            isBestSeller: prodBestSeller,
            isNewArrival: prodNewArrival,
            isCommunityProduct: prodCommunity,
          },
          ...storeProducts,
        ]);

        setProdName('');
        setProdSubcategory('');
        setProdPrice('');
        setProdOrigPrice('');
        setProdStock('10');
        setProdShortDesc('');
        setProdDesc('');
        setProdImageFile(null);
        setShowAddProduct(false);
        showToast('Product added to preview catalog.');
        return;
      }

      let imageUrl: string | undefined;
      if (prodImageFile && supabaseConfigured) {
        const uploaded = await uploadToSupabaseStorage('product-images', prodSellerId, prodImageFile);
        if (uploaded.error) throw new Error(uploaded.error);
        if (uploaded.publicUrl) imageUrl = uploaded.publicUrl;
      }

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${effectiveAdminToken}`,
        },
        body: JSON.stringify({
          name: prodName.trim(),
          sellerId: prodSellerId,
          categoryId: prodCategoryId,
          subcategory: prodSubcategory.trim(),
          priceInr: Number(prodPrice),
          originalPriceInr: prodOrigPrice ? Number(prodOrigPrice) : null,
          stockQty: Number(prodStock || 10),
          origin: prodOrigin.trim() || 'Tamil Nadu',
          shortDescription: prodShortDesc.trim(),
          description: prodDesc.trim() || prodShortDesc.trim(),
          imageUrl,
          isBestSeller: prodBestSeller,
          isNewArrival: prodNewArrival,
          isCommunityProduct: prodCommunity,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to create product.');

      setProdName('');
      setProdSubcategory('');
      setProdPrice('');
      setProdOrigPrice('');
      setProdStock('10');
      setProdShortDesc('');
      setProdDesc('');
      setProdImageFile(null);
      setShowAddProduct(false);
      showToast('Product added to catalog.');
      await Promise.all([loadOverview(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const updateProductPatch = async (
    productId: number,
    patch: {
      priceInr?: number;
      originalPriceInr?: number | null;
      isActive?: boolean;
      isBestSeller?: boolean;
      isNewArrival?: boolean;
    }
  ) => {
    setError('');
    if (isStaticPreviewAdmin) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? {
                ...p,
                ...(patch.priceInr !== undefined ? { price_inr: patch.priceInr } : {}),
                ...(patch.originalPriceInr !== undefined
                  ? { original_price_inr: patch.originalPriceInr }
                  : {}),
                ...(typeof patch.isActive === 'boolean' ? { is_active: patch.isActive } : {}),
                ...(typeof patch.isBestSeller === 'boolean'
                  ? { is_best_seller: patch.isBestSeller }
                  : {}),
                ...(typeof patch.isNewArrival === 'boolean'
                  ? { is_new_arrival: patch.isNewArrival }
                  : {}),
              }
            : p
        )
      );
      syncPreviewCatalog(
        storeProducts.map((p) =>
          p.id === productId
            ? {
                ...p,
                ...(patch.priceInr !== undefined ? { price: patch.priceInr } : {}),
                ...(patch.originalPriceInr !== undefined
                  ? { originalPrice: patch.originalPriceInr ?? undefined }
                  : {}),
                ...(typeof patch.isBestSeller === 'boolean'
                  ? { isBestSeller: patch.isBestSeller }
                  : {}),
                ...(typeof patch.isNewArrival === 'boolean'
                  ? { isNewArrival: patch.isNewArrival }
                  : {}),
              }
            : p
        )
      );
      showToast('Product updated in preview.');
      return;
    }

    const res = await fetch(`/api/admin/products/${productId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to update product.');
      return;
    }
    showToast('Product updated.');
    await Promise.all([loadOverview(), refreshCatalog()]);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      setError('Category name is required.');
      return;
    }
    setError('');
    setSavingCategory(true);
    try {
      if (isStaticPreviewAdmin) {
        const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const subs = catSubs.split(',').map((s) => s.trim()).filter(Boolean);
        const newCat: AdminCategoryRow = {
          id: `cat-${slug}-${Date.now().toString(36)}`,
          slug,
          name: catName.trim(),
          description: catDesc.trim(),
          image_url: '/assets/catalog/cat-handicraft.jpg',
          subcategories: subs,
          is_featured: catFeatured,
          sort_order: categories.length + 1,
        };
        setCategories((prev) => [...prev, newCat]);
        syncPreviewCatalog(undefined, [
          ...storeCategories,
          {
            id: newCat.id,
            slug: newCat.slug,
            name: newCat.name,
            description: newCat.description,
            image: newCat.image_url,
            subcategories: newCat.subcategories,
            featured: newCat.is_featured,
          },
        ]);
        setCatName('');
        setCatDesc('');
        setCatSubs('');
        showToast('Category created in preview.');
        return;
      }

      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${effectiveAdminToken}`,
        },
        body: JSON.stringify({
          name: catName.trim(),
          description: catDesc.trim(),
          subcategories: catSubs
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          isFeatured: catFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to add category.');
      setCatName('');
      setCatDesc('');
      setCatSubs('');
      showToast('Category created.');
      await Promise.all([loadOverview(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setSavingCategory(false);
    }
  };

  const toggleCategoryFeatured = async (cat: AdminCategoryRow) => {
    if (isStaticPreviewAdmin) {
      const nextFeatured = !cat.is_featured;
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_featured: nextFeatured } : c))
      );
      syncPreviewCatalog(
        undefined,
        storeCategories.map((c) => (c.id === cat.id ? { ...c, featured: nextFeatured } : c))
      );
      showToast(`${cat.name} updated.`);
      return;
    }

    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify({ isFeatured: !cat.is_featured }),
    });
    if (!res.ok) {
      setError('Unable to update category visibility.');
      return;
    }
    showToast(`${cat.name} updated.`);
    await Promise.all([loadOverview(), refreshCatalog()]);
  };

  const updateOrderStatus = async (
    orderId: string,
    patch: { orderStatus?: string; paymentStatus?: string }
  ) => {
    if (isStaticPreviewAdmin) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...(patch.orderStatus ? { order_status: patch.orderStatus } : {}),
                ...(patch.paymentStatus ? { payment_status: patch.paymentStatus } : {}),
              }
            : o
        )
      );
      showToast('Order status updated.');
      return;
    }

    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || 'Unable to update order.');
      return;
    }
    showToast('Order status updated.');
    await loadOverview();
  };

  const updateInventoryItem = async (inventoryId: string) => {
    const draft = invDrafts[inventoryId];
    if (!draft) return;
    const stockQty = Number(draft.stock);
    const lowStockThreshold = Number(draft.threshold);
    if (!Number.isInteger(stockQty) || stockQty < 0 || !Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      setError('Stock and alert threshold must be whole non-negative numbers.');
      return;
    }
    setError('');
    if (isStaticPreviewAdmin) {
      const target = inventory.find((i) => i.id === inventoryId);
      setInventory((prev) =>
        prev.map((i) =>
          i.id === inventoryId
            ? { ...i, stock_qty: stockQty, low_stock_threshold: lowStockThreshold }
            : i
        )
      );
      if (target) {
        syncPreviewCatalog(
          storeProducts.map((p) =>
            p.id === target.product_id
              ? {
                  ...p,
                  availableQty: stockQty,
                  inStock: stockQty > 0,
                  stockLabel: stockQty > 0 ? 'In Stock' : 'Out of Stock',
                }
              : p
          )
        );
      }
      showToast('Inventory updated in preview.');
      return;
    }

    const res = await fetch(`/api/admin/inventory/${inventoryId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify({ stockQty, lowStockThreshold }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to update inventory.');
      return;
    }
    showToast('Inventory updated.');
    await Promise.all([loadOverview(), refreshCatalog()]);
  };

  const updateUserRole = async (userId: string, role: AppRole) => {
    if (isStaticPreviewAdmin) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
      showToast(`User role changed to ${role}.`);
      return;
    }

    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error || 'Unable to update user role.');
      return;
    }
    showToast(`User role changed to ${role}.`);
    await loadOverview();
  };

  const toggleUserActive = async (targetUser: AdminUserRow) => {
    if (isStaticPreviewAdmin) {
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: !targetUser.is_active } : u))
      );
      showToast(targetUser.is_active ? 'Account deactivated.' : 'Account reactivated.');
      return;
    }

    const res = await fetch(`/api/admin/users/${targetUser.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${effectiveAdminToken}`,
      },
      body: JSON.stringify({ isActive: !targetUser.is_active }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to update user status.');
      return;
    }
    showToast(targetUser.is_active ? 'Account deactivated.' : 'Account reactivated.');
    await loadOverview();
  };

  const approvedSellers = sellers.filter((s) => s.verification_status === 'approved');
  const pendingSellers = metrics?.pendingSellersCount ?? sellers.filter((s) => s.verification_status === 'pending').length;
  const lowStockItems =
    metrics?.lowStockCount ??
    inventory.filter((i) => i.stock_qty - i.reserved_qty <= i.low_stock_threshold).length;

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-7">
      {/* Admin Header */}
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Marketplace Control Center
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
            MagalirMart Admin Panel
          </h1>
          <p className="text-sm text-[#5E5751] mt-0.5">
            Signed in as <span className="font-medium text-[#292929]">{adminEmail || user?.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D9CEC2] text-sm font-medium text-[#292929] hover:border-[#762D45]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-4 py-2 rounded-lg border border-[#D9CEC2] text-sm font-medium text-[#292929] hover:border-[#762D45]"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFF9F2] border border-[#E8DFD5] text-sm font-medium text-[#762D45] hover:border-[#762D45]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {previewMode && (
        <div className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#C6A15B]/50 text-xs text-[#4A433E]">
          Preview Store Mode active — managing live server-side preview records. Add your Supabase keys and <code className="font-mono">ADMIN_EMAIL</code> / <code className="font-mono">ADMIN_PASSCODE</code> in Settings → Secrets for persistent PostgreSQL storage.
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-[#762D45]/10 border border-[#762D45]/30 text-sm text-[#762D45]">
          {error}
        </div>
      )}

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Gross Revenue</p>
          <p className="font-serif text-2xl font-semibold text-[#315B45] mt-1 tabular-nums">
            {formatINR(metrics?.totalRevenueInr || 0)}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Total Orders</p>
          <p className="font-serif text-2xl font-semibold text-[#292929] mt-1 tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Active Products</p>
          <p className="font-serif text-2xl font-semibold text-[#292929] mt-1 tabular-nums">
            {metrics?.activeProductsCount ?? products.filter((p) => p.is_active).length}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Pending Sellers</p>
          <p className="font-serif text-2xl font-semibold text-[#762D45] mt-1 tabular-nums">
            {pendingSellers}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Low-Stock SKUs</p>
          <p className="font-serif text-2xl font-semibold text-[#762D45] mt-1 tabular-nums">
            {lowStockItems}
          </p>
        </div>
        <div className="bg-white border border-[#E8DFD5] rounded-xl p-4">
          <p className="text-xs text-[#6B5E57]">Users</p>
          <p className="font-serif text-2xl font-semibold text-[#315B45] mt-1 tabular-nums">
            {users.length}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8DFD5] pb-3">
        {[
          { key: 'overview', label: 'Overview', icon: LayoutDashboard },
          { key: 'sellers', label: `Sellers (${sellers.length})`, icon: Store },
          { key: 'products', label: `Products (${products.length})`, icon: ShoppingBag },
          { key: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
          { key: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { key: 'inventory', label: 'Inventory', icon: AlertTriangle },
          { key: 'users', label: `Users (${users.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#762D45] text-white'
                  : 'bg-white border border-[#E8DFD5] text-[#292929] hover:border-[#762D45]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#292929]">
                Seller Onboarding Queue
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('sellers')}
                className="text-xs font-semibold text-[#762D45] hover:underline"
              >
                Manage All →
              </button>
            </div>
            {sellers.filter((s) => s.verification_status === 'pending').length === 0 ? (
              <p className="text-sm text-[#5E5751]">
                No pending seller applications. {approvedSellers.length} verified partners active.
              </p>
            ) : (
              <div className="space-y-3">
                {sellers
                  .filter((s) => s.verification_status === 'pending')
                  .slice(0, 4)
                  .map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#292929]">{s.business_name}</p>
                        <p className="text-xs text-[#5E5751]">
                          {s.seller_type} · {s.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void updateSellerStatus(s.id, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-[#315B45] text-white text-xs font-semibold shrink-0"
                      >
                        Approve
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#292929]">
                Recent Marketplace Orders
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="text-xs font-semibold text-[#762D45] hover:underline"
              >
                All Orders →
              </button>
            </div>
            {orders.length === 0 ? (
              <p className="text-sm text-[#5E5751]">No customer orders recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {orders.slice(0, 5).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#292929] tabular-nums">
                        #{ord.order_number}
                      </p>
                      <p className="text-xs text-[#6B5E57]">{ord.customer_email}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">{formatINR(Number(ord.total_inr))}</p>
                      <p className="text-xs capitalize text-[#315B45]">{ord.order_status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SELLERS TAB */}
      {activeTab === 'sellers' && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Women Entrepreneurs & SHG Profiles
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#FFF9F2] border border-[#D9CEC2] rounded-lg px-3">
                <Search className="w-3.5 h-3.5 text-[#8C7F77] mr-2" />
                <input
                  type="search"
                  value={sellerSearch}
                  onChange={(e) => setSellerSearch(e.target.value)}
                  placeholder="Search sellers..."
                  className="py-1.5 text-xs bg-transparent focus:outline-none"
                />
              </div>
              <select
                value={sellerFilter}
                onChange={(e) => setSellerFilter(e.target.value as typeof sellerFilter)}
                className="px-3 py-1.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredSellers.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-semibold text-[#292929]">{s.business_name}</h3>
                    <span
                      className={`text-xs font-semibold uppercase ${
                        s.verification_status === 'approved'
                          ? 'text-[#315B45]'
                          : s.verification_status === 'suspended'
                            ? 'text-[#762D45]'
                            : 'text-[#8B6826]'
                      }`}
                    >
                      {s.verification_status}
                    </span>
                  </div>
                  <p className="text-xs text-[#5E5751]">
                    {s.seller_type} · {s.primary_category} · {s.location}
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    Contact: {s.contact_person} ({s.phone}) · {s.email}
                  </p>
                  {s.description && (
                    <p className="text-xs text-[#4A433E] max-w-2xl pt-0.5">{s.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {s.verification_status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => void updateSellerStatus(s.id, 'approved')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#315B45] text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                  {s.verification_status !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => void updateSellerStatus(s.id, 'pending')}
                      className="px-3 py-1.5 rounded-lg border border-[#D9CEC2] bg-white text-[#292929] text-xs font-medium"
                    >
                      Set Pending
                    </button>
                  )}
                  {s.verification_status !== 'suspended' && (
                    <button
                      type="button"
                      onClick={() => void updateSellerStatus(s.id, 'suspended')}
                      className="px-3 py-1.5 rounded-lg border border-[#762D45] text-[#762D45] text-xs font-semibold"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {activeTab === 'products' && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Catalog Products ({filteredProducts.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#FFF9F2] border border-[#D9CEC2] rounded-lg px-3">
                <Search className="w-3.5 h-3.5 text-[#8C7F77] mr-2" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product or maker..."
                  className="py-1.5 text-xs bg-transparent focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddProduct((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#762D45] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddProduct ? 'Close Form' : 'Add Product'}</span>
              </button>
            </div>
          </div>

          {showAddProduct && (
            <form
              onSubmit={handleCreateProduct}
              className="p-5 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] space-y-4"
            >
              <h3 className="font-serif text-lg font-semibold text-[#292929]">
                Add Product to Marketplace
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Organic Cold-Pressed Coconut Oil"
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Seller / SHG Partner *
                  </label>
                  <select
                    value={prodSellerId}
                    onChange={(e) => setProdSellerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  >
                    <option value="">Select Seller</option>
                    {approvedSellers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.business_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Department *
                  </label>
                  <select
                    value={prodCategoryId}
                    onChange={(e) => setProdCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Selling Price (INR) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Original MRP (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={prodOrigPrice}
                    onChange={(e) => setProdOrigPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={prodSubcategory}
                    onChange={(e) => setProdSubcategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">Origin</label>
                  <input
                    type="text"
                    value={prodOrigin}
                    onChange={(e) => setProdOrigin(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Short Summary
                  </label>
                  <input
                    type="text"
                    value={prodShortDesc}
                    onChange={(e) => setProdShortDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Product Photo (Supabase Storage)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#C6A15B] bg-white cursor-pointer text-xs text-[#5E5751]">
                    <ImagePlus className="w-4 h-4 text-[#762D45]" />
                    <span className="truncate">{prodImageFile ? prodImageFile.name : 'Choose image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setProdImageFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292929] mb-1">
                  Detailed Description
                </label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-white text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-4 text-xs text-[#292929]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodBestSeller}
                      onChange={(e) => setProdBestSeller(e.target.checked)}
                      className="accent-[#762D45]"
                    />
                    <span>Best Seller</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodNewArrival}
                      onChange={(e) => setProdNewArrival(e.target.checked)}
                      className="accent-[#762D45]"
                    />
                    <span>New Arrival</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodCommunity}
                      onChange={(e) => setProdCommunity(e.target.checked)}
                      className="accent-[#315B45]"
                    />
                    <span>Community / SHG</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2 rounded-lg bg-[#762D45] text-white text-xs font-semibold hover:bg-[#5C2134] disabled:opacity-60"
                >
                  {savingProduct ? 'Publishing...' : 'Save & Publish Product'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#6B5E57] border-b border-[#EFE7DD]">
                <tr>
                  <th className="py-2 pr-3">ID / Product</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Seller</th>
                  <th className="py-2 px-3">Price / MRP (INR)</th>
                  <th className="py-2 px-3">Highlights</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EAE0]">
                {filteredProducts.map((p) => {
                  const pd = priceDrafts[p.id] || { price: String(p.price_inr), orig: '' };
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-[#292929]">
                          #{p.id} · {p.name}
                        </p>
                        <p className="text-xs text-[#6B5E57]">{p.subcategory || p.origin}</p>
                      </td>
                      <td className="py-3 px-3 text-xs">{p.categories?.name || '—'}</td>
                      <td className="py-3 px-3 text-xs text-[#5E5751]">
                        {p.seller_profiles?.business_name || '—'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            value={pd.price}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...pd, price: e.target.value },
                              }))
                            }
                            aria-label={`Selling price for ${p.name}`}
                            className="w-20 px-2 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs tabular-nums"
                          />
                          <input
                            type="number"
                            min="1"
                            placeholder="MRP"
                            value={pd.orig}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...pd, orig: e.target.value },
                              }))
                            }
                            aria-label={`Original MRP for ${p.name}`}
                            className="w-20 px-2 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void updateProductPatch(p.id, {
                                priceInr: Number(pd.price),
                                originalPriceInr: pd.orig ? Number(pd.orig) : null,
                              })
                            }
                            className="px-2 py-1 rounded bg-[#315B45] text-white text-xs font-medium"
                          >
                            Save
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              void updateProductPatch(p.id, { isBestSeller: !p.is_best_seller })
                            }
                            className={`px-2 py-0.5 rounded border ${
                              p.is_best_seller
                                ? 'bg-[#762D45] border-[#762D45] text-white'
                                : 'bg-white border-[#D9CEC2] text-[#5E5751]'
                            }`}
                          >
                            Best Seller
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateProductPatch(p.id, { isNewArrival: !p.is_new_arrival })
                            }
                            className={`px-2 py-0.5 rounded border ${
                              p.is_new_arrival
                                ? 'bg-[#315B45] border-[#315B45] text-white'
                                : 'bg-white border-[#D9CEC2] text-[#5E5751]'
                            }`}
                          >
                            New Arrival
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => void updateProductPatch(p.id, { isActive: !p.is_active })}
                          className={`px-2.5 py-1 rounded text-xs font-semibold ${
                            p.is_active
                              ? 'bg-[#315B45]/10 text-[#315B45]'
                              : 'bg-[#762D45]/10 text-[#762D45]'
                          }`}
                        >
                          {p.is_active ? 'Active' : 'Hidden'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-[#292929]">Add Department</h2>
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">Name *</label>
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Festive Gifting"
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">Description</label>
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#292929] mb-1">
                Subcategories (comma-separated)
              </label>
              <input
                type="text"
                value={catSubs}
                onChange={(e) => setCatSubs(e.target.value)}
                placeholder="Gift Hampers, Brass Diyas, Silk Pouches"
                className="w-full px-3 py-2 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={catFeatured}
                onChange={(e) => setCatFeatured(e.target.checked)}
                className="accent-[#762D45]"
              />
              <span>Feature on Homepage Category Grid</span>
            </label>
            <button
              type="submit"
              disabled={savingCategory}
              className="w-full py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60"
            >
              {savingCategory ? 'Creating...' : 'Create Category'}
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Storefront Departments ({categories.length})
            </h2>
            <div className="space-y-2.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-4 rounded-xl bg-[#FFF9F2] border border-[#E8DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-[#292929]">
                      {cat.name}{' '}
                      <span className="text-xs font-normal text-[#6B5E57]">/{cat.slug}</span>
                    </p>
                    <p className="text-xs text-[#5E5751] mt-0.5">{cat.description}</p>
                    {Array.isArray(cat.subcategories) && cat.subcategories.length > 0 && (
                      <p className="text-[11px] text-[#6B5E57] mt-1">
                        Subcategories: {cat.subcategories.join(' · ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleCategoryFeatured(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                      cat.is_featured
                        ? 'bg-[#315B45] text-white'
                        : 'border border-[#D9CEC2] bg-white text-[#5E5751]'
                    }`}
                  >
                    {cat.is_featured ? 'Featured' : 'Hidden from Home'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Marketplace Orders ({filteredOrders.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-[#FFF9F2] border border-[#D9CEC2] rounded-lg px-3">
                <Search className="w-3.5 h-3.5 text-[#8C7F77] mr-2" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Order # or email..."
                  className="py-1.5 text-xs bg-transparent focus:outline-none"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-xs"
              >
                <option value="all">All Order Statuses</option>
                <option value="recorded">Recorded</option>
                <option value="confirmed">Confirmed</option>
                <option value="packed">Packed</option>
                <option value="dispatched">Dispatched</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <p className="text-sm text-[#5E5751]">No matching orders found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-[#6B5E57] border-b border-[#EFE7DD]">
                  <tr>
                    <th className="py-2 pr-3">Order #</th>
                    <th className="py-2 px-3">Customer</th>
                    <th className="py-2 px-3">Total</th>
                    <th className="py-2 px-3">Payment</th>
                    <th className="py-2 px-3">Order Status</th>
                    <th className="py-2 pl-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {filteredOrders.map((ord) => {
                    const expanded = expandedOrderId === ord.id;
                    return (
                      <React.Fragment key={ord.id}>
                        <tr>
                          <td className="py-3 pr-3 font-semibold tabular-nums">
                            #{ord.order_number}
                            <p className="text-[11px] font-normal text-[#6B5E57]">
                              {new Date(ord.created_at).toLocaleDateString('en-IN')}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-xs text-[#5E5751]">{ord.customer_email}</td>
                          <td className="py-3 px-3 font-medium tabular-nums">
                            {formatINR(Number(ord.total_inr))}
                            <p className="text-[11px] text-[#6B5E57] uppercase">
                              {ord.payment_method}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={ord.payment_status}
                              onChange={(e) =>
                                void updateOrderStatus(ord.id, { paymentStatus: e.target.value })
                              }
                              className="px-2.5 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs"
                            >
                              <option value="pending">Pending</option>
                              <option value="cod_pending">COD Pending</option>
                              <option value="paid">Paid</option>
                              <option value="refunded">Refunded</option>
                            </select>
                          </td>
                          <td className="py-3 px-3">
                            <select
                              value={ord.order_status}
                              onChange={(e) =>
                                void updateOrderStatus(ord.id, { orderStatus: e.target.value })
                              }
                              className="px-2.5 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs"
                            >
                              <option value="recorded">Recorded</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="packed">Packed</option>
                              <option value="dispatched">Dispatched</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => setExpandedOrderId(expanded ? null : ord.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#762D45]"
                            >
                              <span>{expanded ? 'Hide' : 'View'}</span>
                              {expanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="bg-[#FFF9F2]">
                            <td colSpan={6} className="p-4 text-xs text-[#4A433E] space-y-2">
                              <p>
                                <span className="font-semibold text-[#292929]">Ship To:</span>{' '}
                                {ord.shipping_address?.fullName} ({ord.shipping_address?.phone}) —{' '}
                                {ord.shipping_address?.houseNo}, {ord.shipping_address?.street},{' '}
                                {ord.shipping_address?.city}, {ord.shipping_address?.state} -{' '}
                                {ord.shipping_address?.pincode} ({ord.delivery_method})
                              </p>
                              <div className="space-y-1">
                                <span className="font-semibold text-[#292929]">Line Items:</span>
                                {(ord.order_items || []).map((oi) => (
                                  <div key={oi.id} className="flex justify-between pl-2">
                                    <span>
                                      {oi.product_name_snapshot} × {oi.quantity} ({oi.fulfillment_status})
                                    </span>
                                    <span className="tabular-nums">
                                      {formatINR(Number(oi.unit_price_inr) * oi.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INVENTORY TAB */}
      {activeTab === 'inventory' && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Cross-Vendor Inventory Control
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="accent-[#762D45]"
              />
              <span>Show Low-Stock SKUs Only</span>
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#6B5E57] border-b border-[#EFE7DD]">
                <tr>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 px-3">Seller</th>
                  <th className="py-2 px-3">Available</th>
                  <th className="py-2 px-3">Reserved</th>
                  <th className="py-2 px-3">Stock Qty</th>
                  <th className="py-2 px-3">Alert At</th>
                  <th className="py-2 pl-3 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EAE0]">
                {filteredInventory.map((inv) => {
                  const available = Math.max(0, inv.stock_qty - inv.reserved_qty);
                  const isLow = available <= inv.low_stock_threshold;
                  const draft = invDrafts[inv.id] || {
                    stock: String(inv.stock_qty),
                    threshold: String(inv.low_stock_threshold),
                  };
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 pr-3 font-medium">
                        {inv.products?.name || `#${inv.product_id}`}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5E5751]">
                        {inv.seller_profiles?.business_name || '—'}
                      </td>
                      <td
                        className={`py-3 px-3 tabular-nums font-semibold ${
                          isLow ? 'text-[#762D45]' : 'text-[#315B45]'
                        }`}
                      >
                        {available} {isLow ? '(Low)' : ''}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#6B5E57]">{inv.reserved_qty}</td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min="0"
                          value={draft.stock}
                          onChange={(e) =>
                            setInvDrafts((prev) => ({
                              ...prev,
                              [inv.id]: { ...draft, stock: e.target.value },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min="0"
                          value={draft.threshold}
                          onChange={(e) =>
                            setInvDrafts((prev) => ({
                              ...prev,
                              [inv.id]: { ...draft, threshold: e.target.value },
                            }))
                          }
                          className="w-16 px-2 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => void updateInventoryItem(inv.id)}
                          className="px-3 py-1 rounded bg-[#315B45] text-white text-xs font-medium"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold text-[#292929]">
              Registered Accounts & Roles ({filteredUsers.length})
            </h2>
            <div className="flex items-center bg-[#FFF9F2] border border-[#D9CEC2] rounded-lg px-3">
              <Search className="w-3.5 h-3.5 text-[#8C7F77] mr-2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, phone..."
                className="py-1.5 text-xs bg-transparent focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-[#6B5E57] border-b border-[#EFE7DD]">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 px-3">Email</th>
                  <th className="py-2 px-3">Phone</th>
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 pl-3 text-right">Account Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EAE0]">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3 font-medium">{u.full_name || '—'}</td>
                    <td className="py-3 px-3 text-xs text-[#5E5751]">{u.email}</td>
                    <td className="py-3 px-3 text-xs tabular-nums">{u.phone || '—'}</td>
                    <td className="py-3 px-3">
                      <select
                        value={u.role}
                        disabled={
                          u.id === user?.id ||
                          (Boolean(adminEmail) && u.email.toLowerCase() === adminEmail?.toLowerCase())
                        }
                        onChange={(e) => void updateUserRole(u.id, e.target.value as AppRole)}
                        className="px-2.5 py-1 rounded border border-[#D9CEC2] bg-[#FFF9F2] text-xs disabled:opacity-60"
                      >
                        <option value="customer">customer</option>
                        <option value="seller">seller</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        disabled={
                          u.id === user?.id ||
                          (Boolean(adminEmail) && u.email.toLowerCase() === adminEmail?.toLowerCase())
                        }
                        onClick={() => void toggleUserActive(u)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold disabled:opacity-50 ${
                          u.is_active
                            ? 'bg-[#315B45]/10 text-[#315B45]'
                            : 'bg-[#762D45]/10 text-[#762D45]'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
