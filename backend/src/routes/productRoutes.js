import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import * as controller from '../controllers/productController.js';
import { requireManager } from '../middleware/auth.js';
import { asyncRoute } from '../middleware/errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.png';
    cb(null, `product-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/i.test(file.mimetype)) return cb(null, true);
    cb(Object.assign(new Error('Only JPEG, PNG, WebP, or GIF images are allowed.'), { status: 400 }));
  }
});

const router = Router();
router.get('/', asyncRoute(controller.listProducts));
router.get('/:id', asyncRoute(controller.getProduct));
router.post('/upload', requireManager, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an image file to upload.' });
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.status(201).json({ imageUrl: `${baseUrl}/uploads/${req.file.filename}` });
});
router.post('/', requireManager, asyncRoute(controller.createProduct));
router.put('/:id', requireManager, asyncRoute(controller.updateProduct));
router.delete('/:id', requireManager, asyncRoute(controller.deleteProduct));
export default router;
