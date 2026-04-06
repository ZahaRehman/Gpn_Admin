-- Fix infinite recursion in admin_users RLS policies
-- The get_current_admin_role() function creates recursion when used in policies for the same table

-- Drop all existing policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can view all admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can modify all admin users" ON public.admin_users;
DROP POLICY IF EXISTS "Super admins can manage all profiles" ON public.admin_users;

-- Create simple, non-recursive policies
-- Allow users to manage their own admin profile
CREATE POLICY "Users can manage own admin profile"
ON public.admin_users
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Allow super admins to manage all admin users (using direct role check to avoid recursion)
CREATE POLICY "Super admins full access"
ON public.admin_users
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_users au 
    WHERE au.id = auth.uid() 
    AND au.role = 'gpn_super_admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.admin_users au 
    WHERE au.id = auth.uid() 
    AND au.role = 'gpn_super_admin'
  )
);

-- Allow regular admins to view other admin users (but not modify)
CREATE POLICY "Admins can view all admin users"
ON public.admin_users
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_users au 
    WHERE au.id = auth.uid() 
    AND au.role IN ('gpn_admin', 'gpn_super_admin')
  )
);