-- SQL Script to safely clean/truncate all user, affiliate, course, and financial data
-- Preserves Super Admin account

TRUNCATE TABLE 
    "PasswordResetToken",
    "Payout",
    "Commission",
    "AffiliateClick",
    "AffiliateLink",
    "Payment",
    "OrderItem",
    "Order",
    "Enrollment",
    "MarketerProfile",
    "AffiliateApplication",
    "CourseModule",
    "Course",
    "CourseCategory",
    "Product",
    "ProductCategory"
CASCADE;

-- Delete all users except Super Admin
DELETE FROM "User" WHERE "role" != 'ADMIN';
