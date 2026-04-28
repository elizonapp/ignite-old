#!/usr/bin/env node

/**
 * IPv4 Management System Test Runner
 * 
 * This script runs all IPv4 management tests and provides detailed reporting.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  testPattern: '**/__tests__/**/*ipv4*.test.{ts,tsx}',
  coveragePattern: 'lib/**/*.{ts,tsx}',
  testTimeout: 30000,
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};

// Test categories
const TEST_CATEGORIES = [
  {
    name: 'Core Services',
    pattern: '**/__tests__/lib/*.test.ts',
    description: 'Tests for core IPv4 management services'
  },
  {
    name: 'API Routes',
    pattern: '**/__tests__/api/**/*.test.ts',
    description: 'Tests for API endpoints'
  },
  {
    name: 'Integration Tests',
    pattern: '**/__tests__/ipv4-management.test.ts',
    description: 'Integration tests for the entire system'
  }
];

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

// Utility functions
function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logHeader(message) {
  log(`\n${colors.bright}${colors.cyan}${'='.repeat(60)}${colors.reset}`);
  log(`${colors.bright}${colors.cyan}${message}${colors.reset}`);
  log(`${colors.bright}${colors.cyan}${'='.repeat(60)}${colors.reset}\n`);
}

function logSection(message) {
  log(`\n${colors.bright}${colors.blue}${message}${colors.reset}`);
  log(`${colors.blue}${'-'.repeat(message.length)}${colors.reset}`);
}

function logSuccess(message) {
  log(`${colors.green}✓ ${message}${colors.reset}`);
}

function logError(message) {
  log(`${colors.red}✗ ${message}${colors.reset}`);
}

function logWarning(message) {
  log(`${colors.yellow}⚠ ${message}${colors.reset}`);
}

function logInfo(message) {
  log(`${colors.cyan}ℹ ${message}${colors.reset}`);
}

// Test runner functions
function runTests(category = null) {
  try {
    logHeader('IPv4 Management System Test Runner');
    
    if (category) {
      logInfo(`Running tests for category: ${category}`);
    } else {
      logInfo('Running all IPv4 management tests');
    }

    // Check if Jest is available
    try {
      execSync('npx jest --version', { stdio: 'pipe' });
    } catch (error) {
      logError('Jest is not available. Please install it first: npm install --save-dev jest');
      process.exit(1);
    }

    // Run tests
    const testPattern = category 
      ? TEST_CATEGORIES.find(c => c.name === category)?.pattern || TEST_CONFIG.testPattern
      : TEST_CONFIG.testPattern;

    logInfo(`Test pattern: ${testPattern}`);
    logInfo(`Test timeout: ${TEST_CONFIG.testTimeout}ms`);

    const command = [
      'npx jest',
      `--testPathPattern="${testPattern}"`,
      `--testTimeout=${TEST_CONFIG.testTimeout}`,
      '--verbose',
      '--detectOpenHandles',
      '--forceExit',
      '--coverage',
      `--collectCoverageFrom="${TEST_CONFIG.coveragePattern}"`,
      '--coverageReporters=text',
      '--coverageReporters=html',
      '--coverageReporters=json'
    ].join(' ');

    logInfo(`Running command: ${command}`);
    
    const result = execSync(command, { 
      stdio: 'pipe',
      encoding: 'utf8',
      cwd: process.cwd()
    });

    logSuccess('Tests completed successfully');
    log(result);

    // Check coverage
    checkCoverage();

    return true;
  } catch (error) {
    logError('Tests failed');
    log(error.stdout || error.message);
    return false;
  }
}

function checkCoverage() {
  try {
    const coveragePath = path.join(process.cwd(), 'coverage', 'coverage-summary.json');
    
    if (fs.existsSync(coveragePath)) {
      const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
      const globalCoverage = coverage.total;
      
      logSection('Coverage Report');
      
      const metrics = ['lines', 'statements', 'functions', 'branches'];
      let allPassed = true;
      
      for (const metric of metrics) {
        const percentage = globalCoverage[metric].pct;
        const threshold = TEST_CONFIG.coverageThreshold.global[metric];
        
        if (percentage >= threshold) {
          logSuccess(`${metric}: ${percentage}% (threshold: ${threshold}%)`);
        } else {
          logError(`${metric}: ${percentage}% (threshold: ${threshold}%)`);
          allPassed = false;
        }
      }
      
      if (allPassed) {
        logSuccess('All coverage thresholds met');
      } else {
        logWarning('Some coverage thresholds not met');
      }
    }
  } catch (error) {
    logWarning('Could not read coverage report');
  }
}

function runSpecificTest(testFile) {
  try {
    logHeader(`Running Specific Test: ${testFile}`);
    
    const command = [
      'npx jest',
      testFile,
      '--verbose',
      '--detectOpenHandles',
      '--forceExit'
    ].join(' ');

    logInfo(`Running command: ${command}`);
    
    const result = execSync(command, { 
      stdio: 'pipe',
      encoding: 'utf8',
      cwd: process.cwd()
    });

    logSuccess('Test completed successfully');
    log(result);

    return true;
  } catch (error) {
    logError('Test failed');
    log(error.stdout || error.message);
    return false;
  }
}

function listTestFiles() {
  logHeader('Available Test Files');
  
  const testDir = path.join(process.cwd(), '__tests__');
  
  if (!fs.existsSync(testDir)) {
    logWarning('Test directory not found');
    return;
  }

  function findTestFiles(dir, prefix = '') {
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        findTestFiles(fullPath, `${prefix}${file}/`);
      } else if (file.endsWith('.test.ts') || file.endsWith('.test.tsx')) {
        logInfo(`${prefix}${file}`);
      }
    }
  }

  findTestFiles(testDir);
}

function showHelp() {
  logHeader('IPv4 Management System Test Runner Help');
  
  log('Usage: node scripts/run-ipv4-tests.js [options]');
  log('');
  log('Options:');
  log('  --help, -h          Show this help message');
  log('  --list, -l          List all available test files');
  log('  --category, -c      Run tests for a specific category');
  log('  --file, -f          Run a specific test file');
  log('  --watch, -w         Run tests in watch mode');
  log('  --coverage, -cov    Generate coverage report only');
  log('');
  log('Categories:');
  TEST_CATEGORIES.forEach(category => {
    log(`  ${category.name.padEnd(20)} ${category.description}`);
  });
  log('');
  log('Examples:');
  log('  node scripts/run-ipv4-tests.js');
  log('  node scripts/run-ipv4-tests.js --category "Core Services"');
  log('  node scripts/run-ipv4-tests.js --file "__tests__/lib/ipv4-proxmox.test.ts"');
  log('  node scripts/run-ipv4-tests.js --watch');
}

function runWatchMode() {
  try {
    logHeader('Running Tests in Watch Mode');
    
    const command = [
      'npx jest',
      `--testPathPattern="${TEST_CONFIG.testPattern}"`,
      '--watch',
      '--verbose'
    ].join(' ');

    logInfo(`Running command: ${command}`);
    
    execSync(command, { 
      stdio: 'inherit',
      cwd: process.cwd()
    });
  } catch (error) {
    logError('Watch mode failed');
    process.exit(1);
  }
}

function generateCoverageReport() {
  try {
    logHeader('Generating Coverage Report');
    
    const command = [
      'npx jest',
      `--testPathPattern="${TEST_CONFIG.testPattern}"`,
      '--coverage',
      `--collectCoverageFrom="${TEST_CONFIG.coveragePattern}"`,
      '--coverageReporters=html',
      '--coverageReporters=json',
      '--coverageReporters=text',
      '--passWithNoTests'
    ].join(' ');

    logInfo(`Running command: ${command}`);
    
    const result = execSync(command, { 
      stdio: 'pipe',
      encoding: 'utf8',
      cwd: process.cwd()
    });

    logSuccess('Coverage report generated');
    log(result);

    // Open coverage report in browser
    const coveragePath = path.join(process.cwd(), 'coverage', 'index.html');
    if (fs.existsSync(coveragePath)) {
      logInfo(`Coverage report available at: ${coveragePath}`);
    }
  } catch (error) {
    logError('Coverage report generation failed');
    log(error.stdout || error.message);
  }
}

// Main execution
function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    showHelp();
    return;
  }

  if (args.includes('--list') || args.includes('-l')) {
    listTestFiles();
    return;
  }

  if (args.includes('--watch') || args.includes('-w')) {
    runWatchMode();
    return;
  }

  if (args.includes('--coverage') || args.includes('-cov')) {
    generateCoverageReport();
    return;
  }

  const categoryIndex = args.findIndex(arg => arg === '--category' || arg === '-c');
  if (categoryIndex !== -1 && args[categoryIndex + 1]) {
    const category = args[categoryIndex + 1];
    runTests(category);
    return;
  }

  const fileIndex = args.findIndex(arg => arg === '--file' || arg === '-f');
  if (fileIndex !== -1 && args[fileIndex + 1]) {
    const testFile = args[fileIndex + 1];
    runSpecificTest(testFile);
    return;
  }

  // Default: run all tests
  runTests();
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = {
  runTests,
  runSpecificTest,
  listTestFiles,
  runWatchMode,
  generateCoverageReport,
  TEST_CONFIG,
  TEST_CATEGORIES
};
