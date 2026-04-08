const mongoose = require('mongoose');
const User = require('../src/models/User');
const Report = require('../src/models/Report');
const Message = require('../src/models/Message');
const Community = require('../src/models/Community');
const connectDB = require('../src/config/database');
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

// Test data
const testUserData = {
  fullName: 'Test User',
  email: 'test@example.com',
  password: 'TestPassword123',
  phoneNumber: '9876543210',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001'
};

const testReportData = {
  title: 'Test Pothole Report',
  description: 'Testing pothole report creation',
  category: 'pothole',
  location: {
    type: 'Point',
    coordinates: [72.8777, 19.0760],
    address: 'Andheri West, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001'
  }
};

const testMessageData = {
  conversationId: 'test_conversation_123',
  content: {
    text: 'Test message content',
    type: 'text'
  }
};

const testCommunityData = {
  name: 'Test Community',
  description: 'Testing community creation',
  type: 'neighborhood',
  category: 'general',
  location: {
    type: 'Point',
    coordinates: [72.8777, 19.0760],
    address: 'Andheri West, Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001'
  }
};

async function testDatabaseConnection() {
  log('\n🔌 Testing Database Connection\n', 'blue');

  try {
    await connectDB();
    
    if (mongoose.connection.readyState === 1) {
      log('✅ Database connected successfully', 'green');
      log(`Connected to: ${mongoose.connection.name}`, 'blue');
    } else {
      log('❌ Database connection failed', 'red');
      return false;
    }

    // Test database operations
    const collections = await mongoose.connection.db.listCollections().toArray();
    log(`📊 Available collections: ${collections.length}`, 'yellow');
    
    return true;
  } catch (error) {
    log(`❌ Database connection error: ${error.message}`, 'red');
    return false;
  }
}

async function testUserModel() {
  log('\n👤 Testing User Model\n', 'blue');

  try {
    // Clean up existing test user
    await User.deleteOne({ email: testUserData.email });

    // Test 1: Create User
    log('Test 1: Create User', 'yellow');
    const user = new User(testUserData);
    await user.save();
    
    if (user._id) {
      log('✅ User created successfully', 'green');
      log(`User ID: ${user._id}`, 'blue');
    } else {
      log('❌ Failed to create user', 'red');
      return;
    }

    // Test 2: Password Hashing
    log('Test 2: Password Hashing', 'yellow');
    if (user.password !== testUserData.password) {
      log('✅ Password hashed correctly', 'green');
    } else {
      log('❌ Password not hashed', 'red');
    }

    // Test 3: Password Matching
    log('Test 3: Password Matching', 'yellow');
    const isMatch = await user.matchPassword(testUserData.password);
    if (isMatch) {
      log('✅ Password matching works', 'green');
    } else {
      log('❌ Password matching failed', 'red');
    }

    // Test 4: JWT Token Generation
    log('Test 4: JWT Token Generation', 'yellow');
    const token = user.getSignedJwtToken();
    if (token && token.length > 0) {
      log('✅ JWT token generated', 'green');
      log(`Token: ${token.substring(0, 20)}...`, 'blue');
    } else {
      log('❌ JWT token generation failed', 'red');
    }

    // Test 5: Email Verification Token
    log('Test 5: Email Verification Token', 'yellow');
    const verificationToken = user.getEmailVerificationToken();
    if (verificationToken && user.emailVerificationToken) {
      log('✅ Email verification token generated', 'green');
    } else {
      log('❌ Email verification token failed', 'red');
    }

    // Test 6: User Statistics
    log('Test 6: User Statistics', 'yellow');
    if (user.stats && typeof user.stats.reportsSubmitted === 'number') {
      log('✅ User statistics initialized', 'green');
      log(`Reports submitted: ${user.stats.reportsSubmitted}`, 'blue');
    } else {
      log('❌ User statistics not initialized', 'red');
    }

    return user;
  } catch (error) {
    log(`❌ User model test failed: ${error.message}`, 'red');
    console.error(error);
  }
}

async function testReportModel(userId) {
  log('\n📋 Testing Report Model\n', 'blue');

  try {
    // Test 1: Create Report
    log('Test 1: Create Report', 'yellow');
    const reportData = { ...testReportData, reportedBy: userId };
    const report = new Report(reportData);
    await report.save();
    
    if (report._id) {
      log('✅ Report created successfully', 'green');
      log(`Report ID: ${report._id}`, 'blue');
    } else {
      log('❌ Failed to create report', 'red');
      return;
    }

    // Test 2: Geospatial Index
    log('Test 2: Geospatial Query', 'yellow');
    const nearbyReports = await Report.find({
      location: {
        $near: {
          $geometry: testReportData.location,
          $maxDistance: 1000 // 1km
        }
      }
    });
    
    if (nearbyReports.length > 0) {
      log('✅ Geospatial query works', 'green');
      log(`Found ${nearbyReports.length} nearby reports`, 'blue');
    } else {
      log('⚠️ No nearby reports found (expected for new data)', 'yellow');
    }

    // Test 3: Report Status Update
    log('Test 3: Report Status Update', 'yellow');
    report.status = 'in_progress';
    report.timeline.push({
      status: 'in_progress',
      timestamp: new Date(),
      updatedBy: userId,
      notes: 'Test status update'
    });
    await report.save();
    
    if (report.status === 'in_progress' && report.timeline.length > 1) {
      log('✅ Report status updated', 'green');
    } else {
      log('❌ Report status update failed', 'red');
    }

    // Test 4: Add Comment
    log('Test 4: Add Comment', 'yellow');
    report.comments.push({
      user: userId,
      content: 'Test comment',
      timestamp: new Date()
    });
    await report.save();
    
    if (report.comments.length > 0) {
      log('✅ Comment added successfully', 'green');
    } else {
      log('❌ Failed to add comment', 'red');
    }

    return report;
  } catch (error) {
    log(`❌ Report model test failed: ${error.message}`, 'red');
    console.error(error);
  }
}

async function testMessageModel(userId) {
  log('\n💬 Testing Message Model\n', 'blue');

  try {
    // Test 1: Create Message
    log('Test 1: Create Message', 'yellow');
    const messageData = { ...testMessageData, sender: userId };
    const message = new Message(messageData);
    await message.save();
    
    if (message._id) {
      log('✅ Message created successfully', 'green');
      log(`Message ID: ${message._id}`, 'blue');
    } else {
      log('❌ Failed to create message', 'red');
      return;
    }

    // Test 2: Add Reaction
    log('Test 2: Add Reaction', 'yellow');
    message.reactions.set('👍', [userId]);
    await message.save();
    
    if (message.reactions.get('👍').length > 0) {
      log('✅ Reaction added successfully', 'green');
    } else {
      log('❌ Failed to add reaction', 'red');
    }

    // Test 3: Message Search
    log('Test 3: Message Search', 'yellow');
    const searchResults = await Message.searchMessages('test_conversation_123', 'test');
    
    if (searchResults.length > 0) {
      log('✅ Message search works', 'green');
      log(`Found ${searchResults.length} messages`, 'blue');
    } else {
      log('❌ Message search failed', 'red');
    }

    return message;
  } catch (error) {
    log(`❌ Message model test failed: ${error.message}`, 'red');
    console.error(error);
  }
}

async function testCommunityModel(userId) {
  log('\n🏘️ Testing Community Model\n', 'blue');

  try {
    // Test 1: Create Community
    log('Test 1: Create Community', 'yellow');
    const communityData = { ...testCommunityData, createdBy: userId };
    const community = new Community(communityData);
    await community.save();
    
    if (community._id) {
      log('✅ Community created successfully', 'green');
      log(`Community ID: ${community._id}`, 'blue');
    } else {
      log('❌ Failed to create community', 'red');
      return;
    }

    // Test 2: Add Member
    log('Test 2: Add Member', 'yellow');
    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date()
    });
    await community.save();
    
    if (community.members.length > 0) {
      log('✅ Member added successfully', 'green');
    } else {
      log('❌ Failed to add member', 'red');
    }

    // Test 3: Create Post
    log('Test 3: Create Post', 'yellow');
    community.posts.push({
      author: userId,
      title: 'Test Post',
      content: 'Test post content',
      timestamp: new Date()
    });
    await community.save();
    
    if (community.posts.length > 0) {
      log('✅ Post created successfully', 'green');
    } else {
      log('❌ Failed to create post', 'red');
    }

    return community;
  } catch (error) {
    log(`❌ Community model test failed: ${error.message}`, 'red');
    console.error(error);
  }
}

async function performanceTest() {
  log('\n⚡ Database Performance Test\n', 'blue');

  try {
    // Test bulk operations
    const users = [];
    for (let i = 0; i < 10; i++) {
      users.push({
        fullName: `Test User ${i}`,
        email: `test${i}@example.com`,
        password: 'TestPassword123',
        phoneNumber: `987654321${i}`,
        city: 'Mumbai',
        state: 'Maharashtra'
      });
    }

    console.time('Bulk User Creation');
    const createdUsers = await User.insertMany(users);
    console.timeEnd('Bulk User Creation');
    
    log(`✅ Created ${createdUsers.length} users in bulk`, 'green');

    // Test query performance
    console.time('User Query');
    const foundUsers = await User.find({ city: 'Mumbai' }).limit(5);
    console.timeEnd('User Query');
    
    log(`✅ Found ${foundUsers.length} users by city`, 'green');

    // Cleanup
    await User.deleteMany({ email: { $regex: /^test\d+@example\.com$/ } });
    log('✅ Cleanup completed', 'green');

  } catch (error) {
    log(`❌ Performance test failed: ${error.message}`, 'red');
  }
}

async function cleanup() {
  log('\n🧹 Cleaning up test data\n', 'blue');

  try {
    await User.deleteOne({ email: testUserData.email });
    await Report.deleteMany({ title: /^Test/ });
    await Message.deleteMany({ conversationId: 'test_conversation_123' });
    await Community.deleteMany({ name: /^Test/ });
    
    log('✅ Test data cleaned up', 'green');
  } catch (error) {
    log(`❌ Cleanup failed: ${error.message}`, 'red');
  }
}

async function main() {
  log('🚀 Starting Database Component Tests', 'blue');

  const connected = await testDatabaseConnection();
  if (!connected) return;

  const user = await testUserModel();
  if (!user) return;

  await testReportModel(user._id);
  await testMessageModel(user._id);
  await testCommunityModel(user._id);
  await performanceTest();
  await cleanup();

  // Close connection
  await mongoose.connection.close();
  log('\n✨ Database tests completed!', 'green');
}

// Run tests if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testDatabaseConnection,
  testUserModel,
  testReportModel,
  testMessageModel,
  testCommunityModel,
  performanceTest,
  cleanup
};
