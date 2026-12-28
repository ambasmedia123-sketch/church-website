const SUPABASE_URL = "https://iqqprkluvkiecplrbhaz.supabase.co";
const SUPABASE_KEY = "sb_publishable_tL3uNT2AonczaxzMVkJcjA_RpZhcVoP"; // never the secret or service_role key
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

async function getRole(userId) {
  const { data } = await db.from("profiles").select("role").eq("id", userId).single();
  return data?.role;
}
