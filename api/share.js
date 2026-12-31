// Runs on Vercel. Shows pictures only to someone holding a valid share link.
const URL_ = "https://iqqprkluvkiecplrbhaz.supabase.co";

module.exports = async (req, res) => {
  const KEY = process.env.SUPABASE_SECRET_KEY;
  if (!KEY) return res.status(500).json({ error: "The server is not set up." });
  res.setHeader("Cache-Control", "no-store");

  async function call(path, body) {
    const r = await fetch(URL_ + path, {
      method: body ? "POST" : "GET",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: body && JSON.stringify(body)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status + " " + path.split("?")[0] + " " + (data.message || data.error || ""));
    return data;
  }

  try {
    const { t, album } = req.query;
    const gone = () => res.status(404).json({ error: "This link is not valid or has ended." });
    if (!/^[0-9a-f-]{36}$/i.test(t || "")) return gone();
    const [share] = await call("/rest/v1/shares?token=eq." + t);
    const today = new Date().toISOString().slice(0, 10);
    if (!share || (share.expires_on && share.expires_on < today)) return gone();

    const only = share.album_id ? "&id=eq." + share.album_id : "";
    const albums = await call("/rest/v1/albums?select=id,title&order=created_at.desc" + only);
    const chosen = albums.find(a => String(a.id) === album) || albums[0];
    let photos = [];
    if (chosen) {
      const rows = await call("/rest/v1/photos?select=path&order=id&album_id=eq." + chosen.id);
      if (rows.length) {
        const signed = await call("/storage/v1/object/sign/gallery", { expiresIn: 3600, paths: rows.map(p => p.path) });
        photos = signed.filter(s => s.signedURL).map(s => {
          const view = URL_ + "/storage/v1" + s.signedURL;
          return share.allow_download ? { view, download: view + "&download=" } : { view };
        });
      }
    }
    res.json({ albums, album: chosen?.id, photos });
  } catch (e) {
    res.status(500).json({ error: "The pictures could not be loaded: " + e.message });
  }
};
