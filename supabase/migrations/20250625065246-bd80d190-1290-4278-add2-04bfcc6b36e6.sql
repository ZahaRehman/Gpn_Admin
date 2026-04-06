
-- Enable RLS on listings table if not already enabled
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Enable RLS on listing_details table if not already enabled
ALTER TABLE public.listing_details ENABLE ROW LEVEL SECURITY;

-- Create policy to allow admins to view all listings
CREATE POLICY "Admins can view all listings" 
ON public.listings 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_users 
    WHERE admin_users.id = auth.uid()
  )
);

-- Create policy to allow admins to view all listing details
CREATE POLICY "Admins can view all listing details" 
ON public.listing_details 
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.admin_users 
    WHERE admin_users.id = auth.uid()
  )
);

-- Create policy to allow agencies to view their own listings
CREATE POLICY "Agencies can view their own listings" 
ON public.listings 
FOR SELECT 
TO authenticated
USING (agency_id = get_agency_id_by_email());

-- Create policy to allow agencies to view their own listing details
CREATE POLICY "Agencies can view their own listing details" 
ON public.listing_details 
FOR SELECT 
TO authenticated
USING (
  listing_id IN (
    SELECT id FROM public.listings 
    WHERE agency_id = get_agency_id_by_email()
  )
);
