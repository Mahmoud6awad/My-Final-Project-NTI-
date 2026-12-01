import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Settings from '../models/Settings.js';

export async function getStats(_req, res) {
  const threshold = Number((await Settings.findOne())?.lowStockThreshold ?? process.env.LOW_STOCK_THRESHOLD ?? 5);
  const [
    products,
    categories,
    totalOrders,
    pendingOrders,
    confirmedOrders,
    preparingOrders,
    outForDeliveryOrders,
    deliveredOrders,
    cancelledOrders,
    lowStock,
    lowStockProducts,
    recentOrders,
    salesAggregation
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Category.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({ status: 'Pending Confirmation' }),
    Order.countDocuments({ status: 'Confirmed' }),
    Order.countDocuments({ status: 'Preparing' }),
    Order.countDocuments({ status: 'Out for Delivery' }),
    Order.countDocuments({ status: 'Delivered' }),
    Order.countDocuments({ status: 'Cancelled' }),
    Product.countDocuments({ isActive: true, quantity: { $lte: threshold } }),
    Product.find({ isActive: true, quantity: { $lte: threshold } })
      .sort({ quantity: 1 })
      .limit(10)
      .select('name quantity price image'),
    Order.find().sort({ createdAt: -1 }).limit(8),
    Order.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalSales: { $sum: '$total' } } }
    ])
  ]);
  const totalSales = Math.round(((salesAggregation[0]?.totalSales ?? 0) + Number.EPSILON) * 100) / 100;
  res.json({
    stats: {
      products,
      categories,
      totalOrders,
      pendingOrders,
      confirmedOrders,
      preparingOrders,
      outForDeliveryOrders,
      deliveredOrders,
      cancelledOrders,
      lowStock,
      lowStockThreshold: threshold,
      lowStockProducts,
      totalSales,
      recentOrders
    }
  });
}
