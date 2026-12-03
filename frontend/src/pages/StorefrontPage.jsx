import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Minus, Plus, RefreshCw, Search, UtensilsCrossed, X } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import { DishCard } from '../components/DishCard.jsx';
import { DietaryBadge } from '../components/DietaryBadge.jsx';

const CATEGORY_OPTIONS = [
  'Tiffin & Starters',
  'Coastal Mains',
  'Breads & Rice',
  'Drinks & Sweets',
];

const FALLBACK_IMAGE = '/images/dishes/appam-stew.jpg';

export function StorefrontPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem, updateQuantity, getQuantity, setDrawerOpen } = useCart();

  const [allDishes, setAllDishes] = useState([]);
  const [counts, setCounts] = useState({ total: 0, byCategory: {} });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dietaryFilter, setDietaryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroExpanded, setHeroExpanded] = useState(false);
  const [heroClamped, setHeroClamped] = useState(false);

  const heroDescRef = useRef(null);
  const heroAddBtnRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (searchParams.get('openTicket') === '1') {
      setDrawerOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('openTicket');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, setDrawerOpen]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      searchInputRef.current?.focus();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const fetchMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/menu');
      setAllDishes(data.items || []);
      setCounts(data.counts || { total: (data.items || []).length, byCategory: {} });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  const featuredDish = useMemo(() => {
    if (allDishes.length === 0) return null;
    return allDishes.find((d) => d.featured) || allDishes[0];
  }, [allDishes]);

  useEffect(() => {
    const el = heroDescRef.current;
    if (!el || heroExpanded) return undefined;
    const measure = () => {
      setHeroClamped(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [featuredDish?.description, heroExpanded]);

  const filteredDishes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allDishes.filter((dish) => {
      if (selectedCategory !== 'All' && dish.category !== selectedCategory) return false;
      if (dietaryFilter !== 'all' && dish.dietary !== dietaryFilter) return false;
      if (
        query &&
        !dish.name.toLowerCase().includes(query) &&
        !dish.description.toLowerCase().includes(query) &&
        !dish.category.toLowerCase().includes(query) &&
        !dish.dietary.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [allDishes, selectedCategory, dietaryFilter, searchQuery]);

  const hasActiveFilter =
    selectedCategory !== 'All' || dietaryFilter !== 'all' || Boolean(searchQuery.trim());

  const displayGridDishes = useMemo(() => {
    if (featuredDish && !hasActiveFilter) {
      return filteredDishes.filter((d) => d._id !== featuredDish._id);
    }
    return filteredDishes;
  }, [filteredDishes, featuredDish, hasActiveFilter]);

  const featuredQty = featuredDish ? getQuantity(featuredDish._id) : 0;
  const prevFeaturedQtyRef = useRef(featuredQty);

  useEffect(() => {
    if (prevFeaturedQtyRef.current > 0 && featuredQty === 0) {
      heroAddBtnRef.current?.focus();
    }
    prevFeaturedQtyRef.current = featuredQty;
  }, [featuredQty]);

  function resetFilters() {
    setSelectedCategory('All');
    setDietaryFilter('all');
    setSearchQuery('');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
      {/* First Viewport: Gothic Noir Textured Pass Split */}
      <section
        aria-label="Kitchen Board Overview"
        className="grid grid-cols-1 gap-6 lg:grid-cols-[1.42fr_1fr]"
      >
        {/* Left: Textured #5C4E4E architectural block */}
        <div className="noir-texture flex flex-col justify-center gap-6 rounded-[4px] border border-[#000000] p-7 text-[#D1D0D0] sm:p-10">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-[#D1D0D0] uppercase sm:text-5xl lg:text-[3.35rem]">
              COASTAL TIFFIN, LIVE FROM THE PASS.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D1D0D0] sm:text-base">
              <span className="font-mono-tabular font-bold text-[#D1D0D0]">
                {loading ? '—' : counts.total}
              </span>{' '}
              coastal dishes prepared fresh to order today — crispy tiffin staples, slow-simmered
              curries, and brass-frothed filter kaapi. Order online and pay at the counter on
              pickup.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#menu-board"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-[#000000] px-6 py-2.5 text-sm font-bold text-[#D1D0D0] transition-colors hover:bg-[#988686] hover:text-[#000000]"
            >
              Jump to Full Menu
            </a>
            <span className="hidden items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#D1D0D0] lg:inline-flex">
              <span>Press</span>
              <kbd className="rounded-[3px] border border-[#D1D0D0]/60 px-1.5 py-0.5 text-[11px]">
                /
              </kbd>
              <span>to search dishes</span>
            </span>
          </div>
        </div>

        {/* Right: Pinned Featured Pass card */}
        <div className="flex flex-col overflow-hidden rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0]">
          {loading ? (
            <div className="flex h-full min-h-[320px] animate-pulse flex-col">
              <div className="aspect-video w-full bg-[#988686]" />
              <div className="flex-1 space-y-3 p-5">
                <div className="h-4 w-20 rounded bg-[#988686]" />
                <div className="h-6 w-2/3 rounded bg-[#988686]" />
                <div className="h-10 w-full rounded bg-[#988686]" />
              </div>
            </div>
          ) : featuredDish ? (
            <>
              <div className="aspect-video w-full overflow-hidden border-b border-[#5C4E4E] bg-[#5C4E4E]">
                <img
                  src={featuredDish.imageUrl}
                  alt={featuredDish.name}
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallbackApplied) {
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }
                  }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-[4px] bg-[#988686] px-2 py-0.5 font-mono-tabular text-[11px] font-bold uppercase tracking-wide text-[#000000]">
                        FEATURED PASS
                      </span>
                      <DietaryBadge dietary={featuredDish.dietary} />
                    </div>
                    <span className="font-mono-tabular text-xl font-bold text-[#000000]">
                      ₹{featuredDish.price}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-[#000000]">
                    {featuredDish.name}
                  </h2>
                  <p
                    ref={heroDescRef}
                    className={`mt-1.5 text-sm text-[#5C4E4E] ${
                      heroExpanded ? '' : 'line-clamp-2'
                    }`}
                  >
                    {featuredDish.description}
                  </p>
                  {(heroClamped || heroExpanded) && (
                    <button
                      type="button"
                      onClick={() => setHeroExpanded((v) => !v)}
                      aria-expanded={heroExpanded}
                      className="mt-1 inline-flex min-h-[44px] items-center py-1 text-xs font-bold text-[#000000] underline decoration-[#5C4E4E] hover:decoration-[#000000]"
                    >
                      {heroExpanded ? 'Show less' : 'Read full details'}
                    </button>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#988686] pt-3">
                  <span className="font-mono-tabular text-xs font-medium text-[#5C4E4E]">
                    {featuredDish.category} · {featuredDish.prepTimeMinutes || 15} min
                  </span>

                  {featuredQty > 0 ? (
                    <div className="flex flex-col items-end gap-0.5">
                      <div className="inline-flex items-center rounded-[4px] border border-[#000000] bg-[#988686]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(featuredDish._id, -1)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0]"
                          aria-label={`Remove one ${featuredDish.name}`}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-mono-tabular min-w-[30px] text-center text-sm font-bold text-[#000000]">
                          {featuredQty}
                        </span>
                        <button
                          type="button"
                          disabled={featuredQty >= 50}
                          title={featuredQty >= 50 ? 'Maximum 50 per dish' : undefined}
                          onClick={() => updateQuantity(featuredDish._id, 1)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0] disabled:opacity-40"
                          aria-label={`Add one more ${featuredDish.name}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {featuredQty >= 50 && (
                        <span className="font-mono-tabular text-[11px] font-bold text-[#5C4E4E]">
                          Max 50
                        </span>
                      )}
                    </div>
                  ) : (
                    <button
                      ref={heroAddBtnRef}
                      type="button"
                      onClick={() => addItem(featuredDish)}
                      className="min-h-[44px] rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0] transition-colors hover:bg-[#5C4E4E]"
                    >
                      Add to Order
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-6 text-center">
              <UtensilsCrossed className="h-8 w-8 text-[#000000]" />
              <h2 className="mt-3 font-display text-xl font-bold text-[#000000]">
                Kitchen board is currently empty
              </h2>
              <p className="mt-1 text-sm text-[#5C4E4E]">
                Check back shortly as the kitchen updates today&apos;s menu.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-4 py-3 text-sm font-semibold text-[#D1D0D0]"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchMenu}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] bg-[#000000] px-3.5 py-1.5 text-xs font-bold text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Menu Board Grid with Unified Filter Toolbar */}
      <section id="menu-board" className="mt-10 scroll-mt-20">
        <div className="flex flex-col gap-4 rounded-[4px] border border-[#5C4E4E] bg-[#988686] p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#000000] uppercase sm:text-3xl">
                Today&apos;s Menu Board
              </h2>
              <p
                aria-live="polite"
                aria-atomic="true"
                className="mt-1 text-sm font-medium text-[#000000]"
              >
                {loading ? (
                  'Loading today’s menu board...'
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-mono-tabular font-bold">
                      {displayGridDishes.length}
                    </span>{' '}
                    {selectedCategory === 'All'
                      ? hasActiveFilter
                        ? 'matching dishes'
                        : `dishes below Featured Pass (${counts.total} total)`
                      : `dishes in ${selectedCategory}`}
                    {hasActiveFilter && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="inline-flex min-h-[44px] items-center px-1 font-bold text-[#000000] underline"
                        >
                          Show all ({counts.total})
                        </button>
                      </>
                    )}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5C4E4E]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      if (searchQuery) {
                        e.preventDefault();
                        setSearchQuery('');
                      } else {
                        e.currentTarget.blur();
                      }
                    }
                  }}
                  placeholder="Search dishes or spices..."
                  aria-label="Search menu dishes"
                  className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] py-2 pr-12 pl-9 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#5C4E4E] hover:text-[#000000]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div
                className="inline-flex w-fit rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-0.5"
                role="group"
                aria-label="Filter by dietary preference"
              >
                {[
                  { value: 'all', label: 'All' },
                  { value: 'veg', label: 'Veg' },
                  { value: 'non-veg', label: 'Non-Veg' },
                ].map((opt) => {
                  const pressed = dietaryFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => setDietaryFilter(opt.value)}
                      className={`min-h-[44px] rounded-[3px] px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        pressed
                          ? 'bg-[#000000] text-[#D1D0D0]'
                          : 'text-[#5C4E4E] hover:text-[#000000]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Single Unified Category Filter Row with explicit All chip */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter menu by category"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === 'All'}
              onClick={() => setSelectedCategory('All')}
              className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                selectedCategory === 'All'
                  ? 'border-[#000000] bg-[#000000] text-[#D1D0D0]'
                  : 'border-[#5C4E4E] bg-[#D1D0D0] text-[#000000] hover:border-[#000000]'
              }`}
            >
              <span>All</span>{' '}
              <span className="font-mono-tabular ml-1.5">
                ({loading ? '—' : counts.total})
              </span>
            </button>
            {CATEGORY_OPTIONS.map((cat) => {
              const isActive = selectedCategory === cat;
              const count = counts.byCategory?.[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(isActive ? 'All' : cat)}
                  className={`inline-flex min-h-[44px] items-center rounded-full border px-4 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    isActive
                      ? 'border-[#000000] bg-[#000000] text-[#D1D0D0]'
                      : 'border-[#5C4E4E] bg-[#D1D0D0] text-[#000000] hover:border-[#000000]'
                  }`}
                >
                  <span>{cat}</span>{' '}
                  <span className="font-mono-tabular ml-1.5">
                    ({loading ? '—' : count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0]"
              >
                <div className="aspect-video w-full bg-[#988686]" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-16 rounded bg-[#988686]" />
                  <div className="h-5 w-3/4 rounded bg-[#988686]" />
                  <div className="h-8 w-full rounded bg-[#988686]" />
                </div>
              </div>
            ))}
          </div>
        ) : displayGridDishes.length === 0 ? (
          <div className="mt-6 rounded-[4px] border border-dashed border-[#5C4E4E] bg-[#D1D0D0] p-10 text-center">
            <p className="font-display text-lg font-bold text-[#000000]">
              No matching dishes found
            </p>
            <p className="mt-1 text-sm text-[#5C4E4E]">
              Try clearing your search or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 min-h-[44px] rounded-[4px] bg-[#000000] px-5 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayGridDishes.map((dish) => (
              <DishCard key={dish._id} dish={dish} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
