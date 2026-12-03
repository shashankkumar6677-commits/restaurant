import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { DietaryBadge } from './DietaryBadge.jsx';

const FALLBACK_IMAGE = '/images/dishes/appam-stew.jpg';

export function DishCard({ dish }) {
  const { addItem, updateQuantity, getQuantity } = useCart();
  const qty = getQuantity(dish._id);
  const [expanded, setExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const descRef = useRef(null);
  const addBtnRef = useRef(null);
  const prevQtyRef = useRef(qty);

  useEffect(() => {
    if (prevQtyRef.current > 0 && qty === 0) {
      addBtnRef.current?.focus();
    }
    prevQtyRef.current = qty;
  }, [qty]);

  useEffect(() => {
    const el = descRef.current;
    if (!el || expanded) return undefined;
    const measure = () => {
      setIsClamped(el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [dish.description, expanded]);

  return (
    <article className="flex flex-col overflow-hidden rounded-[4px] border border-[#5C4E4E] bg-[#D1D0D0]">
      <div className="aspect-video w-full overflow-hidden border-b border-[#5C4E4E] bg-[#5C4E4E]">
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
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <DietaryBadge dietary={dish.dietary} />
            <span className="font-mono-tabular text-xs font-medium text-[#5C4E4E]">
              {dish.prepTimeMinutes || 15} min
            </span>
          </div>

          <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#000000]">
            {dish.name}
          </h3>
          <p
            ref={descRef}
            className={`mt-1 text-sm leading-relaxed text-[#5C4E4E] ${
              expanded ? '' : 'line-clamp-2'
            }`}
          >
            {dish.description}
          </p>
          {(isClamped || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="mt-1 inline-flex min-h-[44px] items-center py-1 text-xs font-bold text-[#000000] underline decoration-[#5C4E4E] hover:decoration-[#000000]"
            >
              {expanded ? 'Show less' : 'Read full details'}
            </button>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#988686] pt-3">
          <span className="font-mono-tabular text-lg font-bold text-[#000000]">
            ₹{dish.price}
          </span>

          {qty > 0 ? (
            <div className="flex flex-col items-end gap-0.5">
              <div className="inline-flex items-center rounded-[4px] border border-[#000000] bg-[#988686]">
                <button
                  type="button"
                  onClick={() => updateQuantity(dish._id, -1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0]"
                  aria-label={`Remove one ${dish.name}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono-tabular min-w-[28px] text-center text-sm font-bold text-[#000000]">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={qty >= 50}
                  title={qty >= 50 ? 'Maximum 50 per dish' : undefined}
                  onClick={() => updateQuantity(dish._id, 1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-[#000000] hover:bg-[#5C4E4E] hover:text-[#D1D0D0] disabled:opacity-40"
                  aria-label={`Add one more ${dish.name}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              {qty >= 50 && (
                <span className="font-mono-tabular text-[11px] font-bold text-[#5C4E4E]">
                  Max 50
                </span>
              )}
            </div>
          ) : (
            <button
              ref={addBtnRef}
              type="button"
              onClick={() => addItem(dish)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#000000] px-4 py-2 text-sm font-bold text-[#D1D0D0] transition-colors hover:bg-[#5C4E4E]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
