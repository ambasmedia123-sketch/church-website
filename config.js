const SUPABASE_URL = "https://iqqprkluvkiecplrbhaz.supabase.co";
const SUPABASE_KEY = "sb_publishable_tL3uNT2AonczaxzMVkJcjA_RpZhcVoP"; // never the secret or service_role key
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

async function getRole(userId) {
  const { data } = await db.from("profiles").select("role").eq("id", userId).single();
  return data?.role;
}

// Apply the admin's appearance settings on every page
let slideTimer;
async function applyTheme() {
  const { data: s } = await db.from("site_settings").select("*").eq("id", 1).single();
  if (!s) return;
  const root = document.documentElement.style;
  root.setProperty("--primary", s.primary_color);
  root.setProperty("--accent", s.accent_color);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=" + s.font.replaceAll(" ", "+") + ":wght@400;700&display=swap";
  document.head.append(link);
  root.setProperty("--font", '"' + s.font + '"');
  if (s.logo_url) {
    root.setProperty("--logo", 'url("' + s.logo_url + '")');
    document.querySelectorAll("img.logo").forEach(i => i.src = s.logo_url);
  }
  const hero = document.querySelector(".hero");
  clearInterval(slideTimer);
  if (hero && s.slides.length) {
    let n = 0;
    const show = () => hero.style.setProperty("--slide", 'url("' + s.slides[n++ % s.slides.length] + '")');
    show();
    slideTimer = setInterval(show, 5000);
  }
}
applyTheme();
