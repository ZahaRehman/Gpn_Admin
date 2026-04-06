-- Fix critical security vulnerability: Remove the all_access_policy on admin_users table
-- This policy allows unrestricted access to sensitive admin data including emails and names

DROP POLICY IF EXISTS "all_access_policy" ON public.admin_users;

-- Verify we still have proper access controls in place:
-- 1. Super admins can manage all profiles (via get_current_admin_role function)
-- 2. Users can view/update their own admin profile (via auth.uid() = id)
-- 3. Admins can view all admin users (via get_current_admin_role function)
-- These existing policies provide the necessary access without the security risk