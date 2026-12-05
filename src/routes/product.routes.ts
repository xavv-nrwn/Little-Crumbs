import { Router } from "express";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/product_controller";
import { verifyToken } from "../middleware/auth";
import { isAdmin } from "../middleware/isAdmin";
import multer from "multer";

let upload = multer({ storage: multer.memoryStorage() });
let router = Router();

// Publik / Customer & Admin
router.get("/", getProducts);

// Khusus Admin
router.post("/", verifyToken, isAdmin, upload.any(), createProduct);
router.put("/:id", verifyToken, isAdmin, upload.any(), updateProduct);
router.delete("/:id", verifyToken, isAdmin, deleteProduct);

export default router;