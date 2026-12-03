import mongoose from 'mongoose';

export const MENU_CATEGORIES = [
  'Tiffin & Starters',
  'Coastal Mains',
  'Breads & Rice',
  'Drinks & Sweets',
];

export const DIETARY_TYPES = ['veg', 'non-veg'];

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dish name is required'],
      trim: true,
      minlength: [2, 'Dish name must be at least 2 characters'],
      maxlength: [100, 'Dish name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Dish description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price in INR is required'],
      min: [1, 'Price must be at least ₹1'],
      max: [10000, 'Price cannot exceed ₹10,000'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: MENU_CATEGORIES,
        message: `Category must be one of: ${MENU_CATEGORIES.join(', ')}`,
      },
    },
    dietary: {
      type: String,
      required: [true, 'Dietary tag is required'],
      enum: {
        values: DIETARY_TYPES,
        message: 'Dietary tag must be veg or non-veg',
      },
      default: 'veg',
    },
    imageUrl: {
      type: String,
      required: [true, 'Image path or URL is required'],
      trim: true,
      validate: {
        validator: (value) => /^(\/images\/|https?:\/\/)/i.test(value),
        message: 'Image URL must start with /images/ or http(s)://',
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    prepTimeMinutes: {
      type: Number,
      min: [1, 'Prep time must be at least 1 minute'],
      max: [180, 'Prep time cannot exceed 180 minutes'],
      default: 15,
    },
  },
  {
    collection: 'menu_data',
    timestamps: true,
  }
);

export const MenuItem =
  mongoose.models.MenuItem || mongoose.model('MenuItem', menuItemSchema);

