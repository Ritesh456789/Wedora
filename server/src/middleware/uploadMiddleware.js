const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const uploadDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new ApiError(400, 'Only JPEG, PNG, and WEBP image files are allowed'));
  }
  cb(null, true);
};

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE },
});

const uploadBufferToStorage = async (file, folder = 'wedora') => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'No image file provided');
  }

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error) {
            return reject(new ApiError(502, 'Cloudinary image upload failed'));
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  // Local development fallback
  const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg';
  const filename = `${folder.replace(/[^a-zA-Z0-9_-]/g, '_')}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: `local:${filename}`,
  };
};

const deleteFromStorage = async (publicId) => {
  if (!publicId) return;
  if (publicId.startsWith('local:')) {
    const filename = publicId.replace('local:', '');
    const fullPath = path.join(uploadDir, path.basename(filename));
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath).catch(() => {});
    }
    return;
  }
  if (isCloudinaryConfigured) {
    await cloudinary.uploader.destroy(publicId).catch(() => {});
  }
};

module.exports = {
  uploadImage,
  uploadBufferToStorage,
  deleteFromStorage,
};
