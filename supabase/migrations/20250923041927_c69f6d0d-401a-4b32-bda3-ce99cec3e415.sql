-- Add RLS policies for processing_file_summary table
CREATE POLICY "Admins can view all processing file summaries" 
ON public.processing_file_summary 
FOR SELECT 
USING (get_current_admin_role() = ANY (ARRAY['gpn_admin'::text, 'gpn_super_admin'::text]));

CREATE POLICY "Agencies can view their own processing file summaries" 
ON public.processing_file_summary 
FOR SELECT 
USING (agency_id IN ( SELECT agency_users.id
   FROM agency_users
  WHERE (agency_users.email = (auth.jwt() ->> 'email'::text))));

-- Add admin RLS policy for agency_product_uploadsession table
CREATE POLICY "Admins can view all upload sessions" 
ON public.agency_product_uploadsession 
FOR SELECT 
USING (get_current_admin_role() = ANY (ARRAY['gpn_admin'::text, 'gpn_super_admin'::text]));