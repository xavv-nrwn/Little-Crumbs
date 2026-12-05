import { type Request, type Response } from "express";
import pool from "../db/index";
import { uploadToCloudinary } from "../config/cloudinary";

// 1. Ambil Semua Data Produk / Katalog Kue (Customer & Admin)
export async function getProducts(req: Request, res: Response) {
  try {
    let [rows] = await pool.query("SELECT * FROM products ORDER BY id DESC");
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

// 2. Tambah Produk Baru (Khusus Admin)
export async function createProduct(req: Request, res: Response) {
  try {
    let { name, description, price } = req.body ?? {};

    if (!name || !price) {
      return res
        .status(400)
        .json({ message: "Nama dan harga produk wajib diisi" });
    }

    let files = req.files as Express.Multer.File[] | undefined;
    let file = files?.[0];

    let imageUrl: string | null = null;
    if (file) {
      imageUrl = await uploadToCloudinary(
        file.buffer,
        "little_crumbs/products"
      );
    }

    await pool.query(
      "INSERT INTO products (name, description, price, image_url) VALUES (?, ?, ?, ?)",
      [name, description || null, price, imageUrl]
    );

    res.status(201).json({
      message: "Produk berhasil ditambahkan!",
      image_url: imageUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

// 3. Edit Data Produk (Khusus Admin)
export async function updateProduct(req: Request, res: Response) {
  try {
    let { id } = req.params;
    let { name, description, price } = req.body ?? {};

    // Cek apakah produk ada
    let [existing]: any = await pool.query("SELECT * FROM products WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }

    let currentProduct = existing[0];
    let files = req.files as Express.Multer.File[] | undefined;
    let file = files?.[0];

    // Jika Admin mengunggah foto baru, upload ke Cloudinary; jika tidak, pakai foto lama
    let imageUrl = currentProduct.image_url;
    if (file) {
      imageUrl = await uploadToCloudinary(file.buffer, "little_crumbs/products");
    }

    await pool.query(
      "UPDATE products SET name = ?, description = ?, price = ?, image_url = ? WHERE id = ?",
      [
        name || currentProduct.name,
        description !== undefined ? description : currentProduct.description,
        price || currentProduct.price,
        imageUrl,
        id,
      ]
    );

    res.status(200).json({
      message: "Produk berhasil diperbarui!",
      image_url: imageUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}

// 4. Hapus Produk (Khusus Admin)
export async function deleteProduct(req: Request, res: Response) {
  try {
    let { id } = req.params;

    let [result]: any = await pool.query("DELETE FROM products WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Produk tidak ditemukan" });
    }

    res.status(200).json({ message: "Produk berhasil dihapus!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
}