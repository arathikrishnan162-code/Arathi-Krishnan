import React, { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatINR } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

interface ShopPageProps {
  categorySlug?: string;
}

export function ShopPage({ categorySlug }: ShopPageProps) {
  const { searchQuery, setSearchQuery, navigate, products, categories } = useStore();

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === categorySlug),
    [categories, categorySlug]
  );

  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    activeCategoryObj ? [activeCategoryObj.name] : []
  );
  const [selectedMakers, setSelectedMakers] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [communityOnly, setCommunityOnly] = useState<boolean>(
    categorySlug === 'community-products' || categorySlug === 'self-help-groups'
  );
  const [sortBy, setSortBy] = useState<'popular' | 'latest' | 'price-asc' | 'price-desc'>('popular');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (activeCategoryObj) {
      if (categorySlug === 'community-products' || categorySlug === 'self-help-groups') {
        setSelectedCategories([]);
        setCommunityOnly(true);
      } else if (categorySlug === 'traditional') {
        setSelectedCategories([]);
        setCommunityOnly(false);
      } else {
        setSelectedCategories([activeCategoryObj.name]);
        setCommunityOnly(false);
      }
    } else {
      setSelectedCategories([]);
      setCommunityOnly(false);
    }
    setVisibleCount(12);
  }, [activeCategoryObj, categorySlug]);

  const allMakers = useMemo(() => Array.from(new Set(products.map((p) => p.maker))), [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categorySlug === 'traditional') {
        const isTrad =
          p.category === 'Traditional Collection' ||
          p.collectionTags.includes('Traditional Collections');
        if (!isTrad) return false;
      } else if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) {
        return false;
      }
      if (selectedMakers.length > 0 && !selectedMakers.includes(p.maker)) return false;
      if (p.price > maxPrice) return false;
      if (inStockOnly && !p.inStock) return false;
      if (communityOnly && !p.isCommunityProduct) return false;
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.maker.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'latest') sorted.sort((a, b) => b.id - a.id);
    else sorted.sort((a, b) => Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)));

    return sorted;
  }, [
    products,
    categorySlug,
    selectedCategories,
    selectedMakers,
    maxPrice,
    inStockOnly,
    communityOnly,
    searchQuery,
    sortBy,
  ]);

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  const toggleMaker = (maker: string) => {
    setSelectedMakers((prev) =>
      prev.includes(maker) ? prev.filter((m) => m !== maker) : [...prev, maker]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedMakers([]);
    setMaxPrice(5000);
    setInStockOnly(false);
    setCommunityOnly(false);
    setSearchQuery('');
    if (categorySlug) navigate('/shop');
  };

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#E8DFD5]">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#762D45]" />
          <h2 className="font-sans text-sm font-semibold text-[#292929]">Filters</h2>
        </div>
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#762D45] hover:underline"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Categories */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57] mb-3">
          Categories
        </h3>
        <div className="space-y-2">
          {categories.slice(0, 7).map((cat) => (
            <label key={cat.id} className="flex items-center gap-2.5 text-sm text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.name)}
                onChange={() => toggleCategory(cat.name)}
                className="w-4 h-4 accent-[#762D45] rounded"
              />
              <span>{cat.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-4 border-t border-[#EFE7DD]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57]">
            Max Price
          </h3>
          <span className="text-sm font-semibold text-[#762D45] tabular-nums">
            {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={150}
          max={5000}
          step={50}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#762D45] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#6B5E57] mt-1 tabular-nums">
          <span>₹150</span>
          <span>₹2,500</span>
          <span>₹5,000</span>
        </div>
      </div>

      {/* Makers / Brands */}
      <div className="pt-4 border-t border-[#EFE7DD]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57] mb-3">
          Artisan Units & Makers
        </h3>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {allMakers.map((maker) => (
            <label key={maker} className="flex items-center gap-2.5 text-xs text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMakers.includes(maker)}
                onChange={() => toggleMaker(maker)}
                className="w-4 h-4 accent-[#762D45] rounded shrink-0"
              />
              <span className="line-clamp-1">{maker}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability & SHG Filter */}
      <div className="pt-4 border-t border-[#EFE7DD] space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B5E57] mb-2">
          Availability & Origin
        </h3>
        <label className="flex items-center gap-2.5 text-sm text-[#292929] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[#762D45] rounded"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#292929] cursor-pointer">
          <input
            type="checkbox"
            checked={communityOnly}
            onChange={(e) => setCommunityOnly(e.target.checked)}
            className="w-4 h-4 accent-[#315B45] rounded"
          />
          <span>SHG & Community Crafted</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8">
      {/* Breadcrumb & Header */}
      <div className="mb-8 pb-6 border-b border-[#E8DFD5]">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6B5E57] flex items-center gap-2 mb-2">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#762D45]">
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#292929] font-medium">
            {activeCategoryObj ? activeCategoryObj.name : 'Shop All Products'}
          </span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292929]">
              {activeCategoryObj ? activeCategoryObj.name : 'Shop All Products'}
            </h1>
            <p className="text-sm text-[#5E5751] mt-1.5 max-w-2xl">
              {activeCategoryObj
                ? activeCategoryObj.description
                : 'Explore authentic Indian handlooms, coconut shellware, bamboo essentials, and community crafts.'}
            </p>
          </div>
          <p className="text-xs font-medium text-[#6B5E57] tabular-nums shrink-0">
            Showing {displayedProducts.length} of {filteredProducts.length} products
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white border border-[#E8DFD5] rounded-2xl p-5 sticky top-36">
            {FilterPanel}
          </div>
        </aside>

        {/* Product Area */}
        <div className="lg:col-span-9 space-y-6">
          {/* Toolbar */}
          <div className="bg-white border border-[#E8DFD5] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[210px]">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D9CEC2] text-xs font-semibold text-[#292929]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              <div className="flex-1 flex items-center bg-[#FFF9F2] border border-[#E8DFD5] rounded-lg px-3">
                <Search className="w-4 h-4 text-[#8C7F77] mr-2 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter results by name or craft..."
                  className="w-full py-1.5 text-sm bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="sort-select" className="text-xs text-[#6B5E57]">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="py-1.5 px-3 rounded-lg border border-[#D9CEC2] bg-[#FFF9F2] text-xs font-medium text-[#292929] focus:outline-none focus:border-[#762D45]"
              >
                <option value="popular">Popularity</option>
                <option value="latest">Latest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {displayedProducts.length === 0 ? (
            <div className="bg-white border border-[#E8DFD5] rounded-2xl p-12 text-center">
              <h2 className="font-serif text-2xl font-semibold text-[#292929]">
                No matching products found
              </h2>
              <p className="text-sm text-[#5E5751] mt-2 max-w-md mx-auto">
                {activeCategoryObj &&
                ['beauty-care', 'native-special'].includes(activeCategoryObj.slug)
                  ? `We are currently expanding our ${activeCategoryObj.name} catalog with women-led artisan units. Explore our available handcrafted and handloom collections below or reset filters.`
                  : 'Try adjusting your price range, clearing search keywords, or browsing all categories.'}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#762D45] text-white text-sm font-medium hover:bg-[#5C2134]"
              >
                View All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Load More */}
          {visibleCount < filteredProducts.length && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 9)}
                className="px-6 py-2.5 rounded-lg border border-[#762D45] text-[#762D45] text-sm font-semibold hover:bg-[#762D45] hover:text-white transition-colors"
              >
                Load More Products ({filteredProducts.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 lg:hidden flex"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="font-serif text-lg font-semibold">Refine Catalog</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F5ECE1] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
