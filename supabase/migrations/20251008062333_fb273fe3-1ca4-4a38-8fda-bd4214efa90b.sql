-- Add foreign key constraint from subscriptions.agency_id to agency_users.id
ALTER TABLE public.subscriptions
ADD CONSTRAINT fk_subscriptions_agency_id 
FOREIGN KEY (agency_id) 
REFERENCES public.agency_users(id) 
ON DELETE CASCADE;