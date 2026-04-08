const AIService = require('../src/services/aiService');
require('dotenv').config();

// Test data
const testUser = {
  fullName: 'Test User',
  city: 'Mumbai',
  state: 'Maharashtra',
  preferences: {
    language: 'en',
    notifications: true
  }
};

const testLocation = {
  coordinates: [72.8777, 19.0760], // Mumbai coordinates
  address: 'Andheri West, Mumbai, Maharashtra'
};

const testMessage = "There's a big pothole on the main road near my house. It's causing traffic jams and is dangerous for vehicles.";

const testReportData = {
  title: 'Pothole on Main Road',
  description: 'Large pothole causing traffic issues',
  category: 'roads',
  location: testLocation
};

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

async function testAIService() {
  log('\n🤖 Testing AIService Component\n', 'blue');

  try {
    // Test 1: Generate AI Response
    log('Test 1: Generate AI Response', 'yellow');
    console.time('AI Response Time');
    
    const response = await AIService.generateResponse(testMessage, testUser, testLocation);
    
    console.timeEnd('AI Response Time');
    
    if (response && response.length > 0) {
      log('✅ AI Response generated successfully', 'green');
      log(`Response: ${response.substring(0, 100)}...`, 'blue');
    } else {
      log('❌ Failed to generate AI response', 'red');
    }

    // Test 2: Generate Standardized Report
    log('\nTest 2: Generate Standardized Report', 'yellow');
    console.time('Report Generation Time');
    
    const report = await AIService.generateStandardizedReport(testReportData, testUser);
    
    console.timeEnd('Report Generation Time');
    
    if (report && report.title && report.description) {
      log('✅ Standardized report generated successfully', 'green');
      log(`Report Title: ${report.title}`, 'blue');
      log(`Category: ${report.category}`, 'blue');
      log(`Priority: ${report.priority}`, 'blue');
    } else {
      log('❌ Failed to generate standardized report', 'red');
    }

    // Test 3: Context Building
    log('\nTest 3: Context Building', 'yellow');
    
    const context = AIService.buildContext(testUser, testLocation);
    
    if (context && context.includes(testUser.city)) {
      log('✅ Context built successfully', 'green');
      log(`Context: ${context.substring(0, 100)}...`, 'blue');
    } else {
      log('❌ Failed to build context', 'red');
    }

    // Test 4: Fallback Response
    log('\nTest 4: Fallback Response', 'yellow');
    
    const fallback = AIService.getFallbackResponse();
    
    if (fallback && fallback.length > 0) {
      log('✅ Fallback response available', 'green');
      log(`Fallback: ${fallback}`, 'blue');
    } else {
      log('❌ No fallback response', 'red');
    }

    // Test 5: Error Handling
    log('\nTest 5: Error Handling', 'yellow');
    
    try {
      await AIService.generateResponse(null, null, null);
      log('❌ Error handling failed - should have thrown error', 'red');
    } catch (error) {
      log('✅ Error handling working correctly', 'green');
      log(`Error caught: ${error.message}`, 'blue');
    }

    log('\n🎉 AIService testing completed!', 'green');

  } catch (error) {
    log(`❌ AIService test failed: ${error.message}`, 'red');
    console.error(error);
  }
}

// Performance test
async function performanceTest() {
  log('\n⚡ Performance Testing', 'blue');
  
  const iterations = 3;
  const times = [];
  
  for (let i = 0; i < iterations; i++) {
    const start = Date.now();
    await AIService.generateResponse(testMessage, testUser, testLocation);
    const end = Date.now();
    times.push(end - start);
    log(`Iteration ${i + 1}: ${end - start}ms`, 'yellow');
  }
  
  const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
  log(`Average response time: ${avgTime.toFixed(2)}ms`, 'green');
}

// Load test
async function loadTest() {
  log('\n🔥 Load Testing (5 concurrent requests)', 'blue');
  
  const promises = [];
  for (let i = 0; i < 5; i++) {
    promises.push(AIService.generateResponse(`Test message ${i}`, testUser, testLocation));
  }
  
  try {
    const start = Date.now();
    const results = await Promise.all(promises);
    const end = Date.now();
    
    log(`✅ All ${results.length} requests completed in ${end - start}ms`, 'green');
  } catch (error) {
    log(`❌ Load test failed: ${error.message}`, 'red');
  }
}

// Main execution
async function main() {
  // Check if Gemini API key is configured
  if (!process.env.GEMINI_API_KEY) {
    log('❌ GEMINI_API_KEY not found in environment variables', 'red');
    log('Please set GEMINI_API_KEY in your .env file', 'yellow');
    return;
  }

  log('🚀 Starting AIService Component Tests', 'blue');
  
  await testAIService();
  await performanceTest();
  await loadTest();
  
  log('\n✨ All tests completed!', 'green');
}

// Run tests if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testAIService,
  performanceTest,
  loadTest
};
