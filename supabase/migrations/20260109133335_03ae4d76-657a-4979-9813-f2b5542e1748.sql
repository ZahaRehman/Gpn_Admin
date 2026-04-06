-- Add needs_rea_resubmission flag to listings table
ALTER TABLE public.listings 
ADD COLUMN needs_rea_resubmission boolean NOT NULL DEFAULT false;