#!/usr/bin/env node

/**
 * Cleanup script for unactivated users
 * 
 * This script removes users who:
 * - Have not verified their email (isEmailVerified = false)
 * - Were created more than 90 days ago
 * - Have no critical data that would prevent deletion
 * 
 * Usage:
 * node scripts/cleanup-unactivated-users.js [--dry-run] [--days=90] [--verbose]
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const verbose = args.includes('--verbose');
const daysArg = args.find(arg => arg.startsWith('--days='));
const daysThreshold = daysArg ? parseInt(daysArg.split('=')[1]) : 90;

async function log(message, isVerbose = false) {
  if (!isVerbose || verbose) {
    console.log(`[${new Date().toISOString()}] ${message}`);
  }
}

async function findUnactivatedUsers() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);
  
  await log(`Looking for unactivated users created before ${cutoffDate.toISOString()}`, true);
  
  const users = await prisma.user.findMany({
    where: {
      isEmailVerified: false,
      createdAt: {
        lt: cutoffDate
      }
    },
    include: {
      services: true,
      invoices: true,
      tickets: true,
      transactions: true,
      files: true,
      _count: {
        select: {
          sessions: true,
          emailVerificationTokens: true,
          passwordResetTokens: true
        }
      }
    }
  });
  
  await log(`Found ${users.length} unactivated users older than ${daysThreshold} days`, true);
  return users;
}

async function checkUserSafetyForDeletion(user) {
  // Check if user has any critical data that should prevent deletion
  const hasServices = user.services && user.services.length > 0;
  const hasInvoices = user.invoices && user.invoices.length > 0;
  const hasTickets = user.tickets && user.tickets.length > 0;
  const hasTransactions = user.transactions && user.transactions.length > 0;
  const hasFiles = user.files && user.files.length > 0;
  
  const issues = [];
  
  if (hasServices) {
    issues.push(`${user.services.length} services`);
  }
  if (hasInvoices) {
    issues.push(`${user.invoices.length} invoices`);
  }
  if (hasTickets) {
    issues.push(`${user.tickets.length} tickets`);
  }
  if (hasTransactions) {
    issues.push(`${user.transactions.length} transactions`);
  }
  if (hasFiles) {
    issues.push(`${user.files.length} files`);
  }
  
  const isSafeToDelete = issues.length === 0;
  
  if (!isSafeToDelete) {
    await log(`User ${user.email} (${user.id}) has critical data: ${issues.join(', ')}`, true);
  }
  
  return {
    safe: isSafeToDelete,
    issues: issues,
    relatedData: {
      sessions: user._count.sessions,
      emailVerificationTokens: user._count.emailVerificationTokens,
      passwordResetTokens: user._count.passwordResetTokens
    }
  };
}

async function deleteUser(user) {
  try {
    // Delete user - this will cascade delete related sessions, tokens, etc.
    await prisma.user.delete({
      where: { id: user.id }
    });
    
    await log(`✅ Deleted user: ${user.email} (${user.id}) - Created: ${user.createdAt.toISOString()}`);
    return true;
  } catch (error) {
    await log(`❌ Failed to delete user ${user.email} (${user.id}): ${error.message}`);
    return false;
  }
}

async function cleanupUnactivatedUsers() {
  try {
    await log(`Starting cleanup of unactivated users (${isDryRun ? 'DRY RUN' : 'LIVE RUN'})`);
    await log(`Threshold: ${daysThreshold} days`);
    
    const users = await findUnactivatedUsers();
    
    if (users.length === 0) {
      await log('No unactivated users found for cleanup');
      return;
    }
    
    let deletedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    
    for (const user of users) {
      const safety = await checkUserSafetyForDeletion(user);
      
      if (!safety.safe) {
        await log(`⚠️  Skipping user ${user.email} (${user.id}) - has critical data: ${safety.issues.join(', ')}`);
        skippedCount++;
        continue;
      }
      
      await log(`📋 User ${user.email} (${user.id}) - Safe to delete`, true);
      await log(`   Related data: ${JSON.stringify(safety.relatedData)}`, true);
      
      if (!isDryRun) {
        const success = await deleteUser(user);
        if (success) {
          deletedCount++;
        } else {
          errorCount++;
        }
      } else {
        await log(`🔍 DRY RUN: Would delete user ${user.email} (${user.id})`);
        deletedCount++;
      }
    }
    
    await log(`\n📊 Cleanup Summary:`);
    await log(`   Users processed: ${users.length}`);
    await log(`   Users deleted: ${deletedCount}`);
    await log(`   Users skipped: ${skippedCount}`);
    await log(`   Errors: ${errorCount}`);
    
    if (isDryRun) {
      await log(`\n🔍 This was a dry run. No actual deletions were performed.`);
      await log(`   Run without --dry-run to perform actual cleanup.`);
    }
    
  } catch (error) {
    await log(`💥 Fatal error during cleanup: ${error.message}`);
    throw error;
  }
}

// Main execution
async function main() {
  try {
    await cleanupUnactivatedUsers();
  } catch (error) {
    console.error('Cleanup failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Only run if this script is executed directly
if (require.main === module) {
  main();
}

module.exports = {
  cleanupUnactivatedUsers,
  findUnactivatedUsers,
  checkUserSafetyForDeletion,
  deleteUser
};