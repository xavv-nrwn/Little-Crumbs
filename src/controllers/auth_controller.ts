import { type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db/index';
import { uploadToCloudinary } from '../config/cloudinary';

// 1. Register User Baru
export async function register(req: Request, res: Response) {
  try {
    let { username, email, password } = req.body ?? {};

    if (!username || !email || !password) {
      return res
        .status(400)
        .json({ message: 'username, email, dan password wajib diisi' });
    }

    // Foto profil bersifat opsional
    let files = req.files as Express.Multer.File[] | undefined;
    let file = files?.[0];

    let profileImage: string | null = null;
    if (file) {
      profileImage = await uploadToCloudinary(file.buffer, 'little_crumbs/profiles');
    }

    let hashed = await bcrypt.hash(password, 10);

    await pool.query(
      'INSERT INTO users (username, email, password, profile_image) VALUES (?, ?, ?, ?)',
      [username, email, hashed, profileImage]
    );

    res.status(201).json({
      message: 'Register berhasil!',
      profile_image: profileImage,
    });
  } catch (error: any) {
    // Cek jika email sudah terdaftar (duplikat)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}

// 2. Login User
export async function login(req: Request, res: Response) {
  try {
    let { email, password } = req.body ?? {};

    if (!email || !password) {
      return res.status(400).json({ message: 'email dan password wajib diisi' });
    }

    let [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    let user = (rows as any[])[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    let secret = process.env.JWT_SECRET || 'little_crumbs_secret';
    let token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: 'Login berhasil!',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile_image: user.profile_image,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}