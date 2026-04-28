-- Manual User Activation Script
-- Use this to manually activate a user account for testing purposes

-- Replace 'your-email@example.com' with the actual email address

-- Method 1: Activate specific user by email
UPDATE "User" 
SET 
  "isActive" = true, 
  "isEmailVerified" = true 
WHERE email = 'your-email@example.com';

-- Method 2: Activate most recently created user
UPDATE "User" 
SET 
  "isActive" = true, 
  "isEmailVerified" = true 
WHERE id = (
  SELECT id FROM "User" 
  ORDER BY "createdAt" DESC 
  LIMIT 1
);

-- Check user status
SELECT 
  id,
  email,
  "firstName",
  "lastName",
  "isActive",
  "isEmailVerified",
  "createdAt"
FROM "User"
WHERE email = 'your-email@example.com';

-- List all inactive users
SELECT 
  id,
  email,
  "firstName",
  "lastName",
  "isActive",
  "isEmailVerified",
  "createdAt"
FROM "User"
WHERE "isActive" = false
ORDER BY "createdAt" DESC;

