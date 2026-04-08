const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const logger = require('../utils/logger');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

class UploadService {
  constructor() {
    this.allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
    this.uploadDir = path.join(__dirname, '../../uploads');
    this.tempDir = path.join(__dirname, '../../temp');
    
    this.initializeDirectories();
  }

  async initializeDirectories() {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      logger.error('Failed to create upload directories:', error);
    }
  }

  // Multer configuration for memory storage
  getMulterConfig() {
    return multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: this.maxFileSize,
        files: 5 // Maximum 5 files per request
      },
      fileFilter: (req, file, cb) => {
        if (this.allowedImageTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error(`Invalid file type. Allowed types: ${this.allowedImageTypes.join(', ')}`), false);
        }
      }
    });
  }

  // Generate unique filename
  generateFileName(originalName, userId) {
    const timestamp = Date.now();
    const randomString = crypto.randomBytes(8).toString('hex');
    const extension = path.extname(originalName).toLowerCase();
    return `${userId}_${timestamp}_${randomString}${extension}`;
  }

  // Process and optimize image
  async processImage(buffer, options = {}) {
    try {
      const {
        width = 1200,
        height = 1200,
        quality = 85,
        format = 'jpeg'
      } = options;

      let sharpInstance = sharp(buffer);

      // Get image metadata
      const metadata = await sharpInstance.metadata();
      
      // Resize if image is larger than specified dimensions
      if (metadata.width > width || metadata.height > height) {
        sharpInstance = sharpInstance.resize(width, height, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }

      // Convert and compress
      const processedBuffer = await sharpInstance
        .toFormat(format, { quality })
        .toBuffer();

      return {
        buffer: processedBuffer,
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          size: buffer.length,
          processedSize: processedBuffer.length
        }
      };
    } catch (error) {
      logger.error('Image processing failed:', error);
      throw new Error('Failed to process image');
    }
  }

  // Create thumbnail
  async createThumbnail(buffer, size = 300) {
    try {
      const thumbnailBuffer = await sharp(buffer)
        .resize(size, size, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ quality: 80 })
        .toBuffer();

      return thumbnailBuffer;
    } catch (error) {
      logger.error('Thumbnail creation failed:', error);
      throw new Error('Failed to create thumbnail');
    }
  }

  // Upload to Cloudinary
  async uploadToCloudinary(buffer, fileName, folder = 'civic-voice') {
    try {
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'image',
            folder: folder,
            public_id: fileName.split('.')[0],
            transformation: [
              { quality: 'auto:good' },
              { fetch_format: 'auto' }
            ]
          },
          (error, result) => {
            if (error) {
              logger.error('Cloudinary upload failed:', error);
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        uploadStream.end(buffer);
      });
    } catch (error) {
      logger.error('Cloudinary upload error:', error);
      throw new Error('Failed to upload to cloud storage');
    }
  }

  // Save file locally (fallback)
  async saveLocally(buffer, fileName) {
    try {
      const filePath = path.join(this.uploadDir, fileName);
      await fs.writeFile(filePath, buffer);
      return {
        url: `/uploads/${fileName}`,
        path: filePath
      };
    } catch (error) {
      logger.error('Local file save failed:', error);
      throw new Error('Failed to save file locally');
    }
  }

  // Upload single image
  async uploadImage(file, userId, options = {}) {
    try {
      const fileName = this.generateFileName(file.originalname, userId);
      
      // Process image
      const { buffer: processedBuffer, metadata } = await this.processImage(file.buffer, options);
      
      // Create thumbnail
      const thumbnailBuffer = await this.createThumbnail(processedBuffer);
      
      let imageUrl, thumbnailUrl;
      
      // Try Cloudinary first, fallback to local storage
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        try {
          const [imageResult, thumbnailResult] = await Promise.all([
            this.uploadToCloudinary(processedBuffer, fileName, 'civic-voice/images'),
            this.uploadToCloudinary(thumbnailBuffer, `thumb_${fileName}`, 'civic-voice/thumbnails')
          ]);
          
          imageUrl = imageResult.secure_url;
          thumbnailUrl = thumbnailResult.secure_url;
        } catch (cloudinaryError) {
          logger.warn('Cloudinary upload failed, using local storage:', cloudinaryError);
          
          const imageLocal = await this.saveLocally(processedBuffer, fileName);
          const thumbnailLocal = await this.saveLocally(thumbnailBuffer, `thumb_${fileName}`);
          
          imageUrl = imageLocal.url;
          thumbnailUrl = thumbnailLocal.url;
        }
      } else {
        const imageLocal = await this.saveLocally(processedBuffer, fileName);
        const thumbnailLocal = await this.saveLocally(thumbnailBuffer, `thumb_${fileName}`);
        
        imageUrl = imageLocal.url;
        thumbnailUrl = thumbnailLocal.url;
      }

      return {
        url: imageUrl,
        thumbnailUrl: thumbnailUrl,
        fileName: fileName,
        originalName: file.originalname,
        size: processedBuffer.length,
        metadata: metadata
      };
    } catch (error) {
      logger.error('Image upload failed:', error);
      throw error;
    }
  }

  // Upload multiple images
  async uploadImages(files, userId, options = {}) {
    try {
      const uploadPromises = files.map(file => this.uploadImage(file, userId, options));
      const results = await Promise.all(uploadPromises);
      
      logger.info(`Successfully uploaded ${results.length} images for user ${userId}`);
      return results;
    } catch (error) {
      logger.error('Multiple image upload failed:', error);
      throw error;
    }
  }

  // Delete image from Cloudinary
  async deleteFromCloudinary(publicId) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      return result;
    } catch (error) {
      logger.error('Cloudinary delete failed:', error);
      throw error;
    }
  }

  // Delete local file
  async deleteLocal(filePath) {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      logger.error('Local file delete failed:', error);
      throw error;
    }
  }

  // Extract public ID from Cloudinary URL
  extractPublicId(url) {
    if (!url.includes('cloudinary.com')) return null;
    
    const parts = url.split('/');
    const uploadIndex = parts.findIndex(part => part === 'upload');
    if (uploadIndex === -1) return null;
    
    const pathParts = parts.slice(uploadIndex + 2);
    const publicIdWithExtension = pathParts.join('/');
    return publicIdWithExtension.split('.')[0];
  }

  // Delete image
  async deleteImage(imageUrl) {
    try {
      if (imageUrl.includes('cloudinary.com')) {
        const publicId = this.extractPublicId(imageUrl);
        if (publicId) {
          await this.deleteFromCloudinary(publicId);
        }
      } else {
        // Local file
        const fileName = path.basename(imageUrl);
        const filePath = path.join(this.uploadDir, fileName);
        await this.deleteLocal(filePath);
      }
      
      logger.info(`Successfully deleted image: ${imageUrl}`);
    } catch (error) {
      logger.error('Image deletion failed:', error);
      throw error;
    }
  }

  // Validate image file
  validateImage(file) {
    const errors = [];

    if (!file) {
      errors.push('No file provided');
      return errors;
    }

    if (!this.allowedImageTypes.includes(file.mimetype)) {
      errors.push(`Invalid file type. Allowed types: ${this.allowedImageTypes.join(', ')}`);
    }

    if (file.size > this.maxFileSize) {
      errors.push(`File size too large. Maximum size: ${this.maxFileSize / (1024 * 1024)}MB`);
    }

    return errors;
  }

  // Get image info
  async getImageInfo(buffer) {
    try {
      const metadata = await sharp(buffer).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size,
        hasAlpha: metadata.hasAlpha,
        channels: metadata.channels
      };
    } catch (error) {
      logger.error('Failed to get image info:', error);
      throw new Error('Invalid image file');
    }
  }

  // Clean up old temporary files
  async cleanupTempFiles(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    try {
      const files = await fs.readdir(this.tempDir);
      const now = Date.now();

      for (const file of files) {
        const filePath = path.join(this.tempDir, file);
        const stats = await fs.stat(filePath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filePath);
          logger.info(`Cleaned up old temp file: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Temp file cleanup failed:', error);
    }
  }
}

module.exports = new UploadService();
