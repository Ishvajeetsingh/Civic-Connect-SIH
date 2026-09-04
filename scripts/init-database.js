#!/usr/bin/env node

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../backend/.env') });

// Color codes for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function initializeCivicVoiceDatabase() {
  log('\n🚀 Initializing CivicVoice Database...', 'cyan');
  
  try {
    // Determine database name based on environment - use existing CivicVoice database
    const dbName = process.env.NODE_ENV === 'test' ? 'CivicVoiceTest' : 'CivicVoice';
    const mongoUri = process.env.MONGO_URI + dbName;
    
    // Connect to MongoDB
    log('\n🔌 Connecting to MongoDB...', 'blue');
    log(`📍 URI: ${mongoUri}`, 'yellow');
    
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      dbName: dbName
    });

    log(`✅ Connected to MongoDB: ${conn.connection.host}:${conn.connection.port}`, 'green');
    log(`📊 Database: ${conn.connection.name}`, 'green');

    // Import models
    log('\n📦 Loading Models...', 'blue');
    const { default: User } = await import('../backend/src/models/User.js');
    const { default: Report } = await import('../backend/src/models/Report.js');
    const { default: Community } = await import('../backend/src/models/Community.js');
    const { default: Message } = await import('../backend/src/models/Message.js');
    
    log('✅ User model loaded', 'green');
    log('✅ Report model loaded', 'green');
    log('✅ Community model loaded', 'green');
    log('✅ Message model loaded', 'green');

    // Create collections and indexes
    log('\n🏗️ Creating Collections and Indexes...', 'blue');
    const db = mongoose.connection.db;

    // Users collection
    log('Creating users collection indexes...', 'yellow');
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ phone: 1 }, { sparse: true });
    await db.collection('users').createIndex({ 'location.city': 1, 'location.state': 1 });
    await db.collection('users').createIndex({ isActive: 1 });
    await db.collection('users').createIndex({ createdAt: -1 });
    log('✅ Users indexes created', 'green');

    // Reports collection
    log('Creating reports collection indexes...', 'yellow');
    await db.collection('reports').createIndex({ 'location.coordinates': '2dsphere' });
    await db.collection('reports').createIndex({ status: 1 });
    await db.collection('reports').createIndex({ category: 1 });
    await db.collection('reports').createIndex({ reportedBy: 1 });
    await db.collection('reports').createIndex({ createdAt: -1 });
    await db.collection('reports').createIndex({ 'location.city': 1, 'location.state': 1 });
    log('✅ Reports indexes created', 'green');

    // Communities collection
    log('Creating communities collection indexes...', 'yellow');
    await db.collection('communities').createIndex({ 'location.city': 1, 'location.state': 1 });
    await db.collection('communities').createIndex({ createdBy: 1 });
    await db.collection('communities').createIndex({ isActive: 1 });
    await db.collection('communities').createIndex({ createdAt: -1 });
    log('✅ Communities indexes created', 'green');

    // Messages collection
    log('Creating messages collection indexes...', 'yellow');
    await db.collection('messages').createIndex({ chatId: 1, createdAt: -1 });
    await db.collection('messages').createIndex({ sender: 1 });
    await db.collection('messages').createIndex({ createdAt: -1 });
    log('✅ Messages indexes created', 'green');

    // Create sample data (optional)
    log('\n📝 Creating Sample Data...', 'blue');
    
    // Check if admin user exists
    const adminExists = await User.findOne({ email: 'admin@civicvoice.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      const adminUser = new User({
        name: 'CivicVoice Admin',
        email: 'admin@civicvoice.com',
        password: hashedPassword,
        role: 'admin',
        isVerified: true,
        isActive: true,
        location: {
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India'
        }
      });
      
      await adminUser.save();
      log('✅ Admin user created (admin@civicvoice.com / admin123)', 'green');
    } else {
      log('ℹ️ Admin user already exists', 'yellow');
    }

    // List all collections
    log('\n📁 Database Collections:', 'blue');
    const collections = await db.listCollections().toArray();
    collections.forEach(col => {
      log(`  - ${col.name}`, 'yellow');
    });

    // Show database stats
    log('\n📊 Database Statistics:', 'blue');
    const stats = await db.stats();
    log(`Collections: ${stats.collections}`, 'yellow');
    log(`Objects: ${stats.objects}`, 'yellow');
    log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`, 'yellow');

    await mongoose.connection.close();
    log('\n✅ CivicVoice Database initialized successfully!', 'green');
    log('\n🎉 Ready to start the application!', 'cyan');
    
    return true;

  } catch (error) {
    log(`\n❌ Database initialization failed: ${error.message}`, 'red');
    
    if (error.code === 11000) {
      log('💡 Duplicate key error - some data may already exist', 'yellow');
    }
    
    return false;
  }
}

// Run the initialization
initializeCivicVoiceDatabase()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    log(`❌ Unexpected error: ${error.message}`, 'red');
    process.exit(1);
  });
