-- Add RLS policy to allow admins to view all subscriptions
CREATE POLICY "Admins can view all subscriptions"
ON public.subscriptions
FOR SELECT
USING (get_current_admin_role() = ANY (ARRAY['gpn_admin'::text, 'gpn_super_admin'::text]));