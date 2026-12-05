import { v2 as cloudinary } from 'cloudinary';

export const uploadToCloudinary = (buffer: Buffer, folder: string): Promise<string> => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  return new Promise((resolve, reject) => {
    let stream = cloudinary.uploader.upload_stream(
      { folder: folder },
      (error, result) => {
        if (error) {
          console.error('CLOUDINARY UPLOAD ERROR:', error);
          return reject(error);
        }
        resolve(result!.secure_url);
      }
    );
    stream.end(buffer);
  });
};