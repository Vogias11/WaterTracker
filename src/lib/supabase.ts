// src/lib/supabase.ts
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

// Get these from your Supabase project dashboard
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://hvshitxgqtlgcmbllkjn.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2c2hpdHhncXRsZ2NtYmxsa2puIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxNjY5NjAsImV4cCI6MjA3MDc0Mjk2MH0.XOfitEeS5a8KHEOmcvdnaXoN8bsBHMr_Zp5aBz4Hwp0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);