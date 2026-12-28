// Runs on Vercel's server. The secret key never reaches the browser.
const URL_ = "https://iqqprkluvkiecplrbhaz.supabase.co";
const ROLES = ["member", "secretary", "accountant", "admin"];

module.exports = async (req, res) => {
  const KEY = process.env.SUPABASE_SECRET_KEY;
  if (!KEY) return res.status(500).json({ error: "SUPABASE_SECRET_KEY is not set in Vercel." });

  async function call(path, method = "GET", body, token = KEY) {
    const r = await fetch(URL_ + path, {
      method,
      headers: { apikey: KEY, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=representation" },
      body: body && JSON.stringify(body)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.msg || data.message || "Request failed");
    return data;
  }

  try {
    // Only a signed-in admin may continue
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Please sign in." });
    const me = await call("/auth/v1/user", "GET", undefined, token);
    const mine = await call("/rest/v1/profiles?select=role&id=eq." + me.id);
    if (mine[0]?.role !== "admin") return res.status(403).json({ error: "Admins only." });

    if (req.method === "GET") return res.json(await call("/rest/v1/profiles?select=id,email,role&order=email"));
    if (req.method !== "POST") return res.status(405).json({ error: "Not allowed." });

    const { action, id, email, password, role } = req.body || {};
    if ((action === "create" || action === "password") && (!password || password.length < 8))
      throw new Error("Password must have at least 8 characters.");
    if ((action === "create" || action === "role") && !ROLES.includes(role)) throw new Error("Choose a role.");
    if (action !== "create" && !/^[0-9a-f-]{36}$/i.test(id || "")) throw new Error("Unknown user.");
    if ((action === "role" || action === "delete") && id === me.id) throw new Error("You cannot change your own admin account here.");

    if (action === "create") {
      const user = await call("/auth/v1/admin/users", "POST", { email, password, email_confirm: true });
      await call("/rest/v1/profiles?id=eq." + user.id, "PATCH", { role });
    } else if (action === "role") await call("/rest/v1/profiles?id=eq." + id, "PATCH", { role });
    else if (action === "password") await call("/auth/v1/admin/users/" + id, "PUT", { password });
    else if (action === "delete") await call("/auth/v1/admin/users/" + id, "DELETE");
    else throw new Error("Unknown action.");
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};
