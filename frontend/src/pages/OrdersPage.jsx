import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ReceiptText,
  RefreshCw,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const ORDER_STATUSES = ['placed', 'preparing', 'ready', 'completed'];

const STATUS_BADGE = {
  placed: 'border-[#5C4E4E] bg-[#D1D0D0] text-[#000000]',
  preparing: 'border-[#000000] bg-[#988686] text-[#000000]',
  ready: 'border-[#000000] bg-[#000000] text-[#D1D0D0]',
  completed: 'border-[#5C4E4E] bg-[#5C4E4E] text-[#D1D0D0]',
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function formatOrderDate(value) {
  if (!value) return 'Just now';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'Just now' : dateFormatter.format(parsed);
}

export function OrdersPage() {
  const { user, token, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [placedBanner, setPlacedBanner] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingOrderId, setUpdatingOrderId] = useState('');
  const [savedOrderId, setSavedOrderId] = useState('');
  const [overrideOrderId, setOverrideOrderId] = useState('');
  const [statusErrorById, setStatusErrorById] = useState({});

  useEffect(() => {
    if (!savedOrderId) return undefined;
    const id = setTimeout(() => setSavedOrderId(''), 3000);
    return () => clearTimeout(id);
  }, [savedOrderId]);

  useEffect(() => {
    if (searchParams.get('placed') === '1') {
      setPlacedBanner(true);
      const next = new URLSearchParams(searchParams);
      next.delete('placed');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const fetchOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!token) {
        setLoading(false);
        return;
      }
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/api/orders', { token });
        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (!authLoading) {
      fetchOrders();
    }
  }, [authLoading, fetchOrders]);

  const hasActiveOrders = useMemo(
    () => orders.some((o) => o.status !== 'completed'),
    [orders]
  );

  useEffect(() => {
    if (!token || !hasActiveOrders) return undefined;
    const id = setInterval(() => fetchOrders({ silent: true }), 20000);
    return () => clearInterval(id);
  }, [token, hasActiveOrders, fetchOrders]);

  const statusCounts = useMemo(() => {
    const counts = { All: orders.length };
    for (const s of ORDER_STATUSES) counts[s] = 0;
    for (const o of orders) {
      if (counts[o.status] !== undefined) counts[o.status] += 1;
    }
    return counts;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (statusFilter === 'All') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  async function handleStatusChange(orderId, status) {
    setUpdatingOrderId(orderId);
    setSavedOrderId('');
    setStatusErrorById((prev) => ({ ...prev, [orderId]: '' }));
    try {
      const data = await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      setSavedOrderId(orderId);
      setOverrideOrderId((prev) => (prev === orderId ? '' : prev));
    } catch (err) {
      setStatusErrorById((prev) => ({
        ...prev,
        [orderId]: err.message || 'Could not update status.',
      }));
    } finally {
      setUpdatingOrderId('');
    }
  }

  if (authLoading) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-32 animate-pulse rounded-[4px] border border-[#5C4E4E] bg-[#988686]" />
      </main>
    );
  }

  if (!user) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-8 text-center">
          <ReceiptText className="mx-auto h-9 w-9 text-[#000000]" />
          <h1 className="mt-3 font-display text-2xl font-extrabold uppercase text-[#000000]">
            Sign In to View Orders
          </h1>
          <p className="mt-1.5 text-sm text-[#5C4E4E]">
            Order tickets are saved to your account so you can track kitchen preparation.
          </p>
          <Link
            to="/login?next=/orders"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-[4px] bg-[#000000] px-5 py-2.5 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
          >
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#5C4E4E] pb-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight uppercase text-[#000000]">
            {user.role === 'staff' ? 'Kitchen Order Queue' : 'Your Order Tickets'}
          </h1>
          <p className="mt-1 text-sm text-[#5C4E4E]">
            {user.role === 'staff'
              ? hasActiveOrders
                ? 'Live incoming customer tickets · Auto-refreshes every 20s.'
                : 'Live incoming customer tickets.'
              : `Active and past tickets for ${user.name}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchOrders({ silent: true })}
            disabled={refreshing || loading}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-3.5 py-2 text-sm font-bold text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>
              {refreshing
                ? 'Refreshing...'
                : user.role === 'staff'
                ? 'Refresh Queue'
                : 'Refresh Tickets'}
            </span>
          </button>

          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
          >
            Back to Menu
          </Link>
        </div>
      </div>

      {user.role === 'staff' && orders.length > 0 && (
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter order queue by status"
        >
          {['All', ...ORDER_STATUSES].map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`min-h-[44px] rounded-[4px] border px-3.5 py-1.5 text-xs font-bold capitalize ${
                  active
                    ? 'border-[#000000] bg-[#000000] text-[#D1D0D0]'
                    : 'border-[#5C4E4E] bg-[#988686] text-[#000000] hover:border-[#000000]'
                }`}
              >
                <span>{status}</span>{' '}
                <span className="font-mono-tabular">({statusCounts[status] ?? 0})</span>
              </button>
            );
          })}
        </div>
      )}

      {placedBanner && (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-3 rounded-[4px] border border-[#000000] bg-[#988686] px-4 py-3 text-sm font-bold text-[#000000]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Order ticket sent to the Malabar Counter kitchen. Pay at the counter on pickup.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPlacedBanner(false)}
            aria-label="Dismiss order confirmation"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-4 py-3 text-sm font-semibold text-[#D1D0D0]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] bg-[#000000] px-3.5 py-1.5 text-xs font-bold text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-[4px] border border-[#5C4E4E] bg-[#988686]"
            />
          ))}
        </div>
      ) : visibleOrders.length === 0 ? (
        <div className="mt-6 rounded-[4px] border border-dashed border-[#5C4E4E] bg-[#D1D0D0] p-10 text-center">
          <Clock className="mx-auto h-8 w-8 text-[#5C4E4E]" />
          <p className="mt-3 font-display text-lg font-bold text-[#000000]">
            {statusFilter === 'All' ? 'No order tickets yet' : `No ${statusFilter} tickets`}
          </p>
          <p className="mt-1 text-sm text-[#5C4E4E]">
            {statusFilter === 'All'
              ? 'Add dishes from the storefront menu and submit your first ticket.'
              : 'Switch back to All statuses to view the rest of the queue.'}
          </p>
          {statusFilter === 'All' ? (
            <Link
              to="/"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0]"
            >
              Browse Menu
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStatusFilter('All')}
              className="mt-4 min-h-[44px] rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0]"
            >
              Show All Orders
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {visibleOrders.map((order) => {
            const stepIndex = Math.max(0, ORDER_STATUSES.indexOf(order.status));
            const nextStatus = ORDER_STATUSES[stepIndex + 1] || null;
            const isUpdating = updatingOrderId === order._id;
            const isSaved = savedOrderId === order._id;
            const rowError = statusErrorById[order._id];

            return (
              <article
                key={order._id}
                className="rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#988686] pb-3">
                  <div>
                    <span className="font-mono-tabular text-xs font-bold uppercase text-[#5C4E4E]">
                      TICKET #{order._id.slice(-6).toUpperCase()}
                    </span>
                    <p className="text-sm font-bold text-[#000000]">
                      {order.customerName} ·{' '}
                      <span className="font-normal text-[#5C4E4E]">
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`rounded-[4px] border px-2.5 py-1 text-xs font-bold uppercase ${
                        STATUS_BADGE[order.status] || STATUS_BADGE.placed
                      }`}
                    >
                      {order.status}
                    </span>

                    {user.role === 'staff' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {nextStatus && (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleStatusChange(order._id, nextStatus)}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-3 py-1.5 text-xs font-bold capitalize text-[#D1D0D0] hover:bg-[#5C4E4E] disabled:opacity-60"
                          >
                            <span>Mark {nextStatus}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isUpdating}
                          aria-expanded={overrideOrderId === order._id}
                          onClick={() =>
                            setOverrideOrderId((prev) => (prev === order._id ? '' : order._id))
                          }
                          className="inline-flex min-h-[44px] items-center rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-1.5 text-xs font-bold text-[#000000] hover:bg-[#988686] disabled:opacity-60"
                        >
                          {overrideOrderId === order._id ? 'Close' : 'Override'}
                        </button>
                        {overrideOrderId === order._id && (
                          <select
                            aria-label={`Change status for order ${order._id.slice(-6)}`}
                            value={order.status}
                            disabled={isUpdating}
                            onChange={(e) => handleStatusChange(order._id, e.target.value)}
                            className="min-h-[44px] rounded-[4px] border border-[#5C4E4E] bg-[#988686] px-2.5 py-1 text-xs font-bold text-[#000000] disabled:opacity-60"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                        {isUpdating && (
                          <span className="text-xs font-medium text-[#5C4E4E]">Saving...</span>
                        )}
                        {!isUpdating && isSaved && (
                          <span role="status" className="text-xs font-bold text-[#000000]">
                            Saved
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {rowError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-center gap-2 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-2 text-xs font-semibold text-[#D1D0D0]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{rowError}</span>
                  </div>
                )}

                {/* 4-Stage Kitchen Progress Stepper */}
                <ol
                  className="mt-3 grid grid-cols-4 gap-1.5"
                  aria-label="Order preparation progress"
                >
                  {ORDER_STATUSES.map((stage, idx) => {
                    const reached = idx <= stepIndex;
                    const isCurrent = stage === order.status;
                    return (
                      <li
                        key={stage}
                        aria-current={isCurrent ? 'step' : undefined}
                        className="flex flex-col gap-1"
                      >
                        <div
                          className={`h-1.5 w-full rounded-[2px] ${
                            reached ? 'bg-[#000000]' : 'bg-[#988686]'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-bold capitalize ${
                            reached ? 'text-[#000000]' : 'text-[#5C4E4E]'
                          }`}
                        >
                          {stage}
                          <span className="sr-only">
                            {' '}
                            ({isCurrent ? 'current' : reached ? 'completed' : 'pending'})
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ol>

                <ul className="mt-4 space-y-1.5 text-sm">
                  {order.items.map((item, idx) => (
                    <li
                      key={`${order._id}-${idx}`}
                      className="flex items-center justify-between text-[#000000]"
                    >
                      <span>
                        <span className="font-mono-tabular font-bold">
                          {item.quantity}×
                        </span>{' '}
                        {item.name}
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        ₹{item.price * item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.notes && (
                  <p className="mt-3 rounded-[4px] border border-[#5C4E4E] bg-[#988686]/45 px-3 py-1.5 text-xs font-medium text-[#000000]">
                    Note: {order.notes}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#5C4E4E] pt-3">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#5C4E4E]">
                    Order Total (Pay at Counter)
                  </span>
                  <span className="font-mono-tabular text-base font-bold text-[#000000]">
                    ₹{order.totalAmount}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
