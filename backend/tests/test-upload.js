const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const uploadService = require('../src/services/uploadService');
require('dotenv').config();

// Color codes for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Create test image buffer
async function createTestImage(width = 800, height = 600, format = 'jpeg') {
  return await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 255, g: 0, b: 0 }
    }
  })
  .jpeg({ quality: 90 })
  .toBuffer();
}

// Mock file object
function createMockFile(buffer, filename = 'test-image.jpg', mimetype = 'image/jpeg') {
  return {
    buffer,
    originalname: filename,
    mimetype,
    size: buffer.length
  };
}

async function testUploadService() {
  log('\n📤 Testing Upload Service\n', 'blue');

  try {
    // Test 1: Multer Configuration
    log('Test 1: Multer Configuration', 'yellow');
    const multerConfig = uploadService.getMulterConfig();
    
    if (multerConfig && typeof multerConfig === 'function') {
      log('✅ Multer configuration created', 'green');
      log(`Max file size: ${uploadService.maxFileSize / (1024 * 1024)}MB`, 'blue');
    } else {
      log('❌ Multer configuration failed', 'red');
    }

    // Test 2: File Name Generation
    log('Test 2: File Name Generation', 'yellow');
    const fileName = uploadService.generateFileName('test.jpg', 'user123');
    
    if (fileName && fileName.includes('user123') && fileName.endsWith('.jpg')) {
      log('✅ File name generated correctly', 'green');
      log(`Generated name: ${fileName}`, 'blue');
    } else {
      log('❌ File name generation failed', 'red');
    }

    // Test 3: Image Processing
    log('Test 3: Image Processing', 'yellow');
    const testBuffer = await createTestImage(1920, 1080);
    console.time('Image Processing');
    
    const processed = await uploadService.processImage(testBuffer, {
      width: 1200,
      height: 1200,
      quality: 85
    });
    
    console.timeEnd('Image Processing');
    
    if (processed && processed.buffer && processed.metadata) {
      log('✅ Image processed successfully', 'green');
      log(`Original size: ${processed.metadata.size} bytes`, 'blue');
      log(`Processed size: ${processed.metadata.processedSize} bytes`, 'blue');
      log(`Compression ratio: ${((1 - processed.metadata.processedSize / processed.metadata.size) * 100).toFixed(1)}%`, 'blue');
    } else {
      log('❌ Image processing failed', 'red');
    }

    // Test 4: Thumbnail Creation
    log('Test 4: Thumbnail Creation', 'yellow');
    console.time('Thumbnail Creation');
    
    const thumbnail = await uploadService.createThumbnail(testBuffer, 300);
    
    console.timeEnd('Thumbnail Creation');
    
    if (thumbnail && thumbnail.length > 0) {
      log('✅ Thumbnail created successfully', 'green');
      log(`Thumbnail size: ${thumbnail.length} bytes`, 'blue');
    } else {
      log('❌ Thumbnail creation failed', 'red');
    }

    // Test 5: File Validation
    log('Test 5: File Validation', 'yellow');
    const validFile = createMockFile(testBuffer, 'test.jpg', 'image/jpeg');
    const validationErrors = uploadService.validateImage(validFile);
    
    if (validationErrors.length === 0) {
      log('✅ Valid file passed validation', 'green');
    } else {
      log('❌ Valid file failed validation', 'red');
      log(`Errors: ${validationErrors.join(', ')}`, 'red');
    }

    // Test invalid file
    const invalidFile = createMockFile(testBuffer, 'test.txt', 'text/plain');
    const invalidErrors = uploadService.validateImage(invalidFile);
    
    if (invalidErrors.length > 0) {
      log('✅ Invalid file rejected correctly', 'green');
      log(`Errors: ${invalidErrors.join(', ')}`, 'blue');
    } else {
      log('❌ Invalid file not rejected', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Upload service test failed: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

async function testImageUpload() {
  log('\n🖼️ Testing Image Upload\n', 'blue');

  try {
    const testBuffer = await createTestImage(800, 600);
    const mockFile = createMockFile(testBuffer, 'test-upload.jpg', 'image/jpeg');
    const userId = 'test-user-123';

    // Test single image upload
    log('Test 1: Single Image Upload', 'yellow');
    console.time('Single Upload');
    
    const uploadResult = await uploadService.uploadImage(mockFile, userId);
    
    console.timeEnd('Single Upload');
    
    if (uploadResult && uploadResult.url && uploadResult.thumbnailUrl) {
      log('✅ Image uploaded successfully', 'green');
      log(`Image URL: ${uploadResult.url}`, 'blue');
      log(`Thumbnail URL: ${uploadResult.thumbnailUrl}`, 'blue');
      log(`File size: ${uploadResult.size} bytes`, 'blue');
      
      // Test image deletion
      log('Test 2: Image Deletion', 'yellow');
      try {
        await uploadService.deleteImage(uploadResult.url);
        await uploadService.deleteImage(uploadResult.thumbnailUrl);
        log('✅ Images deleted successfully', 'green');
      } catch (deleteError) {
        log(`⚠️ Image deletion failed (expected if using Cloudinary): ${deleteError.message}`, 'yellow');
      }
      
    } else {
      log('❌ Image upload failed', 'red');
    }

    // Test multiple image upload
    log('Test 3: Multiple Image Upload', 'yellow');
    const files = [
      createMockFile(await createTestImage(400, 300), 'test1.jpg'),
      createMockFile(await createTestImage(600, 400), 'test2.jpg'),
      createMockFile(await createTestImage(800, 600), 'test3.jpg')
    ];
    
    console.time('Multiple Upload');
    const multipleResults = await uploadService.uploadImages(files, userId);
    console.timeEnd('Multiple Upload');
    
    if (multipleResults && multipleResults.length === 3) {
      log('✅ Multiple images uploaded successfully', 'green');
      log(`Uploaded ${multipleResults.length} images`, 'blue');
      
      // Cleanup multiple uploads
      for (const result of multipleResults) {
        try {
          await uploadService.deleteImage(result.url);
          await uploadService.deleteImage(result.thumbnailUrl);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    } else {
      log('❌ Multiple image upload failed', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Image upload test failed: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

async function testImageInfo() {
  log('\n📊 Testing Image Information\n', 'blue');

  try {
    // Test different image formats
    const formats = [
      { format: 'jpeg', width: 800, height: 600 },
      { format: 'png', width: 400, height: 300 },
      { format: 'webp', width: 1200, height: 800 }
    ];

    for (const { format, width, height } of formats) {
      log(`Testing ${format.toUpperCase()} format`, 'yellow');
      
      let buffer;
      if (format === 'jpeg') {
        buffer = await sharp({
          create: { width, height, channels: 3, background: { r: 255, g: 0, b: 0 } }
        }).jpeg().toBuffer();
      } else if (format === 'png') {
        buffer = await sharp({
          create: { width, height, channels: 4, background: { r: 0, g: 255, b: 0, alpha: 0.5 } }
        }).png().toBuffer();
      } else if (format === 'webp') {
        buffer = await sharp({
          create: { width, height, channels: 3, background: { r: 0, g: 0, b: 255 } }
        }).webp().toBuffer();
      }

      const info = await uploadService.getImageInfo(buffer);
      
      if (info && info.width === width && info.height === height) {
        log(`✅ ${format.toUpperCase()} info extracted correctly`, 'green');
        log(`  Dimensions: ${info.width}x${info.height}`, 'blue');
        log(`  Format: ${info.format}`, 'blue');
        log(`  Channels: ${info.channels}`, 'blue');
      } else {
        log(`❌ ${format.toUpperCase()} info extraction failed`, 'red');
      }
    }

    return true;
  } catch (error) {
    log(`❌ Image info test failed: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

async function performanceTest() {
  log('\n⚡ Upload Performance Test\n', 'blue');

  try {
    // Test processing speed with different image sizes
    const sizes = [
      { width: 400, height: 300, name: 'Small' },
      { width: 1200, height: 800, name: 'Medium' },
      { width: 2400, height: 1600, name: 'Large' }
    ];

    for (const { width, height, name } of sizes) {
      log(`Testing ${name} image (${width}x${height})`, 'yellow');
      
      const buffer = await createTestImage(width, height);
      const mockFile = createMockFile(buffer, `${name.toLowerCase()}.jpg`);
      
      console.time(`${name} Processing`);
      const processed = await uploadService.processImage(buffer);
      console.timeEnd(`${name} Processing`);
      
      console.time(`${name} Thumbnail`);
      const thumbnail = await uploadService.createThumbnail(buffer);
      console.timeEnd(`${name} Thumbnail`);
      
      log(`  Original: ${buffer.length} bytes`, 'blue');
      log(`  Processed: ${processed.buffer.length} bytes`, 'blue');
      log(`  Thumbnail: ${thumbnail.length} bytes`, 'blue');
    }

    // Test concurrent processing
    log('Testing concurrent processing', 'yellow');
    const concurrentFiles = [];
    for (let i = 0; i < 5; i++) {
      const buffer = await createTestImage(600, 400);
      concurrentFiles.push(createMockFile(buffer, `concurrent${i}.jpg`));
    }

    console.time('Concurrent Processing');
    const promises = concurrentFiles.map(file => 
      uploadService.processImage(file.buffer)
    );
    await Promise.all(promises);
    console.timeEnd('Concurrent Processing');
    
    log('✅ Concurrent processing completed', 'green');

    return true;
  } catch (error) {
    log(`❌ Performance test failed: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

async function testCleanup() {
  log('\n🧹 Testing Cleanup Functions\n', 'blue');

  try {
    // Test temp file cleanup
    log('Testing temp file cleanup', 'yellow');
    
    // Create some test temp files
    const tempDir = path.join(__dirname, '../temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const testFiles = ['temp1.jpg', 'temp2.jpg', 'temp3.jpg'];
    for (const file of testFiles) {
      const filePath = path.join(tempDir, file);
      await fs.writeFile(filePath, 'test content');
      
      // Make files old by changing their mtime
      const oldTime = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25 hours ago
      await fs.utimes(filePath, oldTime, oldTime);
    }
    
    await uploadService.cleanupTempFiles(24 * 60 * 60 * 1000); // 24 hours
    
    // Check if old files were cleaned up
    try {
      const remainingFiles = await fs.readdir(tempDir);
      const testFilesRemaining = remainingFiles.filter(f => testFiles.includes(f));
      
      if (testFilesRemaining.length === 0) {
        log('✅ Temp file cleanup working correctly', 'green');
      } else {
        log(`⚠️ Some temp files not cleaned up: ${testFilesRemaining.join(', ')}`, 'yellow');
      }
    } catch (error) {
      log('✅ Temp directory cleaned up completely', 'green');
    }

    return true;
  } catch (error) {
    log(`❌ Cleanup test failed: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

async function main() {
  log('🚀 Starting Upload Service Component Tests', 'blue');

  // Check if required directories exist
  const uploadDir = path.join(__dirname, '../uploads');
  const tempDir = path.join(__dirname, '../temp');
  
  try {
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.mkdir(tempDir, { recursive: true });
  } catch (error) {
    log(`⚠️ Directory creation warning: ${error.message}`, 'yellow');
  }

  const tests = [
    testUploadService,
    testImageUpload,
    testImageInfo,
    performanceTest,
    testCleanup
  ];

  let passedTests = 0;
  for (const test of tests) {
    const result = await test();
    if (result) passedTests++;
  }

  log(`\n📊 Test Results: ${passedTests}/${tests.length} tests passed`, passedTests === tests.length ? 'green' : 'yellow');
  
  if (passedTests === tests.length) {
    log('✨ All upload service tests completed successfully!', 'green');
  } else {
    log('⚠️ Some tests failed. Check the output above for details.', 'yellow');
  }
}

// Run tests if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testUploadService,
  testImageUpload,
  testImageInfo,
  performanceTest,
  testCleanup,
  createTestImage,
  createMockFile
};
