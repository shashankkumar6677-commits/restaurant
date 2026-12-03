import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog.js';
import { DietaryBadge } from '../components/DietaryBadge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';

const CATEGORIES = [
  'Tiffin & Starters',
  'Coastal Mains',
  'Breads & Rice',
  'Drinks & Sweets',
];

const CURATED_DISH_IMAGES = [
  { label: 'Appam & Coconut Stew', value: '/images/dishes/appam-stew.jpg' },
  { label: 'Masala Dosa', value: '/images/dishes/masala-dosa.jpg' },
  { label: 'Malabar Prawn Roast', value: '/images/dishes/prawn-roast.jpg' },
  { label: 'Chicken Ghee Roast', value: '/images/dishes/chicken-ghee-roast.jpg' },
  { label: 'Malabar Parotta', value: '/images/dishes/malabar-parotta.jpg' },
  { label: 'Idli & Sambar', value: '/images/dishes/idli-sambar.jpg' },
  { label: 'Medu Vada', value: '/images/dishes/medu-vada.jpg' },
  { label: 'Filter Kaapi', value: '/images/dishes/filter-kaapi.jpg' },
  { label: 'Kerala Fish Curry', value: '/images/dishes/kerala-fish-curry.jpg' },
  { label: 'Elaneer Payasam', value: '/images/dishes/elaneer-payasam.jpg' },
  { label: 'Avial & Matta Rice', value: '/images/dishes/avial-rice.jpg' },
  { label: 'Onion Uttapam', value: '/images/dishes/onion-uttapam.jpg' },
  { label: 'Mango Lassi', value: '/images/dishes/mango-lassi.jpg' },
  { label: 'Thalassery Biryani', value: '/images/dishes/thalassery-biryani.jpg' },
];

const FALLBACK_IMAGE = '/images/dishes/appam-stew.jpg';

const INITIAL_FORM = {
  name: '',
  description: '',
  price: '',
  category: 'Coastal Mains',
  dietary: 'veg',
  imageUrl: FALLBACK_IMAGE,
  prepTimeMinutes: '15',
  featured: false,
};

export function StaffMenuPage() {
  const { user, token, loading: authLoading } = useAuth();

  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [lastDeletedDish, setLastDeletedDish] = useState(null);
  const [restoringDelete, setRestoringDelete] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [toggleErrorById, setToggleErrorById] = useState({});

  const [formOpen, setFormOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState('');
  const [imageMode, setImageMode] = useState('preset');
  const [form, setForm] = useState(INITIAL_FORM);
  const initialFormRef = useRef(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const isFormDirty = JSON.stringify(form) !== JSON.stringify(initialFormRef.current);

  function requestCloseDrawer() {
    if (isFormDirty) {
      setConfirmDiscard(true);
    } else {
      setFormOpen(false);
    }
  }

  const dialogRef = useAccessibleDialog(
    formOpen && !confirmDiscard && !deleteTarget,
    requestCloseDrawer
  );
  const bannerRef = useRef(null);
  const nameInputRef = useRef(null);
  const descInputRef = useRef(null);
  const priceInputRef = useRef(null);
  const prepInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const fetchDishes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/menu?includeUnavailable=true');
      setDishes(data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dishes, searchQuery, categoryFilter]);

  const summary = useMemo(() => {
    return {
      total: dishes.length,
      available: dishes.filter((d) => d.isAvailable).length,
      veg: dishes.filter((d) => d.dietary === 'veg').length,
      nonVeg: dishes.filter((d) => d.dietary === 'non-veg').length,
    };
  }, [dishes]);

  function openInsertDrawer() {
    setEditingDishId('');
    setForm(INITIAL_FORM);
    initialFormRef.current = INITIAL_FORM;
    setImageMode('preset');
    setFormError('');
    setFieldErrors({});
    setConfirmDiscard(false);
    setFormOpen(true);
  }

  function openEditDrawer(dish) {
    const isPreset = CURATED_DISH_IMAGES.some((img) => img.value === dish.imageUrl);
    const nextForm = {
      name: dish.name || '',
      description: dish.description || '',
      price: String(dish.price ?? ''),
      category: dish.category || 'Coastal Mains',
      dietary: dish.dietary || 'veg',
      imageUrl: dish.imageUrl || FALLBACK_IMAGE,
      prepTimeMinutes: String(dish.prepTimeMinutes ?? 15),
      featured: Boolean(dish.featured),
    };
    setEditingDishId(dish._id);
    setForm(nextForm);
    initialFormRef.current = nextForm;
    setImageMode(isPreset ? 'preset' : 'custom');
    setFormError('');
    setFieldErrors({});
    setConfirmDiscard(false);
    setFormOpen(true);
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  function validateDishForm() {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Dish name must be at least 2 characters';
    }
    if (form.description.trim().length < 5) {
      errors.description = 'Description must be at least 5 characters';
    }
    const priceNum = Number(form.price);
    if (form.price === '' || Number.isNaN(priceNum) || priceNum < 1 || priceNum > 10000) {
      errors.price = 'Price must be between ₹1 and ₹10,000';
    }
    const prepNum = Number(form.prepTimeMinutes);
    if (
      form.prepTimeMinutes === '' ||
      Number.isNaN(prepNum) ||
      prepNum < 1 ||
      prepNum > 180
    ) {
      errors.prepTimeMinutes = 'Prep time must be between 1 and 180 minutes';
    }
    if (!/^(\/images\/|https?:\/\/)/i.test(form.imageUrl.trim())) {
      errors.imageUrl = 'Image URL must start with /images/ or http(s)://';
    }
    return errors;
  }

  async function handleSaveDish(e) {
    e.preventDefault();
    const clientErrors = validateDishForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setFormError('Validation failed. Please check the highlighted fields.');
      if (clientErrors.name) nameInputRef.current?.focus();
      else if (clientErrors.description) descInputRef.current?.focus();
      else if (clientErrors.price) priceInputRef.current?.focus();
      else if (clientErrors.prepTimeMinutes) prepInputRef.current?.focus();
      else if (clientErrors.imageUrl) imageInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
    setBanner('');
    setLastDeletedDish(null);

    const payload = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      price: Number(form.price),
      prepTimeMinutes: Number(form.prepTimeMinutes),
    };

    try {
      if (editingDishId) {
        const data = await apiRequest(`/api/menu/${editingDishId}`, {
          method: 'PATCH',
          token,
          body: payload,
        });
        setDishes((prev) =>
          prev.map((d) => (d._id === editingDishId ? data.item : d))
        );
        setFormOpen(false);
        setBanner(`Updated "${data.item.name}" on the menu.`);
      } else {
        const data = await apiRequest('/api/menu', {
          method: 'POST',
          token,
          body: payload,
        });
        setDishes((prev) => [data.item, ...prev]);
        setFormOpen(false);
        setBanner(`Added "${data.item.name}" to the menu.`);
      }
      setForm(INITIAL_FORM);
      setEditingDishId('');
    } catch (err) {
      setFormError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleAvailability(dish) {
    setTogglingId(dish._id);
    setToggleErrorById((prev) => ({ ...prev, [dish._id]: '' }));
    setLastDeletedDish(null);
    try {
      const data = await apiRequest(`/api/menu/${dish._id}`, {
        method: 'PATCH',
        token,
        body: { isAvailable: !dish.isAvailable },
      });
      setDishes((prev) => prev.map((d) => (d._id === dish._id ? data.item : d)));
      setBanner(
        `"${data.item.name}" is now ${
          data.item.isAvailable ? 'Live on Menu' : 'Hidden from Storefront'
        }.`
      );
    } catch (err) {
      setToggleErrorById((prev) => ({
        ...prev,
        [dish._id]: err.message || 'Could not update availability.',
      }));
    } finally {
      setTogglingId('');
    }
  }

  async function handleDeleteDish(dish) {
    if (!dish) return;
    setDeletingId(dish._id);
    setError('');
    setBanner('');
    try {
      await apiRequest(`/api/menu/${dish._id}`, {
        method: 'DELETE',
        token,
      });
      setDishes((prev) => prev.filter((d) => d._id !== dish._id));
      setLastDeletedDish(dish);
      setDeleteTarget(null);
      setBanner(`Removed "${dish.name}" from the menu.`);
      requestAnimationFrame(() => bannerRef.current?.focus());
    } catch (err) {
      setDeleteTarget(null);
      setError(err.message);
    } finally {
      setDeletingId('');
    }
  }

  async function handleUndoDelete() {
    if (!lastDeletedDish || restoringDelete) return;
    const dish = lastDeletedDish;
    setRestoringDelete(true);
    setError('');
    try {
      const data = await apiRequest('/api/menu', {
        method: 'POST',
        token,
        body: {
          name: dish.name,
          description: dish.description,
          price: dish.price,
          category: dish.category,
          dietary: dish.dietary,
          imageUrl: dish.imageUrl,
          isAvailable: dish.isAvailable,
          featured: dish.featured,
          prepTimeMinutes: dish.prepTimeMinutes,
        },
      });
      setDishes((prev) => [data.item, ...prev]);
      setLastDeletedDish(null);
      setBanner(`Restored "${data.item.name}" to the menu.`);
      requestAnimationFrame(() => bannerRef.current?.focus());
    } catch (err) {
      setError(err.message);
    } finally {
      setRestoringDelete(false);
    }
  }

  if (authLoading) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-40 animate-pulse rounded-[4px] border border-[#5C4E4E] bg-[#988686]" />
      </main>
    );
  }

  if (!user || user.role !== 'staff') {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-8 text-center">
          <ShieldAlert className="mx-auto h-9 w-9 text-[#000000]" />
          <h1 className="mt-3 font-display text-2xl font-extrabold uppercase text-[#000000]">
            Staff Authorization Required
          </h1>
          <p className="mt-1.5 text-sm text-[#5C4E4E]">
            Managing, editing, and removing dishes on the live menu requires a staff account.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/login?next=/staff/menu"
              className="inline-flex min-h-[44px] items-center rounded-[4px] bg-[#000000] px-5 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
            >
              Sign In as Staff
            </Link>
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-5 py-2.5 text-sm font-bold text-[#000000]"
            >
              Back to Menu
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Action */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#5C4E4E] pb-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight uppercase text-[#000000]">
            Staff Menu Console
          </h1>
          <p className="mt-1 text-sm text-[#5C4E4E]">
            Manage live kitchen dishes, pricing, and availability on the storefront board.
          </p>
        </div>

        <button
          type="button"
          onClick={openInsertDrawer}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Dish</span>
        </button>
      </div>

      {/* Textured #5C4E4E Summary Strip */}
      <div className="noir-texture mt-5 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-[4px] border border-[#000000] px-5 py-3 text-sm text-[#D1D0D0]">
        <div>
          <span>Total Records: </span>
          <span className="font-mono-tabular font-bold">{summary.total}</span>
        </div>
        <div>
          <span>On Storefront: </span>
          <span className="font-mono-tabular font-bold">{summary.available}</span>
        </div>
        <div>
          <span>Veg / Non-Veg: </span>
          <span className="font-mono-tabular font-bold">
            {summary.veg} / {summary.nonVeg}
          </span>
        </div>
        <div className="ml-auto font-mono-tabular text-xs font-semibold text-[#D1D0D0]">
          Signed in: {user.email}
        </div>
      </div>

      {banner && (
        <div
          ref={bannerRef}
          tabIndex={-1}
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#000000] bg-[#988686] px-4 py-2.5 text-sm font-bold text-[#000000]"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
          {lastDeletedDish && (
            <button
              type="button"
              disabled={restoringDelete}
              onClick={handleUndoDelete}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-3 py-1.5 text-xs font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{restoringDelete ? 'Restoring...' : 'Undo Delete'}</span>
            </button>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-4 py-2.5 text-sm font-semibold text-[#D1D0D0]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchDishes}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-3 py-1.5 text-xs font-bold text-[#D1D0D0]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="mt-5 flex flex-col gap-3 rounded-[4px] border border-[#5C4E4E] bg-[#988686] p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5C4E4E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes by name..."
            aria-label="Filter staff menu table"
            className="min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] py-2 pr-10 pl-9 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear staff search"
              className="absolute top-1/2 right-0 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#5C4E4E] hover:text-[#000000]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="min-h-[44px] rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-semibold text-[#000000]"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Card List (<md) */}
      <div className="mt-4 space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-6 text-center text-sm text-[#5C4E4E]">
            Loading dishes...
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-6 text-center text-sm text-[#5C4E4E]">
            No records match the current filter.
          </div>
        ) : (
          filteredDishes.map((dish) => {
            const rowToggleError = toggleErrorById[dish._id];
            return (
              <article
                key={dish._id}
                className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-4"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={dish.imageUrl}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallbackApplied) {
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }
                    }}
                    className="h-14 w-20 shrink-0 rounded-[4px] border border-[#5C4E4E] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <DietaryBadge dietary={dish.dietary} />
                      <span className="font-mono-tabular text-sm font-bold text-[#000000]">
                        ₹{dish.price}
                      </span>
                    </div>
                    <h2 className="mt-1 font-bold text-[#000000]">{dish.name}</h2>
                    <p className="text-xs font-medium text-[#5C4E4E]">{dish.category}</p>
                    <p className="mt-1 text-xs text-[#5C4E4E]">{dish.description}</p>
                  </div>
                </div>

                {rowToggleError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-1.5 text-xs font-semibold text-[#D1D0D0]"
                  >
                    {rowToggleError}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#988686] pt-3">
                  <button
                    type="button"
                    aria-pressed={dish.isAvailable}
                    disabled={togglingId === dish._id}
                    onClick={() => handleToggleAvailability(dish)}
                    className={`min-h-[44px] flex-1 rounded-[4px] border px-3 py-1.5 text-xs font-bold disabled:opacity-60 ${
                      dish.isAvailable
                        ? 'border-[#000000] bg-[#988686] text-[#000000]'
                        : 'border-[#5C4E4E] bg-[#5C4E4E] text-[#D1D0D0]'
                    }`}
                  >
                    {togglingId === dish._id
                      ? 'Updating...'
                      : dish.isAvailable
                      ? 'Live on Menu'
                      : 'Hidden'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditDrawer(dish)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-3.5 py-1.5 text-xs font-bold text-[#D1D0D0]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(dish)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[#000000] bg-[#D1D0D0] px-3.5 py-1.5 text-xs font-bold text-[#000000]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="mt-4 hidden overflow-x-auto rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#5C4E4E] bg-[#988686] text-xs font-bold uppercase tracking-wide text-[#000000]">
              <th className="px-4 py-3">Dish</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Dietary</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Storefront Pass</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#988686]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#5C4E4E]">
                  Loading dishes...
                </td>
              </tr>
            ) : filteredDishes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#5C4E4E]">
                  No records match the current filter.
                </td>
              </tr>
            ) : (
              filteredDishes.map((dish) => {
                const rowToggleError = toggleErrorById[dish._id];
                return (
                  <tr key={dish._id} className="hover:bg-[#988686]/25">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          loading="lazy"
                          onError={(e) => {
                            if (!e.currentTarget.dataset.fallbackApplied) {
                              e.currentTarget.dataset.fallbackApplied = '1';
                              e.currentTarget.src = FALLBACK_IMAGE;
                            }
                          }}
                          className="h-11 w-16 shrink-0 rounded-[4px] border border-[#5C4E4E] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-[#000000]">{dish.name}</p>
                          <p
                            title={dish.description}
                            className="max-w-xs truncate text-xs text-[#5C4E4E]"
                          >
                            {dish.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#000000]">{dish.category}</td>
                    <td className="px-4 py-3">
                      <DietaryBadge dietary={dish.dietary} />
                    </td>
                    <td className="font-mono-tabular px-4 py-3 font-bold text-[#000000]">
                      ₹{dish.price}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <button
                          type="button"
                          aria-pressed={dish.isAvailable}
                          disabled={togglingId === dish._id}
                          onClick={() => handleToggleAvailability(dish)}
                          className={`min-h-[44px] rounded-[4px] border px-2.5 py-1 text-xs font-bold disabled:opacity-60 ${
                            dish.isAvailable
                              ? 'border-[#000000] bg-[#988686] text-[#000000]'
                              : 'border-[#5C4E4E] bg-[#5C4E4E] text-[#D1D0D0]'
                          }`}
                        >
                          {togglingId === dish._id
                            ? 'Updating...'
                            : dish.isAvailable
                            ? 'Live on Menu'
                            : 'Hidden'}
                        </button>
                        {rowToggleError && (
                          <span role="alert" className="text-xs font-bold text-[#000000]">
                            {rowToggleError}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDrawer(dish)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-3 py-1 text-xs font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(dish)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-2.5 py-1 text-xs font-bold text-[#000000] hover:bg-[#988686]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Insert / Edit Dish Slide-Over Drawer */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#000000]/55"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              requestCloseDrawer();
            }
          }}
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="flex h-full w-full max-w-lg flex-col border-l border-[#5C4E4E] bg-[#D1D0D0]"
            role="dialog"
            aria-modal="true"
            aria-label={editingDishId ? 'Edit Dish' : 'Add New Dish'}
          >
            <div className="noir-texture flex items-center justify-between border-b border-[#5C4E4E] px-5 py-4 text-[#D1D0D0]">
              <div>
                <h2 className="font-display text-lg font-extrabold uppercase">
                  {editingDishId ? 'Edit Dish' : 'Add New Dish'}
                </h2>
                <p className="text-xs text-[#D1D0D0]">
                  All fields are validated before updating the live menu.
                </p>
              </div>
              <button
                type="button"
                onClick={requestCloseDrawer}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-[#D1D0D0]/50 bg-[#000000] text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000]"
                aria-label="Close dish editor drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              noValidate
              onSubmit={handleSaveDish}
              className="flex-1 space-y-4 overflow-y-auto p-5"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-2 text-xs font-semibold text-[#D1D0D0]"
                >
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="dish-name" className="block text-sm font-bold text-[#000000]">
                  Dish Name
                </label>
                <input
                  ref={nameInputRef}
                  id="dish-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="e.g., Karimeen Pollichathu"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'dish-name-error' : undefined}
                  className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                />
                {fieldErrors.name && (
                  <span id="dish-name-error" className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.name}</span>
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="dish-desc" className="block text-sm font-bold text-[#000000]">
                  Description
                </label>
                <textarea
                  ref={descInputRef}
                  id="dish-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Key ingredients and coastal preparation..."
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'dish-desc-error' : undefined}
                  className="mt-1 w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                />
                {fieldErrors.description && (
                  <span id="dish-desc-error" className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.description}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-price" className="block text-sm font-bold text-[#000000]">
                    Price (₹ INR)
                  </label>
                  <input
                    ref={priceInputRef}
                    id="dish-price"
                    type="number"
                    min="1"
                    max="10000"
                    inputMode="numeric"
                    value={form.price}
                    onChange={(e) => updateField('price', e.target.value)}
                    placeholder="280"
                    aria-invalid={Boolean(fieldErrors.price)}
                    aria-describedby={fieldErrors.price ? 'dish-price-error' : undefined}
                    className="font-mono-tabular mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                  />
                  {fieldErrors.price && (
                    <span id="dish-price-error" className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{fieldErrors.price}</span>
                    </span>
                  )}
                </div>

                <div>
                  <label htmlFor="dish-prep" className="block text-sm font-bold text-[#000000]">
                    Prep Time (min)
                  </label>
                  <input
                    ref={prepInputRef}
                    id="dish-prep"
                    type="number"
                    min="1"
                    max="180"
                    inputMode="numeric"
                    value={form.prepTimeMinutes}
                    onChange={(e) => updateField('prepTimeMinutes', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.prepTimeMinutes)}
                    aria-describedby={fieldErrors.prepTimeMinutes ? 'dish-prep-error' : undefined}
                    className="font-mono-tabular mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000]"
                  />
                  {fieldErrors.prepTimeMinutes && (
                    <span id="dish-prep-error" className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{fieldErrors.prepTimeMinutes}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dish-cat" className="block text-sm font-bold text-[#000000]">
                    Category
                  </label>
                  <select
                    id="dish-cat"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dish-diet" className="block text-sm font-bold text-[#000000]">
                    Dietary
                  </label>
                  <select
                    id="dish-diet"
                    value={form.dietary}
                    onChange={(e) => setForm({ ...form, dietary: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000]"
                  >
                    <option value="veg">Veg</option>
                    <option value="non-veg">Non-Veg</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="dish-img" className="block text-sm font-bold text-[#000000]">
                    Dish Image
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setImageMode((m) => (m === 'preset' ? 'custom' : 'preset'))
                    }
                    className="inline-flex min-h-[44px] items-center text-xs font-bold text-[#000000] underline"
                  >
                    {imageMode === 'preset' ? 'Use custom image URL' : 'Choose curated preset'}
                  </button>
                </div>

                {imageMode === 'preset' ? (
                  <select
                    id="dish-img"
                    value={form.imageUrl}
                    onChange={(e) => updateField('imageUrl', e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000]"
                  >
                    {CURATED_DISH_IMAGES.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      ref={imageInputRef}
                      id="dish-img"
                      type="text"
                      value={form.imageUrl}
                      onChange={(e) => updateField('imageUrl', e.target.value)}
                      placeholder="/images/dishes/custom.jpg or https://..."
                      aria-invalid={Boolean(fieldErrors.imageUrl)}
                      aria-describedby={fieldErrors.imageUrl ? 'dish-img-error' : 'dish-img-hint'}
                      className="mt-1 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm font-normal text-[#000000] placeholder:text-[#5C4E4E]"
                    />
                    <span id="dish-img-hint" className="mt-1 block text-xs text-[#5C4E4E]">
                      16:9 landscape path starting with /images/ or https://
                    </span>
                  </>
                )}
                {fieldErrors.imageUrl && (
                  <span id="dish-img-error" className="mt-1 flex items-center gap-1 text-xs font-bold text-[#000000]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{fieldErrors.imageUrl}</span>
                  </span>
                )}
              </div>

              <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#000000]">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-[#5C4E4E]"
                />
                <span>Feature as hero pass dish when storefront loads</span>
              </label>

              {/* Collapsible Live Storefront Card Preview below fields so Dish Name stays first */}
              <details className="rounded-[4px] border border-[#5C4E4E] bg-[#988686] p-3">
                <summary className="flex min-h-[44px] cursor-pointer items-center font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#000000]">
                  Live Storefront Card Preview
                </summary>
                <div className="mt-2.5 overflow-hidden rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0]">
                  <div className="aspect-video max-h-36 w-full overflow-hidden border-b border-[#5C4E4E] bg-[#5C4E4E]">
                    <img
                      key={form.imageUrl || 'fallback'}
                      src={form.imageUrl || FALLBACK_IMAGE}
                      alt={form.name || 'Preview'}
                      onError={(e) => {
                        if (!e.currentTarget.dataset.fallbackApplied) {
                          e.currentTarget.dataset.fallbackApplied = '1';
                          e.currentTarget.src = FALLBACK_IMAGE;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <div className="flex items-center justify-between">
                      <DietaryBadge dietary={form.dietary} />
                      <span className="font-mono-tabular text-xs font-medium text-[#5C4E4E]">
                        {form.prepTimeMinutes || 15} min
                      </span>
                    </div>
                    <p className="mt-1 font-display text-base font-bold text-[#000000]">
                      {form.name || 'Dish Title Preview'}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#5C4E4E]">
                      {form.description || 'Concise description on storefront card...'}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono-tabular text-base font-bold text-[#000000]">
                        ₹{form.price || '0'}
                      </span>
                      <span className="rounded-[4px] bg-[#000000] px-2.5 py-0.5 text-xs font-bold text-[#D1D0D0]">
                        + Add
                      </span>
                    </div>
                  </div>
                </div>
              </details>

              <div className="flex items-center justify-end gap-3 border-t border-[#988686] pt-4">
                <button
                  type="button"
                  onClick={requestCloseDrawer}
                  className="min-h-[44px] rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-4 py-2 text-sm font-bold text-[#000000]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-[4px] bg-[#000000] px-5 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingDishId
                    ? 'Update Dish'
                    : 'Save Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <p className="mt-8 border-t border-[#988686] pt-3 text-right font-mono-tabular text-xs text-[#5C4E4E]">
        Synced with MongoDB <code className="font-bold text-[#000000]">food.menu_data</code> via
        Mongoose schema validation.
      </p>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Dish"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" from the menu? You can restore it immediately with Undo.`
            : ''
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        danger
        busy={Boolean(deletingId)}
        onConfirm={() => handleDeleteDish(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        isOpen={confirmDiscard}
        title="Discard Unsaved Changes"
        message="You have unsaved edits in the dish form. Discard changes and close the editor?"
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        danger
        onConfirm={() => {
          setConfirmDiscard(false);
          setFormOpen(false);
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </main>
  );
}
