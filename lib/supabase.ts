import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Next.js only inlines these when each is written out in full. Both are public values; row level security protects the data.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True when this build has a Supabase project to talk to. Without one, the app is the browser-only preview. */
export const CLOUD = Boolean(url && key);
let client: SupabaseClient | null = null;
export const supabase = () => (client ??= createClient(url!, key!));
