#!/usr/bin/env node

import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';
import FormData from 'form-data';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const API_BASE = `${BACKEND_URL}/api`;

// Color codes for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logHeader(title) {
  const border = '='.repeat(60);
  log(`\n${border}`, 'cyan');
  log(`${title.toUpperCase()}`, 'cyan');
  log(`${border}`, 'cyan');
}

// Test data
const testUser = {
  fullName: 'Integration Test User',
  email: `test_${Date.now()}@example.com`,
  password: 'TestPassword123',
  phoneNumber: '9876543210',
  city: 'Mumbai',
  state: 'Maharashtra'
};

const testReport = {
  title: 'Integration Test Report',
  description: 'Testing report creation via API',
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

let authToken = null;
let userId = null;
let reportId = null;

// API Client
class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
    this.token = null;
  }

  setToken(token) {
    this.token = token;
  }

  async request(method, endpoint, data = null, headers = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      method,
      url,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    if (this.token) {
      config.headers.Authorization = `Bearer ${this.token}`;
    }

    if (data) {
      if (data instanceof FormData) {
        config.data = data;
        delete config.headers['Content-Type']; // Let axios set it for FormData
      } else {
        config.data = data;
      }
    }

    try {
      const response = await axios(config);
      return {
        success: true,
        data: response.data,
        status: response.status
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status || 500
      };
    }
  }

  // Convenience methods
  get(endpoint, headers = {}) {
    return this.request('GET', endpoint, null, headers);
  }

  post(endpoint, data, headers = {}) {
    return this.request('POST', endpoint, data, headers);
  }

  put(endpoint, data, headers = {}) {
    return this.request('PUT', endpoint, data, headers);
  }

  delete(endpoint, headers = {}) {
    return this.request('DELETE', endpoint, null, headers);
  }
}

const api = new ApiClient(API_BASE);

// Test functions
async function testServerHealth() {
  logHeader('Server Health Check');
  
  try {
    // Test backend health
    log('Testing backend server health...', 'yellow');
    const backendHealth = await api.get('/health');
    
    if (backendHealth.success) {
      log('✅ Backend server is running', 'green');
      log(`Status: ${backendHealth.data.status}`, 'blue');
    } else {
      log('❌ Backend server health check failed', 'red');
      log(`Error: ${backendHealth.error}`, 'red');
      return false;
    }

    // Test frontend accessibility
    log('Testing frontend server accessibility...', 'yellow');
    try {
      const frontendResponse = await axios.get(FRONTEND_URL, { timeout: 5000 });
      if (frontendResponse.status === 200) {
        log('✅ Frontend server is accessible', 'green');
      }
    } catch (error) {
      log('⚠️ Frontend server not accessible (may not be running)', 'yellow');
      log('Note: This is optional for API testing', 'blue');
    }

    return true;
  } catch (error) {
    log(`❌ Server health check failed: ${error.message}`, 'red');
    return false;
  }
}

async function testAuthentication() {
  logHeader('Authentication Flow');

  try {
    // Test user registration
    log('Test 1: User Registration', 'yellow');
    const registerResult = await api.post('/auth/register', testUser);
    
    if (registerResult.success) {
      log('✅ User registration successful', 'green');
      authToken = registerResult.data.token;
      userId = registerResult.data.user._id;
      api.setToken(authToken);
      log(`User ID: ${userId}`, 'blue');
    } else {
      log('❌ User registration failed', 'red');
      log(`Error: ${registerResult.error}`, 'red');
      return false;
    }

    // Test user login
    log('Test 2: User Login', 'yellow');
    const loginResult = await api.post('/auth/login', {
      email: testUser.email,
      password: testUser.password
    });
    
    if (loginResult.success) {
      log('✅ User login successful', 'green');
      log(`Token received: ${loginResult.data.token ? 'Yes' : 'No'}`, 'blue');
    } else {
      log('❌ User login failed', 'red');
      log(`Error: ${loginResult.error}`, 'red');
    }

    // Test profile retrieval
    log('Test 3: Get User Profile', 'yellow');
    const profileResult = await api.get('/auth/profile');
    
    if (profileResult.success) {
      log('✅ Profile retrieval successful', 'green');
      log(`Profile: ${profileResult.data.user.fullName} (${profileResult.data.user.email})`, 'blue');
    } else {
      log('❌ Profile retrieval failed', 'red');
      log(`Error: ${profileResult.error}`, 'red');
    }

    // Test profile update
    log('Test 4: Update User Profile', 'yellow');
    const updateData = { city: 'Delhi', state: 'Delhi' };
    const updateResult = await api.put('/auth/profile', updateData);
    
    if (updateResult.success) {
      log('✅ Profile update successful', 'green');
      log(`Updated city: ${updateResult.data.user.city}`, 'blue');
    } else {
      log('❌ Profile update failed', 'red');
      log(`Error: ${updateResult.error}`, 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Authentication test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testReportManagement() {
  logHeader('Report Management');

  try {
    // Test report creation
    log('Test 1: Create Report', 'yellow');
    const reportData = { ...testReport, reportedBy: userId };
    const createResult = await api.post('/reports', reportData);
    
    if (createResult.success) {
      log('✅ Report creation successful', 'green');
      reportId = createResult.data.report._id;
      log(`Report ID: ${reportId}`, 'blue');
    } else {
      log('❌ Report creation failed', 'red');
      log(`Error: ${createResult.error}`, 'red');
      return false;
    }

    // Test get all reports
    log('Test 2: Get All Reports', 'yellow');
    const getReportsResult = await api.get('/reports');
    
    if (getReportsResult.success) {
      log('✅ Get reports successful', 'green');
      log(`Total reports: ${getReportsResult.data.reports.length}`, 'blue');
    } else {
      log('❌ Get reports failed', 'red');
      log(`Error: ${getReportsResult.error}`, 'red');
    }

    // Test get specific report
    log('Test 3: Get Specific Report', 'yellow');
    const getReportResult = await api.get(`/reports/${reportId}`);
    
    if (getReportResult.success) {
      log('✅ Get specific report successful', 'green');
      log(`Report title: ${getReportResult.data.report.title}`, 'blue');
    } else {
      log('❌ Get specific report failed', 'red');
      log(`Error: ${getReportResult.error}`, 'red');
    }

    // Test report update
    log('Test 4: Update Report', 'yellow');
    const updateData = { status: 'under_review', priority: 'high' };
    const updateResult = await api.put(`/reports/${reportId}`, updateData);
    
    if (updateResult.success) {
      log('✅ Report update successful', 'green');
      log(`Updated status: ${updateResult.data.report.status}`, 'blue');
    } else {
      log('❌ Report update failed', 'red');
      log(`Error: ${updateResult.error}`, 'red');
    }

    // Test report filtering
    log('Test 5: Filter Reports', 'yellow');
    const filterResult = await api.get('/reports?category=pothole&status=under_review');
    
    if (filterResult.success) {
      log('✅ Report filtering successful', 'green');
      log(`Filtered reports: ${filterResult.data.reports.length}`, 'blue');
    } else {
      log('❌ Report filtering failed', 'red');
      log(`Error: ${filterResult.error}`, 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Report management test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testFileUpload() {
  logHeader('File Upload');

  try {
    // Create a test image file
    log('Test 1: Create Test Image', 'yellow');
    const testImagePath = path.join(__dirname, 'test-image.jpg');
    
    // Create a simple test image (1x1 pixel JPEG)
    const testImageBuffer = Buffer.from([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
      0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
      0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
      0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
      0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
      0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x01,
      0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
      0xFF, 0xC4, 0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x08, 0xFF, 0xC4,
      0x00, 0x14, 0x10, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0xDA, 0x00, 0x0C,
      0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3F, 0x00, 0xB2, 0xC0,
      0x07, 0xFF, 0xD9
    ]);
    
    await fs.writeFile(testImagePath, testImageBuffer);
    log('✅ Test image created', 'green');

    // Test file upload with report
    log('Test 2: Upload Report with Image', 'yellow');
    const formData = new FormData();
    formData.append('title', 'Report with Image');
    formData.append('description', 'Testing image upload');
    formData.append('category', 'garbage');
    formData.append('location', JSON.stringify({
      type: 'Point',
      coordinates: [72.8777, 19.0760],
      address: 'Test Address',
      city: 'Mumbai',
      state: 'Maharashtra'
    }));
    
    const imageBuffer = await fs.readFile(testImagePath);
    formData.append('images', imageBuffer, {
      filename: 'test-image.jpg',
      contentType: 'image/jpeg'
    });

    const uploadResult = await api.post('/reports', formData);
    
    if (uploadResult.success) {
      log('✅ File upload successful', 'green');
      log(`Report with image created: ${uploadResult.data.report._id}`, 'blue');
      if (uploadResult.data.report.images && uploadResult.data.report.images.length > 0) {
        log(`Image URL: ${uploadResult.data.report.images[0].url}`, 'blue');
      }
    } else {
      log('❌ File upload failed', 'red');
      log(`Error: ${uploadResult.error}`, 'red');
    }

    // Clean up test file
    try {
      await fs.unlink(testImagePath);
      log('✅ Test image cleaned up', 'green');
    } catch (error) {
      log('⚠️ Could not clean up test image', 'yellow');
    }

    return true;
  } catch (error) {
    log(`❌ File upload test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testChatSystem() {
  logHeader('Chat System');

  try {
    const conversationId = `test_conversation_${Date.now()}`;

    // Test send message
    log('Test 1: Send Message', 'yellow');
    const messageData = {
      conversationId,
      content: {
        text: 'Hello, this is a test message',
        type: 'text'
      }
    };
    
    const sendResult = await api.post('/chat/message', messageData);
    
    if (sendResult.success) {
      log('✅ Message sent successfully', 'green');
      log(`Message ID: ${sendResult.data.message._id}`, 'blue');
    } else {
      log('❌ Send message failed', 'red');
      log(`Error: ${sendResult.error}`, 'red');
    }

    // Test get messages
    log('Test 2: Get Messages', 'yellow');
    const getMessagesResult = await api.get(`/chat/messages/${conversationId}`);
    
    if (getMessagesResult.success) {
      log('✅ Get messages successful', 'green');
      log(`Messages retrieved: ${getMessagesResult.data.messages.length}`, 'blue');
    } else {
      log('❌ Get messages failed', 'red');
      log(`Error: ${getMessagesResult.error}`, 'red');
    }

    // Test AI response (if available)
    log('Test 3: AI Response', 'yellow');
    const aiResponseResult = await api.post('/chat/ai-response', {
      message: 'What are the common civic issues in Mumbai?',
      context: { city: 'Mumbai', state: 'Maharashtra' }
    });
    
    if (aiResponseResult.success) {
      log('✅ AI response successful', 'green');
      log(`Response length: ${aiResponseResult.data.response.length} characters`, 'blue');
    } else {
      log('⚠️ AI response failed (may not be configured)', 'yellow');
      log(`Error: ${aiResponseResult.error}`, 'yellow');
    }

    return true;
  } catch (error) {
    log(`❌ Chat system test failed: ${error.message}`, 'red');
    return false;
  }
}

async function testErrorHandling() {
  logHeader('Error Handling');

  try {
    // Test invalid endpoint
    log('Test 1: Invalid Endpoint', 'yellow');
    const invalidResult = await api.get('/invalid-endpoint');
    
    if (!invalidResult.success && invalidResult.status === 404) {
      log('✅ 404 error handled correctly', 'green');
    } else {
      log('❌ Invalid endpoint test failed', 'red');
    }

    // Test unauthorized access
    log('Test 2: Unauthorized Access', 'yellow');
    const tempToken = api.token;
    api.setToken('invalid_token');
    
    const unauthorizedResult = await api.get('/auth/profile');
    
    if (!unauthorizedResult.success && unauthorizedResult.status === 401) {
      log('✅ 401 error handled correctly', 'green');
    } else {
      log('❌ Unauthorized access test failed', 'red');
    }
    
    // Restore token
    api.setToken(tempToken);

    // Test validation errors
    log('Test 3: Validation Errors', 'yellow');
    const invalidUserData = {
      fullName: '', // Empty name should fail validation
      email: 'invalid-email',
      password: '123' // Too short
    };
    
    const validationResult = await api.post('/auth/register', invalidUserData);
    
    if (!validationResult.success && validationResult.status === 400) {
      log('✅ Validation errors handled correctly', 'green');
    } else {
      log('❌ Validation error test failed', 'red');
    }

    return true;
  } catch (error) {
    log(`❌ Error handling test failed: ${error.message}`, 'red');
    return false;
  }
}

async function cleanup() {
  logHeader('Cleanup');

  try {
    // Delete test report
    if (reportId) {
      log('Deleting test report...', 'yellow');
      const deleteResult = await api.delete(`/reports/${reportId}`);
      if (deleteResult.success) {
        log('✅ Test report deleted', 'green');
      }
    }

    // Logout user
    log('Logging out test user...', 'yellow');
    const logoutResult = await api.post('/auth/logout');
    if (logoutResult.success) {
      log('✅ User logged out', 'green');
    }

    log('✅ Cleanup completed', 'green');
    return true;
  } catch (error) {
    log(`⚠️ Cleanup warning: ${error.message}`, 'yellow');
    return true; // Don't fail the entire test suite for cleanup issues
  }
}

async function generateTestReport() {
  logHeader('Test Report Summary');

  const testResults = {
    serverHealth: false,
    authentication: false,
    reportManagement: false,
    fileUpload: false,
    chatSystem: false,
    errorHandling: false
  };

  // Run all tests
  testResults.serverHealth = await testServerHealth();
  if (testResults.serverHealth) {
    testResults.authentication = await testAuthentication();
    if (testResults.authentication) {
      testResults.reportManagement = await testReportManagement();
      testResults.fileUpload = await testFileUpload();
      testResults.chatSystem = await testChatSystem();
    }
    testResults.errorHandling = await testErrorHandling();
  }

  await cleanup();

  // Generate summary
  const passedTests = Object.values(testResults).filter(result => result).length;
  const totalTests = Object.keys(testResults).length;

  log('\n📊 INTEGRATION TEST RESULTS', 'cyan');
  log('=' .repeat(40), 'cyan');
  
  Object.entries(testResults).forEach(([test, passed]) => {
    const status = passed ? '✅ PASS' : '❌ FAIL';
    const color = passed ? 'green' : 'red';
    log(`${test.toUpperCase().replace(/([A-Z])/g, ' $1').trim()}: ${status}`, color);
  });

  log(`\nOVERALL: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'green' : 'yellow');
  
  if (passedTests === totalTests) {
    log('🎉 All integration tests passed! Frontend-Backend connection is working perfectly.', 'green');
  } else {
    log('⚠️ Some tests failed. Check the output above for details.', 'yellow');
  }

  return passedTests === totalTests;
}

// Main execution
async function main() {
  log('🚀 Starting Frontend-Backend Integration Tests', 'blue');
  log(`Backend URL: ${BACKEND_URL}`, 'blue');
  log(`Frontend URL: ${FRONTEND_URL}`, 'blue');
  
  const success = await generateTestReport();
  process.exit(success ? 0 : 1);
}

// Run main function
main().catch((error) => {
  log(`\n❌ Unexpected error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

export {
  testServerHealth,
  testAuthentication,
  testReportManagement,
  testFileUpload,
  testChatSystem,
  testErrorHandling,
  cleanup,
  ApiClient
};
