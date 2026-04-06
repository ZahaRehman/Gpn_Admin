-- Fix security vulnerability: Remove public access to admin registration codes
-- The current policies allow anyone to read all registration codes, exposing sensitive data

-- Drop all overly permissive policies
DROP POLICY IF EXISTS "Allow checking registration codes anonymously" ON public.admin_registration_codes;
DROP POLICY IF EXISTS "Anyone can check registration codes" ON public.admin_registration_codes;
DROP POLICY IF EXISTS "Authenticated users can check registration codes" ON public.admin_registration_codes;
DROP POLICY IF EXISTS "Allow marking registration codes as used" ON public.admin_registration_codes;

-- Keep the admin management policy (it's already secure)
-- "Only admins can modify registration codes" policy already exists and is secure

-- Create secure policy for registration code validation during signup
-- This allows checking if a specific code exists without exposing all codes
CREATE POLICY "Allow validation of specific registration codes during signup" 
ON public.admin_registration_codes 
FOR SELECT 
USING (
  -- Only allow checking if the code matches what's being queried
  -- This prevents enumeration of all codes
  code = current_setting('request.jwt.claims', true)::json->>'registration_code'
  OR
  -- Allow admins to view all codes for management
  (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'))
);

-- Create secure policy for updating registration codes during signup
CREATE POLICY "Allow marking specific registration codes as used during signup" 
ON public.admin_registration_codes 
FOR UPDATE 
USING (
  -- Only allow updating the code being used for registration
  code = current_setting('request.jwt.claims', true)::json->>'registration_code'
  OR
  -- Allow admins to update any codes
  (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'))
);