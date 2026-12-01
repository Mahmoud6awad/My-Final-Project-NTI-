import Settings from '../models/Settings.js';

const defaults = () => ({
  storeName: process.env.STORE_NAME || 'Nova Store',
  storePhone: process.env.STORE_PHONE || '+201152889375',
  deliveryFee: Number(process.env.DEFAULT_DELIVERY_FEE || 0),
  deliveryTime: process.env.DELIVERY_TIME || 'Confirmed by phone',
  deliveryAreas: process.env.DELIVERY_AREAS || 'Contact us to confirm delivery availability',
  lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD || 5)
});

export async function getPublicSettings(_req, res) {
  const settings = await Settings.findOne().lean();
  res.json({ settings: settings || defaults() });
}

export async function getSettings(_req, res) {
  const settings = await Settings.findOne().lean();
  res.json({ settings: settings || defaults() });
}

function parseStrictNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

export async function updateSettings(req, res) {
  const values = req.body ?? {};
  const storeName = typeof values.storeName === 'string' ? values.storeName.trim() : '';
  const storePhone = typeof values.storePhone === 'string' ? values.storePhone.trim() : '';
  const deliveryTime = typeof values.deliveryTime === 'string' ? values.deliveryTime.trim() : '';
  const deliveryAreas = typeof values.deliveryAreas === 'string' ? values.deliveryAreas.trim() : '';
  const deliveryFee = parseStrictNumber(values.deliveryFee);
  const lowStockThreshold = parseStrictNumber(values.lowStockThreshold);

  if (!storeName || storeName.length > 100) {
    return res.status(400).json({ message: 'Store name is required and must be at most 100 characters.' });
  }
  if (!storePhone || storePhone.length > 30) {
    return res.status(400).json({ message: 'Store phone is required and must be at most 30 characters.' });
  }
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    return res.status(400).json({ message: 'Delivery fee must be a non-negative number.' });
  }
  if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
    return res.status(400).json({ message: 'Low stock threshold must be a non-negative whole number.' });
  }
  if (deliveryTime.length > 120 || deliveryAreas.length > 500) {
    return res.status(400).json({ message: 'Delivery details exceed the maximum allowed length.' });
  }

  const settings = await Settings.findOneAndUpdate({}, {
    storeName,
    storePhone,
    deliveryFee,
    deliveryTime: deliveryTime || 'Confirmed by phone',
    deliveryAreas: deliveryAreas || 'Contact us to confirm delivery availability',
    lowStockThreshold
  }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
  res.json({ settings });
}
