import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { slugify } from '../utils/slug.js';

export async function listProducts(req, res) {
  const { search = '', category, sort = 'newest' } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const filter = { isActive: true };
  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) filter.$text = { $search: trimmedSearch.slice(0, 100) };
  if (category && typeof category === 'string' && mongoose.isValidObjectId(category)) filter.categoryId = category;
  else if (category) return res.status(400).json({ message: 'Invalid category identifier.' });
  const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, newest: { createdAt: -1 } };
  if (!sorts[sort]) return res.status(400).json({ message: 'Unsupported sort option.' });
  const [items, total] = await Promise.all([
    Product.find(filter).populate('categoryId', 'name slug').sort(sorts[sort]).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
}

export async function getProduct(req, res) {
  const product = await Product.findOne({ _id: req.params.id, isActive: true }).populate('categoryId', 'name slug');
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product });
}

export async function createProduct(req, res) {
  const fields = validateProduct(req.body);
  if (fields.error) return res.status(400).json({ message: fields.error });
  if (!await Category.exists({ _id: fields.value.categoryId })) return res.status(400).json({ message: 'Choose an existing category.' });
  const product = await Product.create({ ...fields.value, isActive: fields.value.isActive ?? true, slug: slugify(fields.value.name) });
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const fields = validateProduct(req.body);
  if (fields.error) return res.status(400).json({ message: fields.error });
  if (!await Category.exists({ _id: fields.value.categoryId })) return res.status(400).json({ message: 'Choose an existing category.' });
  const update = { ...fields.value };
  if (update.isActive === undefined) delete update.isActive;
  const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!product) return res.status(404).json({ message: 'Product not found.' });
  res.json({ message: 'Product deleted.' });
}

function parseStrictNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function validateProduct(body = {}) {
  const { name, description = '', price, quantity, image = '', categoryId, isFeatured = false, isActive } = body;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) return { error: 'Product name is required and must be at most 120 characters.' };
  const parsedPrice = parseStrictNumber(price);
  if (!Number.isFinite(parsedPrice) || parsedPrice < 0) return { error: 'Price must be a non-negative number.' };
  const parsedQuantity = parseStrictNumber(quantity);
  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 0) return { error: 'Quantity must be a non-negative whole number.' };
  if (typeof categoryId !== 'string' || !mongoose.isValidObjectId(categoryId)) return { error: 'A valid category is required.' };
  if (typeof description !== 'string' || description.length > 3000 || typeof image !== 'string') return { error: 'Invalid product description or image.' };
  const trimmedImage = image.trim();
  if (trimmedImage && (trimmedImage.length > 2000 || !/^https?:\/\/|^\//i.test(trimmedImage))) {
    return { error: 'Image must be an HTTP/HTTPS URL or a relative path.' };
  }
  return {
    value: {
      name: name.trim(),
      description: description.trim(),
      price: parsedPrice,
      quantity: parsedQuantity,
      image: trimmedImage,
      categoryId,
      isFeatured: Boolean(isFeatured),
      ...(typeof isActive === 'boolean' ? { isActive } : {})
    }
  };
}
