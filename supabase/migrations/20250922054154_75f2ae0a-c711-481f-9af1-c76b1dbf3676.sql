-- Completely fix the infinite recursion by dropping ALL existing policies and recreating them simply
-- Drop all existing policies on admin_users table
DROP POLICY IF EXISTS "Users can manage own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins full access" ON public.admin_users;
DROP POLICY IF EXISTS "Admins can view all admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Allow individual users to read their own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Allow users to insert their own admin record" ON public.admin_users;
DROP POLICY IF EXISTS "Allow users to insert their own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Users can insert their own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Users can update their own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Users can update their own admin records" ON public.admin_users;
DROP POLICY IF EXISTS "Users can view their own admin profile" ON public.admin_users;
DROP POLICY IF EXISTS "Users can view their own admin records" ON public.admin_users;

-- Create simple, non-recursive policies
-- Policy 1: Users can read and modify their own admin record
CREATE POLICY "Own admin record access"
ON public.admin_users
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Policy 2: Super admins can manage all records (using a simple security definer function)
-- First create a simple function that doesn't cause recursion
CREATE OR REPLACE FUNCTION public.is_super_admin_simple()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT CASE 
    WHEN auth.uid() IS NULL THEN FALSE
    ELSE EXISTS (
      SELECT 1 FROM public.admin_users 
      WHERE id = auth.uid() 
      AND role = 'gpn_super_admin'
    )
  END;
$$;

-- Now create the super admin policy using this function
CREATE POLICY "Super admin full access"
ON public.admin_users
FOR ALL
TO authenticated
USING (public.is_super_admin_simple())
WITH CHECK (public.is_super_admin_simple());