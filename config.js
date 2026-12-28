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

// Public navigation menu
(function () {
  if (!/(^\/$|\/(index|page|news|login)(\.html)?$)/.test(location.pathname)) return;
  const links = [["Home", "index.html"], ["About the Church", "page.html?p=about"], ["Leadership", "page.html?p=leadership"],
    ["Departments", "page.html?p=departments"], ["Programmes & Events", "news.html#events"], ["News & Announcements", "news.html#news"],
    ["Gallery", "gallery.html"], ["Online Giving", "page.html?p=giving"], ["Contact Us", "page.html?p=contact"],
    ["Member Portal", "login.html?role=member"], ["Administration Portal", "page.html?p=admin"]];
  const style = document.createElement("style");
  style.textContent = "#site-nav{background:var(--dark,#0b0f4d);padding:6px 4%;display:flex;flex-wrap:wrap;justify-content:center;gap:2px}" +
    "#site-nav a{color:#fff;text-decoration:none;font-size:14px;font-weight:600;padding:8px 10px}" +
    "#site-nav button{display:none}.top nav{display:none!important}" +
    "@media(max-width:700px){#site-nav{flex-direction:column}#site-nav button{display:block}#site-nav:not(.open) a{display:none}}";
  document.head.append(style);
  const nav = document.createElement("div");
  nav.id = "site-nav";
  const button = document.createElement("button");
  button.textContent = "☰ Menu";
  button.onclick = () => nav.classList.toggle("open");
  nav.append(button);
  links.forEach(([text, href]) => {
    const a = document.createElement("a");
    a.textContent = text;
    a.href = href;
    nav.append(a);
  });
  document.body.prepend(nav);
})();

// Home page: see-through bar lying over the picture
(function () {
  const top = document.querySelector("body.home .top"), nav = document.getElementById("site-nav");
  if (!top || !nav) return;
  const wrap = document.createElement("div");
  wrap.id = "overlay";
  wrap.append(nav, top);
  document.body.prepend(wrap);
  const style = document.createElement("style");
  style.textContent = "#overlay{position:absolute;top:0;left:0;right:0;z-index:5;background:linear-gradient(rgba(0,0,0,.6),transparent);text-shadow:0 1px 4px #000}" +
    "#overlay #site-nav,#overlay .top{background:transparent;border:0}" +
    "#overlay #site-nav.open{background:rgba(0,0,0,.85)}" +
    ".home .hero{min-height:100vh}";
  document.head.append(style);
})();
