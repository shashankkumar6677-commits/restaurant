import bcrypt from 'bcryptjs';
import { MenuItem } from '../models/MenuItem.js';
import { User } from '../models/User.js';

export const SAMPLE_MENU_ITEMS = [
  {
    name: 'Appam & Coconut Stew',
    description:
      'Lacy fermented rice hoppers served hot with slow-simmered Kerala vegetable stew, coconut milk, and curry leaves.',
    price: 260,
    category: 'Coastal Mains',
    dietary: 'veg',
    imageUrl: '/images/dishes/appam-stew.jpg',
    isAvailable: true,
    featured: true,
    prepTimeMinutes: 16,
  },
  {
    name: 'Masala Dosa',
    description:
      'Crisp fermented rice-lentil crepe folded around turmeric-tempered potato masala with sambar and two chutneys.',
    price: 190,
    category: 'Tiffin & Starters',
    dietary: 'veg',
    imageUrl: '/images/dishes/masala-dosa.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 12,
  },
  {
    name: 'Malabar Prawn Roast',
    description:
      'Wild coastal prawns tossed in caramelized shallots, Tellicherry black pepper, roasted chili, and fresh curry leaves.',
    price: 380,
    category: 'Coastal Mains',
    dietary: 'non-veg',
    imageUrl: '/images/dishes/prawn-roast.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 20,
  },
  {
    name: 'Chicken Ghee Roast',
    description:
      'Slow-roasted boneless chicken coated in clarified butter, Byadgi chili paste, fenugreek, and roasted curry leaves.',
    price: 340,
    category: 'Coastal Mains',
    dietary: 'non-veg',
    imageUrl: '/images/dishes/chicken-ghee-roast.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 22,
  },
  {
    name: 'Malabar Parotta (2 pcs)',
    description:
      'Flaky hand-layered griddled flatbreads beaten crisp on the tawa for mopping up coastal curries and roasts.',
    price: 80,
    category: 'Breads & Rice',
    dietary: 'veg',
    imageUrl: '/images/dishes/malabar-parotta.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 10,
  },
  {
    name: 'Idli & Drumstick Sambar',
    description:
      'Three steamed cloud-soft rice cakes paired with piping hot tamarind-lentil sambar and stone-ground coconut chutney.',
    price: 120,
    category: 'Tiffin & Starters',
    dietary: 'veg',
    imageUrl: '/images/dishes/idli-sambar.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 10,
  },
  {
    name: 'Medu Vada (2 pcs)',
    description:
      'Crisp urad-dal lentil doughnuts studded with whole peppercorns and ginger, served with sambar and coconut chutney.',
    price: 110,
    category: 'Tiffin & Starters',
    dietary: 'veg',
    imageUrl: '/images/dishes/medu-vada.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 12,
  },
  {
    name: 'Malabar Filter Kaapi',
    description:
      'Chikmagalur dark-roast decoction frothed in traditional brass davara-tumbler with farm-fresh scalded milk.',
    price: 90,
    category: 'Drinks & Sweets',
    dietary: 'veg',
    imageUrl: '/images/dishes/filter-kaapi.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 5,
  },
  {
    name: 'Kerala Meen Fish Curry',
    description:
      'Seer fish simmered in an earthen chatti with Kudampuli Malabar tamarind, shallots, and coconut oil.',
    price: 360,
    category: 'Coastal Mains',
    dietary: 'non-veg',
    imageUrl: '/images/dishes/kerala-fish-curry.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 22,
  },
  {
    name: 'Palada Elaneer Payasam',
    description:
      'Chilled slow-reduced milk pudding with rice ada ribbons, tender coconut strips, cardamom, and toasted cashews.',
    price: 140,
    category: 'Drinks & Sweets',
    dietary: 'veg',
    imageUrl: '/images/dishes/elaneer-payasam.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 8,
  },
  {
    name: 'Malabar Avial & Matta Rice',
    description:
      'Seasonal vegetables folded in coarse coconut-cumin-curd paste served alongside hearty red Palakkad matta rice.',
    price: 250,
    category: 'Breads & Rice',
    dietary: 'veg',
    imageUrl: '/images/dishes/avial-rice.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 16,
  },
  {
    name: 'Onion & Tomato Uttapam',
    description:
      'Thick griddle-seared rice-lentil pancake topped with charred red onions, tomatoes, green chilies, and cilantro.',
    price: 170,
    category: 'Tiffin & Starters',
    dietary: 'veg',
    imageUrl: '/images/dishes/onion-uttapam.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 14,
  },
  {
    name: 'Alphonso Mango Lassi',
    description:
      'Thick churned curd blended with ripe Alphonso mango pulp, a pinch of cardamom, and crushed ice.',
    price: 150,
    category: 'Drinks & Sweets',
    dietary: 'veg',
    imageUrl: '/images/dishes/mango-lassi.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 5,
  },
  {
    name: 'Thalassery Chicken Biryani',
    description:
      'Fragrant short-grain Kaima rice layered with caramelized onions, ghee, mint, and slow-cooked spiced chicken.',
    price: 330,
    category: 'Breads & Rice',
    dietary: 'non-veg',
    imageUrl: '/images/dishes/thalassery-biryani.jpg',
    isAvailable: true,
    featured: false,
    prepTimeMinutes: 24,
  },
];

export async function seedDatabase({ resetMenu = false } = {}) {
  const existingCount = await MenuItem.countDocuments();
  if (resetMenu) {
    await MenuItem.deleteMany({});
  }

  let insertedMenu = 0;
  if (resetMenu || existingCount === 0) {
    const docs = await MenuItem.insertMany(SAMPLE_MENU_ITEMS);
    insertedMenu = docs.length;
  }

  const staffEmail = (process.env.STAFF_EMAIL || 'admin@malabarcounter.in')
    .trim()
    .toLowerCase();
  const staffName = (process.env.STAFF_NAME || 'Kitchen Staff').trim();
  const staffPassword = process.env.STAFF_PASSWORD || 'StaffPass@2026';
  const staffPasswordHash = await bcrypt.hash(staffPassword, 10);

  await User.findOneAndUpdate(
    { email: staffEmail },
    {
      name: staffName,
      email: staffEmail,
      passwordHash: staffPasswordHash,
      role: 'staff',
      isVerified: true,
    },
    { upsert: true, new: true }
  );

  // Remove legacy dummy demo accounts if present
  await User.deleteMany({
    email: { $in: ['staff@malabarcounter.in', 'diner@malabarcounter.in'] },
  });

  return { insertedMenu, totalMenu: await MenuItem.countDocuments() };
}

