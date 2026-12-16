import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  LogOut,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Store,
  Truck,
  User,
} from 'lucide-react';
import { BUSINESS_INFO, formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function LoginPage() {
  const { signInWithPassword, supabaseConfigured, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 6) {
      setError('Please enter a valid email address and password (minimum 6 characters).');
      return;
    }
    setError('');
    setSubmitting(true);
    const result = await signInWithPassword(email.trim(), password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in.');
      return;
    }
    navigate('/account');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Customer, Seller & Admin Sign In
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
            Welcome Back
          </h1>
          <p className="text-sm text-[#5E5751] mt-1">
            Sign in with your email and password to access your account, seller portal, or admin console.
          </p>
        </div>

        {!supabaseConfigured && (
          <div className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#C6A15B]/50 text-xs text-[#4A433E] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#762D45] shrink-0 mt-0.5" />
            <span>
              Supabase keys are not configured yet. Add{' '}
              <code className="font-mono text-[11px]">VITE_SUPABASE_URL</code>,{' '}
              <code className="font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code>,{' '}
              <code className="font-mono text-[11px]">SUPABASE_URL</code>, and{' '}
              <code className="font-mono text-[11px]">SUPABASE_SERVICE_ROLE_KEY</code> in Secrets to enable authentication.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>

          {error && <p className="text-xs text-[#762D45]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#EFE7DD] space-y-1.5 text-xs text-center text-[#5E5751]">
          <p>
            New to MagalirMart?{' '}
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="text-[#762D45] font-semibold hover:underline"
            >
              Create an Account
            </button>
          </p>
          <p>
            Marketplace Administrator?{' '}
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="text-[#315B45] font-semibold hover:underline"
            >
              Admin Panel Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { signUpWithPassword, supabaseConfigured, navigate } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please provide your full name and a valid email address.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ''))) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    const result = await signUpWithPassword({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Unable to create account.');
      return;
    }

    if (result.needsConfirmation) {
      setPendingConfirmationEmail(email.trim());
      return;
    }

    navigate('/account');
  };

  if (pendingConfirmationEmail) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-8 space-y-4 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#315B45] mx-auto" />
          <h1 className="font-serif text-2xl font-semibold text-[#292929]">
            Verify Your Email
          </h1>
          <p className="text-sm text-[#5E5751]">
            We sent a confirmation link to <span className="font-semibold text-[#292929]">{pendingConfirmationEmail}</span>. Confirm your email address, then sign in to continue.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134]"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-7 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
            Join MagalirMart
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">
            Create Account
          </h1>
          <p className="text-sm text-[#5E5751] mt-1">
            Save your delivery preferences, wishlist, and track handmade orders.
          </p>
        </div>

        {!supabaseConfigured && (
          <div className="p-3.5 rounded-xl bg-[#FFF9F2] border border-[#C6A15B]/50 text-xs text-[#4A433E] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#762D45] shrink-0 mt-0.5" />
            <span>
              Supabase authentication keys are not configured yet. Add{' '}
              <code className="font-mono text-[11px]">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code> in Secrets to activate account registration.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">
              Mobile Number (10 digits)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              autoComplete="tel"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#292929] mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-sm focus:outline-none focus:border-[#762D45]"
            />
          </div>
          {error && <p className="text-xs text-[#762D45]">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134] disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-[#5E5751] pt-2 border-t border-[#EFE7DD]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-[#762D45] font-semibold hover:underline"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}

export function AccountPage() {
  const {
    user,
    userRole,
    permissions,
    sellerProfile,
    authLoading,
    logoutUser,
    orders,
    wishlist,
    navigate,
  } = useStore();

  if (authLoading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-sm text-[#5E5751]">
        Loading your account session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <User className="w-12 h-12 text-[#762D45]/45 mx-auto" strokeWidth={1.5} />
        <h1 className="font-serif text-3xl font-semibold text-[#292929]">My Account</h1>
        <p className="text-sm text-[#5E5751]">
          Sign in or create a customer profile to view your saved address, order history, or seller portal.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="px-6 py-2.5 rounded-lg border border-[#762D45] text-[#762D45] text-sm font-semibold"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  const roleLabel =
    userRole === 'admin'
      ? 'Marketplace Admin'
      : userRole === 'seller'
        ? 'Verified Seller'
        : 'Customer Account';

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10 space-y-8">
      <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
              {roleLabel}
            </p>
            {sellerProfile && (
              <span className="text-xs font-medium text-[#315B45] border border-[#315B45]/30 bg-[#315B45]/5 px-2.5 py-0.5 rounded">
                Store: {sellerProfile.business_name} ({sellerProfile.verification_status})
              </span>
            )}
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#292929] mt-1">{user.name}</h1>
          <p className="text-sm text-[#5E5751] mt-0.5">
            {user.email} {user.phone ? `· ${user.phone}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logoutUser()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D9CEC2] text-sm font-medium text-[#292929] hover:border-[#762D45] hover:text-[#762D45] self-start"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#762D45] transition-colors"
        >
          <Package className="w-6 h-6 text-[#762D45] mb-3" />
          <h2 className="font-serif text-xl font-semibold text-[#292929]">My Orders</h2>
          <p className="text-sm text-[#5E5751] mt-1 tabular-nums">
            {orders.length} order {orders.length === 1 ? 'request' : 'requests'} recorded
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/wishlist')}
          className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#762D45] transition-colors"
        >
          <Heart className="w-6 h-6 text-[#762D45] mb-3" />
          <h2 className="font-serif text-xl font-semibold text-[#292929]">Saved Wishlist</h2>
          <p className="text-sm text-[#5E5751] mt-1 tabular-nums">
            {wishlist.length} saved {wishlist.length === 1 ? 'item' : 'items'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/track-order')}
          className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#762D45] transition-colors"
        >
          <Truck className="w-6 h-6 text-[#315B45] mb-3" />
          <h2 className="font-serif text-xl font-semibold text-[#292929]">Track Order</h2>
          <p className="text-sm text-[#5E5751] mt-1">
            Look up any MagalirMart order reference ID
          </p>
        </button>
      </div>

      {/* Role Portals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {userRole === 'seller' || userRole === 'admin' || sellerProfile ? (
          <button
            type="button"
            onClick={() => navigate('/seller/dashboard')}
            className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#315B45] transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-[#315B45]/10 text-[#315B45] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#292929]">Seller Portal</h2>
              <p className="text-sm text-[#5E5751] mt-1">
                {sellerProfile
                  ? `Manage ${sellerProfile.business_name} products, inventory counts, and order fulfillments.`
                  : 'Open seller operations and catalog management.'}
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/sell')}
            className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#315B45] transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-[#315B45]/10 text-[#315B45] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#292929]">
                Sell on MagalirMart
              </h2>
              <p className="text-sm text-[#5E5751] mt-1">
                Apply as a woman entrepreneur, SHG, or artisan unit to list crafts and handlooms.
              </p>
            </div>
          </button>
        )}

        {userRole === 'admin' && (
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-left hover:border-[#762D45] transition-colors flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-[#762D45]/10 text-[#762D45] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#292929]">Admin Console</h2>
              <p className="text-sm text-[#5E5751] mt-1">
                Approve SHG/seller applications, manage customer orders, monitor low stock, and set roles.
              </p>
            </div>
          </button>
        )}
      </div>

      {permissions.length > 0 && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6">
          <h2 className="font-serif text-lg font-semibold text-[#292929] mb-2">
            Granted Role Permissions
          </h2>
          <p className="text-xs text-[#5E5751] leading-relaxed font-mono">
            {permissions.join(' · ')}
          </p>
        </div>
      )}

      {user.savedAddress && (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#292929] mb-2">
            Saved Delivery Address
          </h2>
          <p className="text-sm text-[#4A433E]">
            {user.savedAddress.fullName} · {user.savedAddress.phone}
          </p>
          <p className="text-sm text-[#5E5751] mt-1">
            {user.savedAddress.houseNo}, {user.savedAddress.street}
            {user.savedAddress.landmark ? `, ${user.savedAddress.landmark}` : ''},{' '}
            {user.savedAddress.city}, {user.savedAddress.state} - {user.savedAddress.pincode}
          </p>
        </div>
      )}
    </div>
  );
}

export function OrdersPage() {
  const { orders, navigate } = useStore();

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mb-2">
        My Orders
      </h1>
      <p className="text-sm text-[#5E5751] mb-8">
        View your submitted order requests and item summaries.
      </p>

      {orders.length === 0 ? (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-[#762D45]/45 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl font-semibold text-[#292929]">No orders yet</h2>
          <p className="text-sm text-[#5E5751] mt-1">
            Your submitted orders will appear here with reference numbers and item details.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold"
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.orderId}
              className="bg-white border border-[#E8DFD5] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EFE7DD]">
                <div>
                  <p className="text-sm font-semibold text-[#292929] tabular-nums">
                    Order #{ord.orderId}
                  </p>
                  <p className="text-xs text-[#6B5E57]">
                    Placed {new Date(ord.createdAt).toLocaleDateString('en-IN')} ·{' '}
                    {ord.paymentMethod.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-semibold text-[#315B45] capitalize">{ord.status}</span>
                  <span className="text-base font-semibold text-[#292929] tabular-nums">
                    {formatINR(ord.total)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ord.items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-3">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 rounded-lg object-cover bg-[#FBF6EE]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292929] truncate">{item.name}</p>
                      <p className="text-xs text-[#6B5E57] tabular-nums">
                        Qty: {item.quantity} · {formatINR(item.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TrackOrderPage() {
  const { orders, accessToken } = useStore();
  const [queryId, setQueryId] = useState(orders[0]?.orderId || '');
  const [searched, setSearched] = useState(false);
  const [remoteOrder, setRemoteOrder] = useState<typeof orders[number] | null>(null);

  const localMatch = orders.find(
    (o) => o.orderId.toLowerCase() === queryId.trim().toLowerCase()
  );
  const matched = localMatch || remoteOrder;

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    setRemoteOrder(null);
    if (!localMatch && accessToken && queryId.trim()) {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(queryId.trim())}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.order) {
            setRemoteOrder({
              orderId: data.order.order_number,
              createdAt: data.order.created_at,
              items: (data.order.order_items || []).map((oi: Record<string, unknown>) => ({
                productId: Number(oi.product_id),
                name: String(oi.product_name_snapshot),
                price: Number(oi.unit_price_inr),
                quantity: Number(oi.quantity),
                image: '/assets/catalog/prod-60-palm-basket-1.jpg',
              })),
              subtotal: Number(data.order.subtotal_inr),
              shippingFee: Number(data.order.shipping_fee_inr),
              total: Number(data.order.total_inr),
              paymentMethod: data.order.payment_method,
              deliveryMethod: data.order.delivery_method,
              address: data.order.shipping_address,
              status: data.order.order_status,
            });
          }
        }
      } catch {
        // Ignore lookup error cleanly
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#762D45]">
          Order Status Lookup
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mt-1">
          Track Your Order
        </h1>
        <p className="text-sm text-[#5E5751] mt-1.5">
          Enter your MagalirMart Order Reference ID (for example, MM-123456) to inspect your order
          status, or contact our Kanniyakumari help desk at {BUSINESS_INFO.phone}.
        </p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2">
        <div className="flex-1 flex items-center bg-white border border-[#D9CEC2] rounded-xl px-3.5 focus-within:border-[#762D45]">
          <Search className="w-4 h-4 text-[#8C7F77] mr-2" />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="Enter Order ID (e.g. MM-104200)"
            className="w-full py-2.5 text-sm bg-transparent focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#762D45] text-white text-sm font-semibold hover:bg-[#5C2134]"
        >
          Check Status
        </button>
      </form>

      {matched ? (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6B5E57]">Order Reference</p>
              <p className="text-lg font-semibold text-[#292929] tabular-nums">
                #{matched.orderId}
              </p>
            </div>
            <span className="text-xs font-semibold text-[#315B45] capitalize">{matched.status}</span>
          </div>
          <p className="text-sm text-[#4A433E]">
            Shipping to {matched.address.city}, {matched.address.state} ({matched.address.pincode})
          </p>
          <p className="text-sm font-semibold tabular-nums">
            Total: {formatINR(matched.total)} ({matched.items.length}{' '}
            {matched.items.length === 1 ? 'item' : 'items'})
          </p>
        </div>
      ) : searched ? (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-6 text-sm text-[#5E5751]">
          No order request found with ID “{queryId}”. If you placed your order directly on{' '}
          <a
            href="https://magalirmart.in/"
            target="_blank"
            rel="noreferrer"
            className="text-[#762D45] underline"
          >
            magalirmart.in
          </a>
          , please message WhatsApp {BUSINESS_INFO.whatsapp} with your OpenCart Order ID for live
          dispatch tracking.
        </div>
      ) : null}
    </div>
  );
}

export function WishlistPage() {
  const { wishlist, products, navigate } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929] mb-2">
        My Wishlist ({savedProducts.length})
      </h1>
      <p className="text-sm text-[#5E5751] mb-8">
        Treasures you have saved for upcoming festivals, gifting, and everyday living.
      </p>

      {savedProducts.length === 0 ? (
        <div className="bg-white border border-[#E8DFD5] rounded-2xl p-12 text-center">
          <Heart className="w-10 h-10 text-[#762D45]/40 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl font-semibold text-[#292929]">
            Your wishlist is empty
          </h2>
          <p className="text-sm text-[#5E5751] mt-1">
            Tap the heart icon on any product card to save it here.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-semibold"
          >
            Explore Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
