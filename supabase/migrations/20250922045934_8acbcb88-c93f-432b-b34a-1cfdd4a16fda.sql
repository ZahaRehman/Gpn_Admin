-- Update RLS policies to use admin_users table instead of user_metadata

-- Drop existing policies that use user_metadata
DROP POLICY IF EXISTS "Admins can read all agency users" ON public.agency_users;
DROP POLICY IF EXISTS "Admins can update all agency users" ON public.agency_users;
DROP POLICY IF EXISTS "Admins can view all listings" ON public.listings;
DROP POLICY IF EXISTS "Admins can view all listing details" ON public.listing_details;

-- Create new policies using the get_current_admin_role function
CREATE POLICY "Admins can read all agency users" 
ON public.agency_users 
FOR SELECT 
USING (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'));

CREATE POLICY "Admins can update all agency users" 
ON public.agency_users 
FOR UPDATE 
USING (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'));

CREATE POLICY "Admins can view all listings" 
ON public.listings 
FOR SELECT 
USING (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'));

CREATE POLICY "Admins can view all listing details" 
ON public.listing_details 
FOR SELECT 
USING (get_current_admin_role() IN ('gpn_admin', 'gpn_super_admin'));