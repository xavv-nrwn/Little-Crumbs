import { Router } from 'express';
import { register, login } from '../controllers/auth_controller';
import multer from 'multer';

let upload = multer({ storage: multer.memoryStorage() });
let router = Router();

router.post('/register', upload.any(), register);
router.post('/login', login);

export default router;