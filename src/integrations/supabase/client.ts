
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sahgcaxuhpcuxnnjkdjm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhaGdjYXh1aHBjdXhubmprZGptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDQxODEwODcsImV4cCI6MjA1OTc1NzA4N30.kMIZ8l3kTPDn8c0mQp7b0JTUSBL6_TvLSDcbduQL7-Y';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
