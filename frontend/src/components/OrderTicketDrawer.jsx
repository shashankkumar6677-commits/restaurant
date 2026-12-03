import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ReceiptText, RotateCcw, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { apiRequest } from '../lib/api.js';
import { DietaryBadge } from './DietaryBadge.jsx';

export function OrderTicketDrawer() {
  const { user, token, loading: authLoading } = useAuth();
  const {
    items,
    notes,
    setNotes,
    totalCount,
    subtotal,
    maxPrepMinutes,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    lastRemoved,
    undoRemove,
    lastClearedTicket,
    undoClear,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmAction, setConfirmAction] = useState(''); // '' | 'checkout' | 'clear'
  const dialogRef = useAccessibleDialog(drawerOpen && !confirmAction, () =>
    setDrawerOpen(false)
  );

  useEffect(() => {
    setError('');
  }, [drawerOpen, items, notes]);

  if (!drawerOpen) {
    return null;
  }

  function handlePlaceOrder(e) {
    e.preventDefault();
    if (authLoading || items.length === 0) return;
    if (!user || !token) {
      setDrawerOpen(false);
      navigate('/login?next=/&openTicket=1');
      return;
    }
    setConfirmAction('checkout');
  }

  async function executePlaceOrder() {
    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        token,
        body: {
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
          })),
          notes,
        },
      });
      setConfirmAction('');
      clearCart({ recordUndo: false });
      setDrawerOpen(false);
      navigate('/orders?placed=1');
    } catch (err) {
      setConfirmAction('');
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#000000]/55"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setDrawerOpen(false);
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex h-full w-full max-w-md flex-col border-l border-[#5C4E4E] bg-[#D1D0D0]"
        role="dialog"
        aria-modal="true"
        aria-label="Order Ticket"
      >
        {/* Textured #5C4E4E ticket header */}
        <div className="noir-texture flex items-center justify-between px-5 py-4 text-[#D1D0D0]">
          <div className="flex items-center gap-2.5">
            <ReceiptText className="h-5 w-5 text-[#D1D0D0]" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight uppercase">
                ORDER TICKET
              </h2>
              <p className="font-mono-tabular text-xs text-[#D1D0D0]">
                {totalCount} {totalCount === 1 ? 'ITEM' : 'ITEMS'} · KITCHEN PASS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-[#D1D0D0]/50 bg-[#000000] text-[#D1D0D0] hover:bg-[#988686] hover:text-[#000000]"
            aria-label="Close order ticket"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ticket-perforated-top noir-texture h-2.5 w-full" />

        {/* Ticket body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {lastRemoved && (
            <div
              role="status"
              className="mb-3 flex items-center justify-between gap-2 rounded-[4px] border border-[#000000] bg-[#988686] px-3 py-2 text-xs font-semibold text-[#000000]"
            >
              <span>Removed {lastRemoved.name}</span>
              <button
                type="button"
                onClick={undoRemove}
                className="inline-flex min-h-[44px] items-center gap-1 px-2 font-bold underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>
            </div>
          )}

          {lastClearedTicket && (
            <div
              role="status"
              className="mb-3 flex items-center justify-between gap-2 rounded-[4px] border border-[#000000] bg-[#988686] px-3 py-2 text-xs font-semibold text-[#000000]"
            >
              <span>Cleared order ticket ({lastClearedTicket.items.length} dishes)</span>
              <button
                type="button"
                onClick={undoClear}
                className="inline-flex min-h-[44px] items-center gap-1 px-2 font-bold underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="rounded-[4px] border border-dashed border-[#5C4E4E] bg-[#D1D0D0] p-6 text-center">
              <p className="font-display text-base font-bold text-[#000000]">
                Your order ticket is empty
              </p>
              <p className="mt-1 text-sm text-[#5C4E4E]">
                Add dishes from the Malabar Counter kitchen board to build your order.
              </p>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="mt-4 min-h-[44px] rounded-[4px] bg-[#000000] px-5 py-2 text-sm font-bold text-[#D1D0D0] hover:bg-[#5C4E4E]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#5C4E4E]">
                  Selected Dishes
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmAction('clear')}
                  className="inline-flex min-h-[44px] items-center px-2 text-xs font-bold text-[#000000] underline"
                >
                  Clear Ticket
                </button>
              </div>
              <ul className="divide-y divide-[#988686]">
                {items.map((item) => (
                  <li
                    key={item.menuItemId}
                    className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <DietaryBadge dietary={item.dietary} />
                      <p className="mt-0.5 text-sm font-bold text-[#000000]">
                        {item.name}
                      </p>
                      <p className="font-mono-tabular text-xs font-medium text-[#5C4E4E]">
                        ₹{item.price} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <div className="flex flex-col items-start gap-0.5">
                        <div className="inline-flex items-center rounded-[4px] border border-[#000000] bg-[#988686]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.menuItemId, -1)}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0]"
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="font-mono-tabular min-w-[28px] text-center text-xs font-bold text-[#000000]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= 50}
                            title={item.quantity >= 50 ? 'Maximum 50 per dish' : undefined}
                            onClick={() => updateQuantity(item.menuItemId, 1)}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0] disabled:opacity-40"
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {item.quantity >= 50 && (
                          <span className="font-mono-tabular text-[11px] font-bold text-[#5C4E4E]">
                            Max 50
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tabular min-w-[54px] text-right text-sm font-bold text-[#000000]">
                          ₹{item.price * item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItem(item.menuItemId)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#5C4E4E] hover:text-[#000000]"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Footer / Checkout */}
        {items.length > 0 && (
          <form
            onSubmit={handlePlaceOrder}
            className="border-t border-[#5C4E4E] bg-[#988686] px-5 py-4"
          >
            <div className="flex items-center justify-between">
              <label
                htmlFor="ticket-kitchen-note"
                className="block text-xs font-bold uppercase tracking-wide text-[#000000]"
              >
                Kitchen Note (Optional)
              </label>
              {notes.length >= 180 && (
                <span className="font-mono-tabular text-xs font-bold text-[#000000]">
                  {notes.length}/250
                </span>
              )}
            </div>
            <input
              id="ticket-kitchen-note"
              type="text"
              maxLength={250}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Less spice on prawn roast, extra chutney"
              className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0] px-3 py-2 text-sm text-[#000000] placeholder:text-[#5C4E4E]"
            />

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#5C4E4E] pt-3">
              <div>
                <span className="text-sm font-bold text-[#000000]">Order Subtotal</span>
                <p className="font-mono-tabular text-xs font-semibold text-[#000000]">
                  Est. kitchen prep: ~{maxPrepMinutes} min
                </p>
              </div>
              <span className="font-mono-tabular text-lg font-bold text-[#000000]">
                ₹{subtotal}
              </span>
            </div>

            <p className="mt-1 text-xs font-medium text-[#000000]">
              Orders go straight to the kitchen pass for counter pickup and payment.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-2 rounded-[4px] border-2 border-[#000000] bg-[#5C4E4E] px-3 py-2 text-xs font-semibold text-[#D1D0D0]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || authLoading}
              className="mt-3 min-h-[44px] w-full rounded-[4px] bg-[#000000] px-4 py-2.5 text-sm font-bold text-[#D1D0D0] transition-colors hover:bg-[#5C4E4E] disabled:opacity-60"
            >
              {authLoading
                ? 'Checking Session...'
                : submitting
                ? 'Sending to Kitchen...'
                : user
                ? `Place Order · ₹${subtotal}`
                : 'Sign In to Place Order'}
            </button>
          </form>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmAction === 'checkout'}
        title="Confirm Order Ticket"
        message={`Send ${totalCount} ${totalCount === 1 ? 'item' : 'items'} (₹${subtotal}) to the Malabar Counter kitchen? Payment is collected at the counter on pickup.`}
        confirmLabel={`Send Order · ₹${subtotal}`}
        cancelLabel="Review Ticket"
        busy={submitting}
        onConfirm={executePlaceOrder}
        onCancel={() => setConfirmAction('')}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'clear'}
        title="Clear Order Ticket"
        message="Remove all selected dishes from your Order Ticket?"
        confirmLabel="Clear All"
        cancelLabel="Keep Items"
        danger
        onConfirm={() => {
          setConfirmAction('');
          clearCart({ recordUndo: true });
        }}
        onCancel={() => setConfirmAction('')}
      />
    </div>
  );
}
