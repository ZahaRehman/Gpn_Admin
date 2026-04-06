-- Add setup_paid boolean column to subscriptions table
ALTER TABLE public.subscriptions 
ADD COLUMN setup_paid boolean DEFAULT false;