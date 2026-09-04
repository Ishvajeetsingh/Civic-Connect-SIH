#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

function logHeader(title) {
  const border = '='.repeat(60);
  log(`\n${border}`, 'cyan');
  log(`${title.toUpperCase()}`, 'cyan');
  log(`${border}`, 'cyan');
}

const backendDir = path.join(__dirname, '../backend');

async function runCommand(cmd, args, cwd) {
  return new Promise((resolve, reject) => {
    log(`Running: ${cmd} ${args.join(' ')}`, 'blue');
    
    const child = spawn(cmd, args, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32'
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve(code);
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
    
    child.on('error', (error) => {
      reject(error);
    });
  });
}

async function runBackendTests() {
  logHeader('Backend Unit Tests');
  
  const tests = [
    { name: 'Database Tests', file: 'tests/test-database.js' },
    { name: 'Upload Service Tests', file: 'tests/test-upload.js' },
    { name: 'AI Service Tests', file: 'tests/test-aiservice.js' }
  ];
  
  let passedTests = 0;
  
  for (const test of tests) {
    try {
      log(`\n🧪 Running ${test.name}...`, 'yellow');
      await runCommand('node', [test.file], backendDir);
      log(`✅ ${test.name} passed`, 'green');
      passedTests++;
    } catch (error) {
      log(`❌ ${test.name} failed: ${error.message}`, 'red');
    }
  }
  
  log(`\n📊 Results: ${passedTests}/${tests.length} tests passed`, passedTests === tests.length ? 'green' : 'yellow');
  
  if (passedTests === tests.length) {
    log('🎉 All backend tests passed!', 'green');
    return true;
  } else {
    log('⚠️ Some backend tests failed.', 'yellow');
    return false;
  }
}

// Main execution
async function main() {
  log('🚀 Running Backend Unit Tests', 'cyan');
  
  try {
    const success = await runBackendTests();
    process.exit(success ? 0 : 1);
  } catch (error) {
    log(`❌ Test execution failed: ${error.message}`, 'red');
    process.exit(1);
  }
}

main().catch((error) => {
  log(`❌ Unexpected error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});
