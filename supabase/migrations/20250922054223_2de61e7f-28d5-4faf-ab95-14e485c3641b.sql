-- Fix the function search path warning
CREATE OR REPLACE FUNCTION public.is_super_admin_simple()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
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