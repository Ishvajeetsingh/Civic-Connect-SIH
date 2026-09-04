#!/usr/bin/env node

import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// Configuration
const config = {
  backendDir: path.join(__dirname, '../backend'),
  frontendDir: path.join(__dirname, '..'),
  testsDir: path.join(__dirname, '../tests'),
  backendPort: process.env.BACKEND_PORT || 5000,
  frontendPort: process.env.FRONTEND_PORT || 3000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/civicvoice_test'
};

// Test scenarios
const testScenarios = {
  'backend-unit': {
    name: 'Backend Unit Tests',
    description: 'Run individual backend component tests',
    commands: [
      { cmd: 'node', args: ['tests/test-database.js'], cwd: config.backendDir },
      { cmd: 'node', args: ['tests/test-upload.js'], cwd: config.backendDir },
      { cmd: 'node', args: ['tests/test-aiservice.js'], cwd: config.backendDir }
    ]
  },
  'backend-api': {
    name: 'Backend API Tests',
    description: 'Test backend API endpoints (requires running server)',
    commands: [
      { cmd: 'node', args: ['tests/test-api.js'], cwd: config.backendDir }
    ],
    requiresServer: true
  },
  'backend-all': {
    name: 'All Backend Tests',
    description: 'Run comprehensive backend test suite',
    commands: [
      { cmd: 'node', args: ['tests/test-all.js'], cwd: config.backendDir }
    ]
  },
  'integration': {
    name: 'Frontend-Backend Integration Tests',
    description: 'Test API integration between frontend and backend',
    commands: [
      { cmd: 'node', args: ['integration-test.js'], cwd: config.testsDir }
    ],
    requiresServer: true
  },
  'full-stack': {
    name: 'Full Stack Tests',
    description: 'Complete end-to-end testing with both servers running',
    commands: [
      { cmd: 'node', args: ['tests/test-all.js'], cwd: config.backendDir },
      { cmd: 'node', args: ['integration-test.js'], cwd: config.testsDir }
    ],
    requiresServers: true
  }
};

// Utility functions
async function checkFileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function checkServerRunning(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    
    socket.setTimeout(2000);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    
    socket.on('error', () => {
      resolve(false);
    });
    
    socket.connect(port, 'localhost');
  });
}

async function runCommand(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    log(`Running: ${cmd} ${args.join(' ')}`, 'blue');
    
    const child = spawn(cmd, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      ...options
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

async function startServer(type) {
  const servers = {
    backend: {
      cmd: 'npm',
      args: ['start'],
      cwd: config.backendDir,
      port: config.backendPort,
      name: 'Backend Server'
    },
    frontend: {
      cmd: 'npm',
      args: ['dev'],
      cwd: config.frontendDir,
      port: config.frontendPort,
      name: 'Frontend Server'
    }
  };
  
  const server = servers[type];
  if (!server) {
    throw new Error(`Unknown server type: ${type}`);
  }
  
  log(`Starting ${server.name} on port ${server.port}...`, 'yellow');
  
  return new Promise((resolve, reject) => {
    const child = spawn(server.cmd, server.args, {
      cwd: server.cwd,
      stdio: 'pipe',
      shell: process.platform === 'win32'
    });
    
    let output = '';
    let resolved = false;
    
    child.stdout.on('data', (data) => {
      const chunk = data.toString();
      output += chunk;
      process.stdout.write(chunk); // Show server output
      
      // Check for server ready indicators
      if (!resolved && (
        chunk.includes('Server running') || 
        chunk.includes('server running') ||
        chunk.includes(`port ${server.port}`) ||
        chunk.includes('compiled successfully') ||
        chunk.includes('ready in')
      )) {
        resolved = true;
        setTimeout(() => resolve(child), 2000); // Give server time to fully start
      }
    });
    
    child.stderr.on('data', (data) => {
      const chunk = data.toString();
      output += chunk;
      process.stderr.write(chunk); // Show server errors
    });
    
    child.on('error', (error) => {
      if (!resolved) {
        reject(error);
      }
    });
    
    child.on('close', (code) => {
      if (!resolved && code !== 0) {
        reject(new Error(`${server.name} exited with code ${code}`));
      }
    });
    
    // Alternative: Check if port is actually listening
    const checkPort = setInterval(async () => {
      if (!resolved) {
        const isRunning = await checkServerRunning(server.port);
        if (isRunning) {
          resolved = true;
          clearInterval(checkPort);
          clearTimeout(timeout);
          log(`✅ ${server.name} detected on port ${server.port}`, 'green');
          resolve(child);
        }
      }
    }, 1000);
    
    // Timeout after 45 seconds
    const timeout = setTimeout(() => {
      if (!resolved) {
        clearInterval(checkPort);
        child.kill();
        reject(new Error(`${server.name} failed to start within 45 seconds`));
      }
    }, 45000);
  });
}

async function checkPrerequisites() {
  logHeader('Checking Prerequisites');
  
  const checks = [
    {
      name: 'Node.js',
      check: async () => {
        try {
          await runCommand('node', ['--version'], { stdio: 'pipe' });
          return true;
        } catch {
          return false;
        }
      }
    },
    {
      name: 'NPM',
      check: async () => {
        try {
          await runCommand('npm', ['--version'], { stdio: 'pipe' });
          return true;
        } catch {
          return false;
        }
      }
    },
    {
      name: 'Backend Dependencies',
      check: async () => checkFileExists(path.join(config.backendDir, 'node_modules'))
    },
    {
      name: 'Frontend Dependencies',
      check: async () => checkFileExists(path.join(config.frontendDir, 'node_modules'))
    },
    {
      name: 'Backend .env File',
      check: async () => checkFileExists(path.join(config.backendDir, '.env'))
    }
  ];
  
  let allPassed = true;
  
  for (const check of checks) {
    try {
      const result = await check.check();
      if (result) {
        log(`✅ ${check.name}`, 'green');
      } else {
        log(`❌ ${check.name}`, 'red');
        allPassed = false;
      }
    } catch (error) {
      log(`❌ ${check.name}: ${error.message}`, 'red');
      allPassed = false;
    }
  }
  
  return allPassed;
}

async function runTestScenario(scenarioName) {
  const scenario = testScenarios[scenarioName];
  if (!scenario) {
    throw new Error(`Unknown test scenario: ${scenarioName}`);
  }
  
  logHeader(`Running ${scenario.name}`);
  log(scenario.description, 'blue');
  
  let backendServer = null;
  let frontendServer = null;
  
  try {
    // Start servers if required
    if (scenario.requiresServer || scenario.requiresServers) {
      const backendRunning = await checkServerRunning(config.backendPort);
      if (!backendRunning) {
        log('Backend server not running, starting it...', 'yellow');
        backendServer = await startServer('backend');
        log('✅ Backend server started', 'green');
      } else {
        log('✅ Backend server already running', 'green');
      }
    }
    
    if (scenario.requiresServers) {
      const frontendRunning = await checkServerRunning(config.frontendPort);
      if (!frontendRunning) {
        log('Frontend server not running, starting it...', 'yellow');
        frontendServer = await startServer('frontend');
        log('✅ Frontend server started', 'green');
      } else {
        log('✅ Frontend server already running', 'green');
      }
    }
    
    // Wait a bit for servers to be fully ready
    if (backendServer || frontendServer) {
      log('Waiting for servers to be ready...', 'yellow');
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    // Run test commands
    let allPassed = true;
    for (const command of scenario.commands) {
      try {
        await runCommand(command.cmd, command.args, { cwd: command.cwd });
        log(`✅ ${command.cmd} ${command.args.join(' ')} completed`, 'green');
      } catch (error) {
        log(`❌ ${command.cmd} ${command.args.join(' ')} failed: ${error.message}`, 'red');
        allPassed = false;
      }
    }
    
    return allPassed;
    
  } finally {
    // Clean up servers
    if (backendServer) {
      log('Stopping backend server...', 'yellow');
      backendServer.kill();
    }
    if (frontendServer) {
      log('Stopping frontend server...', 'yellow');
      frontendServer.kill();
    }
  }
}

async function installDependencies() {
  logHeader('Installing Dependencies');
  
  try {
    // Install backend dependencies
    log('Installing backend dependencies...', 'yellow');
    await runCommand('npm', ['install'], { cwd: config.backendDir });
    log('✅ Backend dependencies installed', 'green');
    
    // Install frontend dependencies
    log('Installing frontend dependencies...', 'yellow');
    await runCommand('npm', ['install'], { cwd: config.frontendDir });
    log('✅ Frontend dependencies installed', 'green');
    
    return true;
  } catch (error) {
    log(`❌ Dependency installation failed: ${error.message}`, 'red');
    return false;
  }
}

function printUsage() {
  log('\n🚀 CivicVoice Test Runner', 'cyan');
  log('Usage: node scripts/test-runner.js [command] [options]', 'blue');
  log('\nRun from the ROOT directory: c:\\Users\\aksha\\OneDrive\\Documents\\bol-report\\', 'yellow');
  log('\nCommands:', 'yellow');
  log('  check-prereq     Check system prerequisites', 'blue');
  log('  install-deps     Install project dependencies', 'blue');
  log('  backend-unit     Run backend unit tests', 'blue');
  log('  backend-api      Run backend API tests (requires server)', 'blue');
  log('  backend-all      Run all backend tests', 'blue');
  log('  integration      Run frontend-backend integration tests', 'blue');
  log('  full-stack       Run complete end-to-end tests', 'blue');
  log('  list-scenarios   List all available test scenarios', 'blue');
  log('\nOptions:', 'yellow');
  log('  --help, -h       Show this help message', 'blue');
  log('  --verbose, -v    Enable verbose output', 'blue');
  log('\nEnvironment Variables:', 'yellow');
  log('  BACKEND_PORT     Backend server port (default: 5000)', 'blue');
  log('  FRONTEND_PORT    Frontend server port (default: 3000)', 'blue');
  log('  MONGO_URI        MongoDB connection URI', 'blue');
}

function listScenarios() {
  log('\n📋 Available Test Scenarios', 'cyan');
  Object.entries(testScenarios).forEach(([key, scenario]) => {
    log(`\n${key}:`, 'yellow');
    log(`  Name: ${scenario.name}`, 'blue');
    log(`  Description: ${scenario.description}`, 'blue');
    if (scenario.requiresServer) log('  Requires: Backend server', 'magenta');
    if (scenario.requiresServers) log('  Requires: Backend + Frontend servers', 'magenta');
  });
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (!command || command === '--help' || command === '-h') {
    printUsage();
    return;
  }
  
  switch (command) {
    case 'check-prereq':
      const prereqsPassed = await checkPrerequisites();
      if (prereqsPassed) {
        log('\n✅ All prerequisites met!', 'green');
        process.exit(0);
      } else {
        log('\n❌ Some prerequisites failed. Please fix the issues above.', 'red');
        process.exit(1);
      }
      break;
      
    case 'install-deps':
      const depsInstalled = await installDependencies();
      process.exit(depsInstalled ? 0 : 1);
      break;
      
    case 'list-scenarios':
      listScenarios();
      break;
      
    case 'backend-unit':
    case 'backend-api':
    case 'backend-all':
    case 'integration':
    case 'full-stack':
      try {
        log(`\n🚀 Starting ${testScenarios[command].name}`, 'cyan');
        
        // Check prerequisites first
        const prereqsPassed = await checkPrerequisites();
        if (!prereqsPassed) {
          log('\n❌ Prerequisites check failed. Run "npm run test:prereq" for details.', 'red');
          process.exit(1);
        }
        
        const success = await runTestScenario(command);
        
        if (success) {
          log('\n🎉 All tests passed!', 'green');
          process.exit(0);
        } else {
          log('\n❌ Some tests failed. Check the output above for details.', 'red');
          process.exit(1);
        }
      } catch (error) {
        log(`\n❌ Test execution failed: ${error.message}`, 'red');
        process.exit(1);
      }
      break;
      
    default:
      log(`❌ Unknown command: ${command}`, 'red');
      printUsage();
      process.exit(1);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  log('\n\n⚠️ Test runner interrupted by user', 'yellow');
  process.exit(130);
});

process.on('SIGTERM', () => {
  log('\n\n⚠️ Test runner terminated', 'yellow');
  process.exit(143);
});

// Run main function
main().catch((error) => {
  log(`\n❌ Unexpected error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

export {
  runTestScenario,
  checkPrerequisites,
  installDependencies,
  testScenarios
};
