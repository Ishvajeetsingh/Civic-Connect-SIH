#!/usr/bin/env node

const path = require('path');
require('dotenv').config();

// Import all test modules
const aiServiceTests = require('./test-aiservice');
const databaseTests = require('./test-database');
const uploadTests = require('./test-upload');
const apiTests = require('./test-api');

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

function logSection(title) {
  const border = '-'.repeat(40);
  log(`\n${border}`, 'blue');
  log(`${title}`, 'blue');
  log(`${border}`, 'blue');
}

async function runTestSuite(name, testFunctions, options = {}) {
  logSection(`${name} Test Suite`);
  
  const startTime = Date.now();
  let passedTests = 0;
  let totalTests = 0;
  
  for (const [testName, testFn] of Object.entries(testFunctions)) {
    if (options.skip && options.skip.includes(testName)) {
      log(`⏭️ Skipping ${testName}`, 'yellow');
      continue;
    }
    
    totalTests++;
    log(`\n🧪 Running ${testName}...`, 'yellow');
    
    try {
      const result = await testFn();
      if (result !== false) {
        passedTests++;
        log(`✅ ${testName} passed`, 'green');
      } else {
        log(`❌ ${testName} failed`, 'red');
      }
    } catch (error) {
      log(`❌ ${testName} failed with error: ${error.message}`, 'red');
    }
  }
  
  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);
  
  log(`\n📊 ${name} Results: ${passedTests}/${totalTests} tests passed in ${duration}s`, 
      passedTests === totalTests ? 'green' : 'yellow');
  
  return { passed: passedTests, total: totalTests, duration: parseFloat(duration) };
}

async function checkPrerequisites() {
  logSection('Prerequisites Check');
  
  const checks = [];
  
  // Check environment variables
  const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];
  const optionalEnvVars = ['GEMINI_API_KEY', 'CLOUDINARY_CLOUD_NAME', 'REDIS_URL'];
  
  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      log(`✅ ${envVar} is configured`, 'green');
      checks.push(true);
    } else {
      log(`❌ ${envVar} is missing (required)`, 'red');
      checks.push(false);
    }
  }
  
  for (const envVar of optionalEnvVars) {
    if (process.env[envVar]) {
      log(`✅ ${envVar} is configured`, 'green');
    } else {
      log(`⚠️ ${envVar} is missing (optional)`, 'yellow');
    }
  }
  
  // Check if server is running (for API tests)
  try {
    const axios = require('axios');
    const response = await axios.get('http://localhost:5000/health', { timeout: 3000 });
    if (response.status === 200) {
      log('✅ Server is running and accessible', 'green');
      checks.push(true);
    } else {
      log('⚠️ Server is not responding correctly', 'yellow');
      checks.push(false);
    }
  } catch (error) {
    log('⚠️ Server is not running (API tests will be skipped)', 'yellow');
    checks.push(false);
  }
  
  return checks;
}

async function runAllTests() {
  logHeader('CivicVoice Backend Component Tests');
  
  log('🚀 Starting comprehensive backend testing suite...', 'magenta');
  log(`📅 Test run started at: ${new Date().toISOString()}`, 'blue');
  
  const overallStartTime = Date.now();
  const results = [];
  
  // Check prerequisites
  const prerequisites = await checkPrerequisites();
  const serverRunning = prerequisites[prerequisites.length - 1];
  
  // Test suites configuration
  const testSuites = [
    {
      name: 'AI Service',
      tests: {
        'AI Service Core': aiServiceTests.testAIService,
        'AI Performance': aiServiceTests.performanceTest,
        'AI Load Test': aiServiceTests.loadTest
      },
      skip: process.env.GEMINI_API_KEY ? [] : ['AI Service Core', 'AI Performance', 'AI Load Test']
    },
    {
      name: 'Database',
      tests: {
        'Database Connection': databaseTests.testDatabaseConnection,
        'User Model': databaseTests.testUserModel,
        'Report Model': databaseTests.testReportModel,
        'Message Model': databaseTests.testMessageModel,
        'Community Model': databaseTests.testCommunityModel,
        'Database Performance': databaseTests.performanceTest
      }
    },
    {
      name: 'Upload Service',
      tests: {
        'Upload Service Core': uploadTests.testUploadService,
        'Image Upload': uploadTests.testImageUpload,
        'Image Info': uploadTests.testImageInfo,
        'Upload Performance': uploadTests.performanceTest,
        'Cleanup Functions': uploadTests.testCleanup
      }
    },
    {
      name: 'API Endpoints',
      tests: {
        'Server Health': apiTests.testServerHealth,
        'Authentication': apiTests.testAuthEndpoints,
        'Reports': apiTests.testReportEndpoints,
        'Chat': apiTests.testChatEndpoints,
        'Rate Limiting': apiTests.testRateLimiting,
        'Error Handling': apiTests.testErrorHandling,
        'API Performance': apiTests.testPerformance
      },
      skip: serverRunning ? [] : Object.keys(apiTests)
    }
  ];
  
  // Run each test suite
  for (const suite of testSuites) {
    const result = await runTestSuite(suite.name, suite.tests, { skip: suite.skip });
    results.push({ name: suite.name, ...result });
  }
  
  // Generate final report
  const overallEndTime = Date.now();
  const totalDuration = ((overallEndTime - overallStartTime) / 1000).toFixed(2);
  
  logHeader('Final Test Report');
  
  let totalPassed = 0;
  let totalTests = 0;
  
  for (const result of results) {
    totalPassed += result.passed;
    totalTests += result.total;
    
    const status = result.passed === result.total ? '✅' : '❌';
    log(`${status} ${result.name}: ${result.passed}/${result.total} (${result.duration}s)`, 
        result.passed === result.total ? 'green' : 'red');
  }
  
  log(`\n🎯 Overall Results: ${totalPassed}/${totalTests} tests passed`, 
      totalPassed === totalTests ? 'green' : 'yellow');
  log(`⏱️ Total execution time: ${totalDuration}s`, 'blue');
  
  // Success rate
  const successRate = ((totalPassed / totalTests) * 100).toFixed(1);
  log(`📈 Success rate: ${successRate}%`, 
      successRate >= 90 ? 'green' : successRate >= 70 ? 'yellow' : 'red');
  
  // Recommendations
  logSection('Recommendations');
  
  if (totalPassed === totalTests) {
    log('🎉 All tests passed! Your backend is ready for deployment.', 'green');
  } else {
    log('⚠️ Some tests failed. Please review the output above and fix issues.', 'yellow');
    
    if (!process.env.GEMINI_API_KEY) {
      log('💡 Set GEMINI_API_KEY to enable AI service tests', 'blue');
    }
    
    if (!serverRunning) {
      log('💡 Start the server with "npm start" to run API tests', 'blue');
    }
    
    if (successRate < 70) {
      log('🔧 Consider checking your environment configuration', 'yellow');
    }
  }
  
  log(`\n📝 Test report completed at: ${new Date().toISOString()}`, 'blue');
  
  // Exit with appropriate code
  process.exit(totalPassed === totalTests ? 0 : 1);
}

// CLI argument parsing
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    suite: null,
    verbose: false,
    help: false
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--suite':
      case '-s':
        options.suite = args[++i];
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
    }
  }
  
  return options;
}

function showHelp() {
  log('\n🧪 CivicVoice Backend Test Runner', 'cyan');
  log('\nUsage: node test-all.js [options]', 'blue');
  log('\nOptions:', 'yellow');
  log('  -s, --suite <name>    Run specific test suite (ai, database, upload, api)', 'blue');
  log('  -v, --verbose         Enable verbose output', 'blue');
  log('  -h, --help           Show this help message', 'blue');
  log('\nExamples:', 'yellow');
  log('  node test-all.js                    # Run all tests', 'blue');
  log('  node test-all.js --suite database   # Run only database tests', 'blue');
  log('  node test-all.js --verbose          # Run with verbose output', 'blue');
  log('');
}

async function runSpecificSuite(suiteName) {
  const suiteMap = {
    ai: { name: 'AI Service', tests: aiServiceTests },
    database: { name: 'Database', tests: databaseTests },
    upload: { name: 'Upload Service', tests: uploadTests },
    api: { name: 'API Endpoints', tests: apiTests }
  };
  
  const suite = suiteMap[suiteName.toLowerCase()];
  if (!suite) {
    log(`❌ Unknown test suite: ${suiteName}`, 'red');
    log('Available suites: ai, database, upload, api', 'yellow');
    process.exit(1);
  }
  
  logHeader(`${suite.name} Tests`);
  
  const testFunctions = {};
  for (const [key, fn] of Object.entries(suite.tests)) {
    if (typeof fn === 'function') {
      testFunctions[key] = fn;
    }
  }
  
  const result = await runTestSuite(suite.name, testFunctions);
  
  log(`\n🎯 ${suite.name} Results: ${result.passed}/${result.total} tests passed`, 
      result.passed === result.total ? 'green' : 'yellow');
  
  process.exit(result.passed === result.total ? 0 : 1);
}

// Main execution
async function main() {
  const options = parseArgs();
  
  if (options.help) {
    showHelp();
    return;
  }
  
  if (options.suite) {
    await runSpecificSuite(options.suite);
  } else {
    await runAllTests();
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  log(`\n❌ Uncaught Exception: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  log(`\n❌ Unhandled Rejection: ${reason}`, 'red');
  console.error(reason);
  process.exit(1);
});

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  runAllTests,
  runSpecificSuite,
  checkPrerequisites
};
