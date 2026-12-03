import { Router } from 'express';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = req.user.role === 'staff' ? {} : { user: req.user._id };
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(50);
    return res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { items, notes } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Add at least one dish to place an order.' });
    }

    const ids = items.map((entry) => entry.menuItemId);
    const dbDishes = await MenuItem.find({ _id: { $in: ids }, isAvailable: true });
    const dishMap = new Map(dbDishes.map((d) => [d._id.toString(), d]));

    const normalizedItems = [];
    let totalAmount = 0;

    for (const entry of items) {
      const dish = dishMap.get(String(entry.menuItemId));
      if (!dish) {
        return res.status(400).json({
          message: 'One or more selected dishes are unavailable or no longer in menu_data.',
        });
      }
      const quantity = Math.max(1, Math.min(50, Number(entry.quantity) || 1));
      normalizedItems.push({
        menuItem: dish._id,
        name: dish.name,
        price: dish.price,
        quantity,
      });
      totalAmount += dish.price * quantity;
    }

    const order = await Order.create({
      user: req.user._id,
      customerName: req.user.name,
      items: normalizedItems,
      totalAmount,
      notes: notes ? String(notes).trim() : '',
    });

    return res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireAuth, requireStaff, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    return res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

export default router;

