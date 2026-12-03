import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'malabar_counter_ticket';
const NOTE_KEY = 'malabar_counter_note';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [notes, setNotes] = useState(() => {
    try {
      return localStorage.getItem(NOTE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [lastRemoved, setLastRemoved] = useState(null);
  const [lastClearedTicket, setLastClearedTicket] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-mode access errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTE_KEY, notes);
    } catch {
      // Ignore storage quota or private-mode access errors
    }
  }, [notes]);

  function addItem(dish) {
    setLastRemoved(null);
    setLastClearedTicket(null);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === dish._id);
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = Math.min(50, next[idx].quantity + 1);
        next[idx] = { ...next[idx], quantity: nextQty };
        setAnnouncement(`Updated ${dish.name} quantity to ${nextQty} in order ticket.`);
        return next;
      }
      setAnnouncement(`Added ${dish.name} to order ticket.`);
      return [
        ...prev,
        {
          menuItemId: dish._id,
          name: dish.name,
          price: dish.price,
          dietary: dish.dietary,
          imageUrl: dish.imageUrl,
          prepTimeMinutes: dish.prepTimeMinutes || 15,
          quantity: 1,
        },
      ];
    });
  }

  function updateQuantity(menuItemId, delta) {
    setLastClearedTicket(null);
    setItems((prev) => {
      const target = prev.find((i) => i.menuItemId === menuItemId);
      const next = prev
        .map((i) =>
          i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0);
      if (target) {
        const updated = next.find((i) => i.menuItemId === menuItemId);
        if (!updated) {
          setLastRemoved(target);
          setAnnouncement(`Removed ${target.name} from order ticket.`);
        } else {
          setAnnouncement(`${target.name} quantity ${updated.quantity} in order ticket.`);
        }
      }
      return next;
    });
  }

  function removeItem(menuItemId) {
    setLastClearedTicket(null);
    setItems((prev) => {
      const removed = prev.find((i) => i.menuItemId === menuItemId);
      if (removed) {
        setLastRemoved(removed);
        setAnnouncement(`Removed ${removed.name} from order ticket.`);
      }
      return prev.filter((i) => i.menuItemId !== menuItemId);
    });
  }

  function undoRemove() {
    if (!lastRemoved) return;
    const restored = lastRemoved;
    setLastRemoved(null);
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === restored.menuItemId);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === restored.menuItemId
            ? { ...i, quantity: Math.min(50, i.quantity + restored.quantity) }
            : i
        );
      }
      return [...prev, restored];
    });
    setAnnouncement(`Restored ${restored.name} to order ticket.`);
  }

  function clearCart({ recordUndo = true } = {}) {
    if (recordUndo && items.length > 0) {
      setLastClearedTicket({ items, notes });
    } else {
      setLastClearedTicket(null);
    }
    setLastRemoved(null);
    setItems([]);
    setNotes('');
    setAnnouncement('Cleared order ticket.');
  }

  function undoClear() {
    if (!lastClearedTicket) return;
    const snapshot = lastClearedTicket;
    setLastClearedTicket(null);
    setItems(snapshot.items);
    setNotes(snapshot.notes || '');
    setAnnouncement('Restored cleared order ticket.');
  }

  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const maxPrepMinutes = useMemo(() => {
    if (items.length === 0) return 0;
    return items.reduce((max, i) => Math.max(max, i.prepTimeMinutes || 15), 0);
  }, [items]);

  function getQuantity(menuItemId) {
    return items.find((i) => i.menuItemId === menuItemId)?.quantity || 0;
  }

  return (
    <CartContext.Provider
      value={{
        items,
        notes,
        setNotes,
        totalCount,
        subtotal,
        maxPrepMinutes,
        drawerOpen,
        setDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        lastRemoved,
        undoRemove,
        lastClearedTicket,
        undoClear,
        clearCart,
        getQuantity,
        announcement,
      }}
    >
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
