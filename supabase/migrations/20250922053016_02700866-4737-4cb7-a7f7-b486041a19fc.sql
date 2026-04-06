-- Fix security vulnerability: Remove overly permissive policy on admin_users table
-- This policy was allowing all authenticated users to view sensitive admin data

DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON public.admin_users;

-- Verify we still have proper access controls in place:
-- 1. Admins and super admins can view all admin users (via get_current_admin_role function)
-- 2. Individual users can view their own admin profile (via auth.uid() = id)
-- These existing policies provide the necessary access without the security risk