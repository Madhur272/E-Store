import cloudinary from '../config/cloudinary.js';

/**
 * Streams an in-memory file buffer from Multer directly to Cloudinary.
 * @param {Buffer} fileBuffer - The buffer from req.file.buffer
 * @param {string} folder - Cloudinary target folder
 * @returns {Promise<{ imageUrl: string, publicId: string }>}
 */
export const uploadImageToCloudinary = (fileBuffer, folder = 'shop_products') => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        transformation: [
          { width: 1000, crop: 'limit' },
          { fetch_format: 'webp', quality: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(fileBuffer);
  });
};

/**
 * Deletes an image from Cloudinary by its public_id.
 * @param {string} publicId
 */
export const deleteImageFromCloudinary = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(`Cloudinary deletion failed for ${publicId}:`, error.message);
  }
};