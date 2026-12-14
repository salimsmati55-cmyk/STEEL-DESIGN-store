// Optional shared Supabase client module for STEEL DESIGN Store.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cfg = window.STEEL_DESIGN_SUPABASE;
if (!cfg?.url || !cfg?.publishableKey) throw new Error("Supabase config is missing");
export const supabase = createClient(cfg.url, cfg.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
