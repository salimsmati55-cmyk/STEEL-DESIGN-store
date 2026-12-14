// STEEL DESIGN Store — Supabase browser client
// Load supabase/config.js before this file. Uses only the public publishable key.
// All privileged operations are protected by Supabase Row Level Security.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cfg = window.STEEL_DESIGN_SUPABASE;
if (!cfg?.url || !cfg?.publishableKey) {
  throw new Error("Supabase configuration is missing. Load supabase/config.js first.");
}

export const supabase = createClient(cfg.url, cfg.publishableKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export async function signInAdmin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (data.user?.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    throw new Error("This account does not have administrator access.");
  }
  return data;
}

export async function signOutAdmin() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentAdmin() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user?.app_metadata?.role === "admin" ? user : null;
}

export async function listProducts({ includeInactive = false } = {}) {
  let query = supabase.from("products").select("*").order("sort_order").order("created_at");
  if (!includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function saveProduct(product) {
  if (!(await getCurrentAdmin())) throw new Error("Administrator sign-in required.");
  const payload = {
    slug: product.slug,
    category: product.category,
    name_fr: product.name_fr,
    name_ar: product.name_ar ?? "",
    name_en: product.name_en ?? "",
    description_fr: product.description_fr ?? "",
    description_ar: product.description_ar ?? "",
    description_en: product.description_en ?? "",
    image_path: product.image_path ?? null,
    is_active: product.is_active !== false,
    sort_order: Number(product.sort_order ?? 0)
  };
  const query = product.id
    ? supabase.from("products").update(payload).eq("id", product.id).select().single()
    : supabase.from("products").insert(payload).select().single();
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function deleteProduct(id) {
  if (!(await getCurrentAdmin())) throw new Error("Administrator sign-in required.");
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadProductImage(file) {
  if (!(await getCurrentAdmin())) throw new Error("Administrator sign-in required.");
  if (!file || !file.type?.startsWith("image/")) throw new Error("Choose an image file.");
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("product-images").upload(path, file, {
    upsert: false, contentType: file.type
  });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function submitQuoteRequest(request) {
  const payload = {
    customer_name: String(request.customer_name ?? "").trim(),
    customer_phone: String(request.customer_phone ?? "").trim() || null,
    customer_email: String(request.customer_email ?? "").trim() || null,
    preferred_language: ["fr", "ar", "en"].includes(request.preferred_language)
      ? request.preferred_language : "fr",
    message: String(request.message ?? ""),
    items: Array.isArray(request.items) ? request.items : []
  };
  const { data, error } = await supabase.from("quote_requests").insert(payload).select("id,created_at").single();
  if (error) throw error;
  return data;
}

export async function listQuoteRequests() {
  if (!(await getCurrentAdmin())) throw new Error("Administrator sign-in required.");
  const { data, error } = await supabase.from("quote_requests").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function updateQuoteRequestStatus(id, status) {
  if (!(await getCurrentAdmin())) throw new Error("Administrator sign-in required.");
  const allowed = ["new", "contacted", "quoted", "closed"];
  if (!allowed.includes(status)) throw new Error("Invalid request status.");
  const { data, error } = await supabase.from("quote_requests").update({ status }).eq("id", id).select().single();
  if (error) throw error;
  return data;
}
