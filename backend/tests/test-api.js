const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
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

// Configuration
const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';
const API_URL = `${BASE_URL}/api`;

// Test data
const testUser = {
  fullName: 'API Test User',
  email: 'apitest@example.com',
  password: 'TestPassword123',
  phoneNumber: '9876543210',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001'
};

const testReport = {
  title: 'API Test Pothole Report',
  description: 'Testing pothole report via API',
  category: 'roads',
  location: {
    type: 'Point',
    coordinates: [72.8777, 19.0760]
  },
  address: 'Andheri West, Mumbai'
};

let authToken = '';
let userId = '';
let reportId = '';

// HTTP client with timeout
const client = axios.create({
  timeout: 10000,
  validateStatus: () => true // Don't throw on HTTP error status
});

async function testServerHealth() {
  log('\n🏥 Testing Server Health\n', 'blue');

  try {
    const response = await client.get(`${BASE_URL}/health`);
    
    if (response.status === 200 && response.data.success) {
      log('✅ Server is healthy', 'green');
      log(`Uptime: ${response.data.uptime?.toFixed(2)}s`, 'blue');
      log(`Environment: ${response.data.environment}`, 'blue');
      return true;
    } else {
      log('❌ Server health check failed', 'red');
      log(`Status: ${response.status}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Server connection failed: ${error.message}`, 'red');
    return false;
  }
}

async function testAuthEndpoints() {
  log('\n🔐 Testing Authentication Endpoints\n', 'blue');

  try {
    // Test 1: User Registration
    log('Test 1: User Registration', 'yellow');
    
    const registerResponse = await client.post(`${API_URL}/auth/register`, testUser);
    
    if (registerResponse.status === 201 && registerResponse.data.success) {
      log('✅ User registration successful', 'green');
      authToken = registerResponse.data.data.token;
      userId = registerResponse.data.data.user.id;
      log(`User ID: ${userId}`, 'blue');
    } else {
      log('❌ User registration failed', 'red');
      log(`Status: ${registerResponse.status}`, 'red');
      log(`Message: ${registerResponse.data.message}`, 'red');
      return false;
    }

    // Test 2: User Login
    log('Test 2: User Login', 'yellow');
    
    const loginResponse = await client.post(`${API_URL}/auth/login`, {
      email: testUser.email,
      password: testUser.password
    });
    
    if (loginResponse.status === 200 && loginResponse.data.success) {
      log('✅ User login successful', 'green');
      authToken = loginResponse.data.data.token;
    } else {
      log('❌ User login failed', 'red');
      log(`Status: ${loginResponse.status}`, 'red');
    }

    // Test 3: Get Current User
    log('Test 3: Get Current User', 'yellow');
    
    const meResponse = await client.get(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (meResponse.status === 200 && meResponse.data.success) {
      log('✅ Get current user successful', 'green');
      log(`User: ${meResponse.data.data.user.fullName}`, 'blue');
    } else {
      log('❌ Get current user failed', 'red');
      log(`Status: ${meResponse.status}`, 'red');
    }

    // Test 4: Update Profile
    log('Test 4: Update Profile', 'yellow');
    
    const updateResponse = await client.put(`${API_URL}/auth/profile`, {
      city: 'Delhi',
      state: 'Delhi'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (updateResponse.status === 200 && updateResponse.data.success) {
      log('✅ Profile update successful', 'green');
    } else {
      log('❌ Profile update failed', 'red');
      log(`Status: ${updateResponse.status}`, 'red');
    }

    // Test 5: Invalid Token
    log('Test 5: Invalid Token Handling', 'yellow');
    
    const invalidResponse = await client.get(`${API_URL}/auth/me`, {
      headers: { Authorization: 'Bearer invalid_token' }
    });
    
    if (invalidResponse.status === 401) {
      log('✅ Invalid token properly rejected', 'green');
    } else {
      log('❌ Invalid token not properly handled', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Auth endpoints test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testReportEndpoints() {
  log('\n📋 Testing Report Endpoints\n', 'blue');

  try {
    // Test 1: Create Report
    log('Test 1: Create Report', 'yellow');
    
    const createResponse = await client.post(`${API_URL}/reports`, testReport, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (createResponse.status === 201 && createResponse.data.success) {
      log('✅ Report creation successful', 'green');
      reportId = createResponse.data.data.report._id;
      log(`Report ID: ${reportId}`, 'blue');
    } else {
      log('❌ Report creation failed', 'red');
      log(`Status: ${createResponse.status}`, 'red');
      log(`Message: ${createResponse.data.message}`, 'red');
      return false;
    }

    // Test 2: Get Reports
    log('Test 2: Get Reports', 'yellow');
    
    const getResponse = await client.get(`${API_URL}/reports`);
    
    if (getResponse.status === 200 && getResponse.data.success) {
      log('✅ Get reports successful', 'green');
      log(`Found ${getResponse.data.data.reports.length} reports`, 'blue');
    } else {
      log('❌ Get reports failed', 'red');
    }

    // Test 3: Get Specific Report
    log('Test 3: Get Specific Report', 'yellow');
    
    const specificResponse = await client.get(`${API_URL}/reports/${reportId}`);
    
    if (specificResponse.status === 200 && specificResponse.data.success) {
      log('✅ Get specific report successful', 'green');
      log(`Report: ${specificResponse.data.data.report.title}`, 'blue');
    } else {
      log('❌ Get specific report failed', 'red');
    }

    // Test 4: Update Report
    log('Test 4: Update Report', 'yellow');
    
    const updateResponse = await client.put(`${API_URL}/reports/${reportId}`, {
      status: 'in_progress',
      notes: 'API test update'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (updateResponse.status === 200 && updateResponse.data.success) {
      log('✅ Report update successful', 'green');
    } else {
      log('❌ Report update failed', 'red');
    }

    // Test 5: Add Comment
    log('Test 5: Add Comment', 'yellow');
    
    const commentResponse = await client.post(`${API_URL}/reports/${reportId}/comments`, {
      content: 'API test comment'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (commentResponse.status === 201 && commentResponse.data.success) {
      log('✅ Add comment successful', 'green');
    } else {
      log('❌ Add comment failed', 'red');
    }

    // Test 6: Vote on Report
    log('Test 6: Vote on Report', 'yellow');
    
    const voteResponse = await client.post(`${API_URL}/reports/${reportId}/vote`, {
      voteType: 'upvote'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (voteResponse.status === 200 && voteResponse.data.success) {
      log('✅ Vote on report successful', 'green');
    } else {
      log('❌ Vote on report failed', 'red');
    }

    // Test 7: Get Nearby Reports
    log('Test 7: Get Nearby Reports', 'yellow');
    
    const nearbyResponse = await client.get(`${API_URL}/reports/nearby`, {
      params: {
        latitude: 19.0760,
        longitude: 72.8777,
        radius: 5000
      }
    });
    
    if (nearbyResponse.status === 200 && nearbyResponse.data.success) {
      log('✅ Get nearby reports successful', 'green');
      log(`Found ${nearbyResponse.data.data.reports.length} nearby reports`, 'blue');
    } else {
      log('❌ Get nearby reports failed', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Report endpoints test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testChatEndpoints() {
  log('\n💬 Testing Chat Endpoints\n', 'blue');

  try {
    // Test 1: Send Message
    log('Test 1: Send Message', 'yellow');
    
    const sendResponse = await client.post(`${API_URL}/chat/send`, {
      content: 'API test message for civic assistance',
      messageType: 'text'
    }, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (sendResponse.status === 201 && sendResponse.data.success) {
      log('✅ Send message successful', 'green');
      log(`Message ID: ${sendResponse.data.data.message._id}`, 'blue');
      
      // Check if AI response was generated
      if (sendResponse.data.data.aiResponse) {
        log('✅ AI response generated', 'green');
        log(`AI Response: ${sendResponse.data.data.aiResponse.content.substring(0, 50)}...`, 'blue');
      }
    } else {
      log('❌ Send message failed', 'red');
      log(`Status: ${sendResponse.status}`, 'red');
    }

    // Test 2: Get Conversations
    log('Test 2: Get Conversations', 'yellow');
    
    const conversationsResponse = await client.get(`${API_URL}/chat/conversations`, {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    
    if (conversationsResponse.status === 200 && conversationsResponse.data.success) {
      log('✅ Get conversations successful', 'green');
      log(`Found ${conversationsResponse.data.data.conversations.length} conversations`, 'blue');
    } else {
      log('❌ Get conversations failed', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Chat endpoints test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testRateLimiting() {
  log('\n🚦 Testing Rate Limiting\n', 'blue');

  try {
    log('Sending multiple rapid requests...', 'yellow');
    
    const promises = [];
    for (let i = 0; i < 10; i++) {
      promises.push(client.get(`${BASE_URL}/health`));
    }
    
    const responses = await Promise.all(promises);
    const rateLimitedResponses = responses.filter(r => r.status === 429);
    
    if (rateLimitedResponses.length > 0) {
      log('✅ Rate limiting is working', 'green');
      log(`${rateLimitedResponses.length}/10 requests were rate limited`, 'blue');
    } else {
      log('⚠️ No rate limiting detected (may be configured for higher limits)', 'yellow');
    }

    return true;
  } catch (error) {
    log(`❌ Rate limiting test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testErrorHandling() {
  log('\n🚨 Testing Error Handling\n', 'blue');

  try {
    // Test 1: 404 Not Found
    log('Test 1: 404 Not Found', 'yellow');
    
    const notFoundResponse = await client.get(`${API_URL}/nonexistent`);
    
    if (notFoundResponse.status === 404) {
      log('✅ 404 handling works correctly', 'green');
    } else {
      log('❌ 404 not handled properly', 'red');
    }

    // Test 2: Invalid JSON
    log('Test 2: Invalid JSON Handling', 'yellow');
    
    const invalidJsonResponse = await client.post(`${API_URL}/auth/login`, 'invalid json', {
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (invalidJsonResponse.status === 400) {
      log('✅ Invalid JSON handled correctly', 'green');
    } else {
      log('❌ Invalid JSON not handled properly', 'red');
    }

    // Test 3: Missing Required Fields
    log('Test 3: Missing Required Fields', 'yellow');
    
    const missingFieldsResponse = await client.post(`${API_URL}/auth/register`, {
      email: 'incomplete@test.com'
      // Missing required fields
    });
    
    if (missingFieldsResponse.status === 400) {
      log('✅ Missing fields validation works', 'green');
    } else {
      log('❌ Missing fields validation failed', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Error handling test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testPerformance() {
  log('\n⚡ Testing API Performance\n', 'blue');

  try {
    // Test response times for different endpoints
    const endpoints = [
      { name: 'Health Check', url: `${BASE_URL}/health`, method: 'GET' },
      { name: 'Get Reports', url: `${API_URL}/reports`, method: 'GET' },
      { name: 'Get User Profile', url: `${API_URL}/auth/me`, method: 'GET', auth: true }
    ];

    for (const endpoint of endpoints) {
      log(`Testing ${endpoint.name}`, 'yellow');
      
      const config = {
        method: endpoint.method.toLowerCase(),
        url: endpoint.url
      };
      
      if (endpoint.auth) {
        config.headers = { Authorization: `Bearer ${authToken}` };
      }
      
      const times = [];
      for (let i = 0; i < 3; i++) {
        const start = Date.now();
        const response = await client(config);
        const end = Date.now();
        
        if (response.status < 400) {
          times.push(end - start);
        }
      }
      
      if (times.length > 0) {
        const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
        log(`  Average response time: ${avgTime.toFixed(2)}ms`, 'blue');
        
        if (avgTime < 1000) {
          log(`  ✅ Good performance`, 'green');
        } else {
          log(`  ⚠️ Slow response time`, 'yellow');
        }
      }
    }

    return true;
  } catch (error) {
    log(`❌ Performance test failed: ${error.message}`, 'red');
    return false;
  }
}

async function cleanup() {
  log('\n🧹 Cleaning up test data\n', 'blue');

  try {
    // Delete test report
    if (reportId) {
      await client.delete(`${API_URL}/reports/${reportId}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
    }

    // Note: User cleanup would typically be done through admin endpoints
    // or database cleanup scripts in a real scenario
    
    log('✅ Cleanup completed', 'green');
  } catch (error) {
    log(`⚠️ Cleanup warning: ${error.message}`, 'yellow');
  }
}

async function main() {
  log('🚀 Starting API Component Tests', 'blue');
  log(`Testing server at: ${BASE_URL}`, 'blue');

  const tests = [
    { name: 'Server Health', fn: testServerHealth },
    { name: 'Authentication Endpoints', fn: testAuthEndpoints },
    { name: 'Report Endpoints', fn: testReportEndpoints },
    { name: 'Chat Endpoints', fn: testChatEndpoints },
    { name: 'Rate Limiting', fn: testRateLimiting },
    { name: 'Error Handling', fn: testErrorHandling },
    { name: 'Performance', fn: testPerformance }
  ];

  let passedTests = 0;
  let serverHealthy = false;

  for (const test of tests) {
    log(`\n--- ${test.name} ---`, 'blue');
    
    if (test.name === 'Server Health') {
      serverHealthy = await test.fn();
      if (serverHealthy) passedTests++;
    } else if (serverHealthy) {
      const result = await test.fn();
      if (result) passedTests++;
    } else {
      log('⏭️ Skipping test (server not healthy)', 'yellow');
    }
  }

  await cleanup();

  log(`\n📊 API Test Results: ${passedTests}/${tests.length} tests passed`, 
       passedTests === tests.length ? 'green' : 'yellow');
  
  if (passedTests === tests.length) {
    log('✨ All API tests completed successfully!', 'green');
  } else if (!serverHealthy) {
    log('❌ Server is not running or not accessible', 'red');
    log('Please ensure the server is running on the correct port', 'yellow');
  } else {
    log('⚠️ Some tests failed. Check the output above for details.', 'yellow');
  }
}

// Run tests if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testServerHealth,
  testAuthEndpoints,
  testReportEndpoints,
  testChatEndpoints,
  testRateLimiting,
  testErrorHandling,
  testPerformance,
  cleanup
};
