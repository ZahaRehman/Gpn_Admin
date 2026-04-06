-- Add a permissive INSERT policy to allow users to create their own admin record during registration
CREATE POLICY "Users can insert their own admin record"
ON public.admin_users
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);