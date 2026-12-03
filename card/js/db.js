import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { auth } from "./auth.js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export function supabaseIsConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export const supabase = supabaseIsConfigured()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      accessToken: async () => auth ? (await auth.currentUser?.getIdToken()) ?? null : null,
    })
  : null;

export async function ensureProfile(user) {
  if (!supabase || !user) return null;
  const profile = {
    id: user.uid,
    phone: user.phoneNumber || null,
  };
  const { data, error } = await supabase
    .from("profiles")
    .upsert(profile, { onConflict: "id" })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getActiveProducts() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("products")
    .select("id,name,description,price,category,image_url")
    .eq("active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getOwnOrders() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("orders")
    .select("id,items,total,status,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getOwnCard() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("loyalty_cards")
    .select("stamps,stamps_required,completed")
    .eq("completed", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function isAdmin() {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw error;
  return Boolean(data);
}

export async function getAdminProducts() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("products")
    .select("id,name,description,price,category,image_url,active")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveProduct(product) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const payload = {
    name: product.name,
    description: product.description,
    price: Number(product.price),
    category: product.category,
    image_url: product.image_url || null,
    active: Boolean(product.active),
  };
  const query = product.id
    ? supabase.from("products").update(payload).eq("id", product.id)
    : supabase.from("products").insert(payload);
  const { error } = await query;
  if (error) throw error;
}

export async function getAdminOrders() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("orders")
    .select("id,user_id,items,total,status,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateOrderStatus(id, status) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function getStampSetting() {
  if (!supabase) return 10;
  const { data, error } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "stamps_required")
    .single();
  if (error) throw error;
  return Number(data?.value) || 10;
}

export async function saveStampSetting(value) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase
    .from("settings")
    .upsert({ key: "stamps_required", value: String(value) });
  if (error) throw error;
}

export async function getAdminCustomers() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("profiles")
    .select("id,phone,name,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getAdminLoyaltyCards() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("loyalty_cards")
    .select("id,user_id,stamps,stamps_required,completed,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function listProductImages() {
  if (!supabase) return [];
  const { data, error } = await supabase.storage
    .from("product-images")
    .list("", { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw error;
  return data || [];
}

export async function uploadProductImage(file) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

export async function deleteProductImage(path) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.storage
    .from("product-images")
    .remove([path]);
  if (error) throw error;
}
