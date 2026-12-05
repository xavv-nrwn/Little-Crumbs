import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
  };
}

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction) {
  let authHeader = req.headers.authorization;
  let token = authHeader && authHeader.split(' ')[1]; // Ambil token setelah kata "Bearer"

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak, token tidak ditemukan' });
  }

  try {
    let secret = process.env.JWT_SECRET || 'little_crumbs_secret';
    let decoded = jwt.verify(token, secret) as { id: number; email: string; role: string };
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Token tidak valid atau sudah kadaluarsa' });
  }
}