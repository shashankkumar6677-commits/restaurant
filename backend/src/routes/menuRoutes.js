import { Router } from 'express';
import { MenuItem, MENU_CATEGORIES } from '../models/MenuItem.js';
import { requireAuth, requireStaff } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { category, dietary, q, includeUnavailable } = req.query;
    const filter = {};

    if (includeUnavailable !== 'true') {
      filter.isAvailable = true;
    }
    if (category && category !== 'All') {
      filter.category = String(category);
    }
    if (dietary && (dietary === 'veg' || dietary === 'non-veg')) {
      filter.dietary = dietary;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const [items, allItems] = await Promise.all([
      MenuItem.find(filter).sort({ featured: -1, createdAt: 1 }),
      MenuItem.find(includeUnavailable === 'true' ? {} : { isAvailable: true }).select('category dietary'),
    ]);

    const categoryCounts = { All: allItems.length };
    for (const cat of MENU_CATEGORIES) {
      categoryCounts[cat] = 0;
    }
    for (const item of allItems) {
      if (categoryCounts[item.category] !== undefined) {
        categoryCounts[item.category] += 1;
      }
    }

    return res.json({
      items,
      counts: {
        total: allItems.length,
        veg: allItems.filter((i) => i.dietary === 'veg').length,
        nonVeg: allItems.filter((i) => i.dietary === 'non-veg').length,
        byCategory: categoryCounts,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Menu dish not found in menu_data.' });
    }
    return res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireStaff, async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      dietary,
      imageUrl,
      isAvailable,
      featured,
      prepTimeMinutes,
    } = req.body || {};

    const created = await MenuItem.create({
      name,
      description,
      price: price !== undefined && price !== '' ? Number(price) : undefined,
      category,
      dietary,
      imageUrl: imageUrl || '/images/dishes/appam-stew.jpg',
      isAvailable: isAvailable ?? true,
      featured: featured ?? false,
      prepTimeMinutes:
        prepTimeMinutes !== undefined && prepTimeMinutes !== ''
          ? Number(prepTimeMinutes)
          : 15,
    });

    return res.status(201).json({ item: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireStaff, async (req, res, next) => {
  try {
    const allowedFields = [
      'name',
      'description',
      'price',
      'category',
      'dietary',
      'imageUrl',
      'isAvailable',
      'featured',
      'prepTimeMinutes',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body && req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updated = await MenuItem.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ message: 'Menu dish not found in menu_data.' });
    }

    return res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireStaff, async (req, res, next) => {
  try {
    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Menu dish not found in menu_data.' });
    }
    return res.json({ deletedId: deleted._id.toString(), message: `Removed "${deleted.name}" from menu_data.` });
  } catch (err) {
    next(err);
  }
});

export default router;

