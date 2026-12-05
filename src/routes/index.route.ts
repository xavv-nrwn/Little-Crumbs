import { Router } from 'express';
import { createOrder, getOrdersByUser } from '../controllers/order_controller';
import multer from 'multer';

let upload = multer({ storage: multer.memoryStorage() });
let router = Router();

router.post('/', upload.array('reference_image', 1), createOrder);
router.get('/user/:userId', getOrdersByUser);

export default router;