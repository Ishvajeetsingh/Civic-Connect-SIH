#!/usr/bin/env node

import mongoose from 'mongoose';
import dotenv from 'dotenv';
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

async function testDatabaseConnection() {
  log('\n🔍 Testing CivicVoice Database Connection...', 'cyan');
  
  try {
    // Determine database name based on environment - use existing CivicVoice database
    const dbName = process.env.NODE_ENV === 'test' ? 'CivicVoiceTest' : 'CivicVoice';
    const mongoUri = process.env.MONGO_URI + dbName;
    
    log('\n📋 Connection Details:', 'blue');
    log(`Environment: ${process.env.NODE_ENV || 'development'}`, 'yellow');
    log(`Database Name: ${dbName}`, 'yellow');
    log(`MongoDB URI: ${mongoUri}`, 'yellow');
    
    // Test connection
    log('\n🔌 Attempting to connect...', 'blue');
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      dbName: dbName
    });

    log('✅ Connection successful!', 'green');
    log(`Host: ${conn.connection.host}`, 'green');
    log(`Port: ${conn.connection.port}`, 'green');
    log(`Database: ${conn.connection.name}`, 'green');
    log(`Ready State: ${conn.connection.readyState}`, 'green');

    // Test database operations
    log('\n🧪 Testing Database Operations...', 'blue');
    
    const db = mongoose.connection.db;
    
    // List existing collections
    const collections = await db.listCollections().toArray();
    log(`Collections found: ${collections.length}`, 'yellow');
    collections.forEach(col => {
      log(`  - ${col.name}`, 'yellow');
    });

    // Test database stats
    const stats = await db.stats();
    log('\n📊 Database Statistics:', 'blue');
    log(`Collections: ${stats.collections}`, 'yellow');
    log(`Objects: ${stats.objects}`, 'yellow');
    log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`, 'yellow');
    log(`Storage Size: ${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`, 'yellow');

    // Test write operation
    log('\n✍️ Testing Write Operation...', 'blue');
    const testCollection = db.collection('connection_test');
    const testDoc = {
      timestamp: new Date(),
      test: 'CivicVoice Database Connection Test',
      environment: process.env.NODE_ENV || 'development'
    };
    
    const insertResult = await testCollection.insertOne(testDoc);
    log(`✅ Test document inserted with ID: ${insertResult.insertedId}`, 'green');
    
    // Test read operation
    const readResult = await testCollection.findOne({ _id: insertResult.insertedId });
    log(`✅ Test document read successfully`, 'green');
    
    // Clean up test document
    await testCollection.deleteOne({ _id: insertResult.insertedId });
    log(`🧹 Test document cleaned up`, 'yellow');

    await mongoose.connection.close();
    log('\n✅ Database connection test completed successfully!', 'green');
    log('🎉 Your CivicVoice database is ready to use!', 'cyan');
    
    return true;

  } catch (error) {
    log(`\n❌ Database connection test failed: ${error.message}`, 'red');
    
    if (error.name === 'MongoServerSelectionError') {
      log('\n💡 Troubleshooting Tips:', 'yellow');
      log('1. Make sure MongoDB is running on your system', 'yellow');
      log('2. Check if MongoDB is listening on localhost:27017', 'yellow');
      log('3. Verify your MongoDB installation', 'yellow');
      log('4. Try running: mongosh --host localhost --port 27017', 'yellow');
    }
    
    return false;
  }
}

// Run the test
testDatabaseConnection()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    log(`❌ Unexpected error: ${error.message}`, 'red');
    process.exit(1);
  });
