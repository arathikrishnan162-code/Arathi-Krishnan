import React from 'react';
import { Grid, Heart, Home, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function MobileBottomNav() {
  const { currentPath, navigate, cartCount, wishlist, setCartDrawerOpen } = useStore();

  const items = [
    { label: 'Home', icon: Home, path: '/', active: currentPath === '/' },
    { label: 'Shop', icon: Grid, path: '/shop', active: currentPath.startsWith('/shop') || currentPath.startsWith('/category') },
    { label: 'Wishlist', icon: Heart, path: '/wishlist', badge: wishlist.length, active: currentPath === '/wishlist' },
    { label: 'Account', icon: User, path: '/account', active: currentPath === '/account' || currentPath === '/login' },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white/95 backdrop-blur border-t border-[#E8DFD5] flex items-center justify-around px-2"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.path)}
            className={`relative flex flex-col items-center justify-center min-w-[52px] h-11 text-[11px] font-medium transition-colors ${
              item.active ? 'text-[#762D45]' : 'text-[#5E5751]'
            }`}
          >
            <Icon className="w-4 h-4 mb-0.5" />
            <span>{item.label}</span>
            {item.badge ? (
              <span className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#762D45] text-white text-[10px] flex items-center justify-center tabular-nums">
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setCartDrawerOpen(true)}
        className="relative flex flex-col items-center justify-center min-w-[52px] h-11 text-[11px] font-medium text-[#5E5751]"
      >
        <ShoppingBag className="w-4 h-4 mb-0.5" />
        <span>Bag</span>
        {cartCount > 0 && (
          <span className="absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#762D45] text-white text-[10px] flex items-center justify-center tabular-nums">
            {cartCount}
          </span>
        )}
      </button>
    </nav>
  );
}
