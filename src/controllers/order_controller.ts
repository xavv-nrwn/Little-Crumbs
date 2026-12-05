import { type Request, type Response } from 'express';
import pool from '../db/index';
import { uploadToCloudinary } from '../config/cloudinary';

// 1. Buat Pesanan Baru / Custom Request (Katalog maupun PO Bebas Desain)
export async function createOrder(req: Request, res: Response) {
  try {
    let {
      user_id,
      product_id,
      product_name,
      custom_note,
      delivery_method,
      delivery_address,
    } = req.body ?? {};

    if (!user_id || !product_name || !delivery_method) {
      return res.status(400).json({ message: 'Data pesanan tidak lengkap' });
    }

    // Ambil foto referensi custom dari user (jika ada)
    let files = req.files as Express.Multer.File[] | undefined;
    let file = files?.[0];

    let refImage: string | null = null;
    if (file) {
      refImage = await uploadToCloudinary(file.buffer, 'little_crumbs/orders');
    }

    // Pastikan product_id valid atau null (jika PO bebas desain)
    let parsedProductId =
      product_id && product_id !== 'null' && product_id !== ''
        ? Number(product_id)
        : null;

    await pool.query(
      'INSERT INTO orders (user_id, product_id, product_name, custom_note, reference_image, delivery_method, delivery_address, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        user_id,
        parsedProductId,
        product_name,
        custom_note || null,
        refImage,
        delivery_method,
        delivery_address || '-',
        'Pending',
      ]
    );

    res.status(201).json({
      message: 'Pre-order berhasil dibuat!',
      reference_image: refImage,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}

// 2. Ambil Riwayat Pesanan Berdasarkan User ID (Customer)
export async function getOrdersByUser(req: Request, res: Response) {
  try {
    let { userId } = req.params;

    let [rows] = await pool.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
      [userId]
    );
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}

// 3. Ambil Semua Pesanan Masuk Beserta Info Pemesan (Khusus Admin)
export async function getAllOrders(req: Request, res: Response) {
  try {
    let [rows] = await pool.query(`
      SELECT 
        orders.*, 
        users.username AS customer_name, 
        users.email AS customer_email 
      FROM orders 
      JOIN users ON orders.user_id = users.id 
      ORDER BY orders.id DESC
    `);
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}

// 4. Ubah Status Pesanan (Khusus Admin)
export async function updateOrderStatus(req: Request, res: Response) {
  try {
    let { id } = req.params;
    let { status } = req.body ?? {};

    if (!status) {
      return res.status(400).json({ message: 'Status pesanan wajib diisi' });
    }

    let [result]: any = await pool.query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    res.status(200).json({ message: `Status pesanan berhasil diubah menjadi ${status}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}

// 5. Hapus / Batalkan Pesanan (Customer jika masih Pending, Admin bebas hapus)
export async function deleteOrder(req: Request, res: Response) {
  try {
    let { id } = req.params;
    let user = (req as any).user; // Diambil dari middleware verifyToken

    let [existing]: any = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    let order = existing[0];

    // Jika bukan admin, validasi kepemilikan & status Pending
    if (user?.role !== 'admin') {
      if (order.user_id !== user?.id) {
        return res.status(403).json({ message: 'Tidak memiliki akses menghapus pesanan ini' });
      }
      if (order.status !== 'Pending') {
        return res.status(400).json({
          message: 'Pesanan yang sudah diproses admin tidak dapat dibatalkan',
        });
      }
    }

    await pool.query('DELETE FROM orders WHERE id = ?', [id]);

    res.status(200).json({ message: 'Riwayat pesanan berhasil dihapus!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
}