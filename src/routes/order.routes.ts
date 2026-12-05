import { Router } from 'express';
import {
  createOrder,
  getOrdersByUser,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
} from '../controllers/order_controller';
import { verifyToken } from '../middleware/auth';
import { isAdmin } from '../middleware/isAdmin';
import multer from 'multer';

let upload = multer({ storage: multer.memoryStorage() });
let router = Router();

// Customer & Admin (Wajib Login)
router.post('/', verifyToken, upload.any(), createOrder);
router.get('/user/:userId', verifyToken, getOrdersByUser);
router.delete('/:id', verifyToken, deleteOrder);

// Khusus Admin
router.get('/', verifyToken, isAdmin, getAllOrders);
router.put('/:id/status', verifyToken, isAdmin, updateOrderStatus);

export default router;