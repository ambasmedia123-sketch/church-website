// Runs on Vercel. Share links: WhatsApp preview and pictures.
const URL_ = "https://iqqprkluvkiecplrbhaz.supabase.co";
const CHURCH = "Ambassadors of Salvation Prayer Ministry";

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
  async function sign(paths) {
    if (!paths.length) return [];
    const list = await call("/storage/v1/object/sign/gallery", { expiresIn: 3600, paths });
    return list.map(s => s.signedURL ? URL_ + "/storage/v1" + s.signedURL : null);
  }

  try {
    const { t, album, og } = req.query;
    const gone = () => res.status(404).json({ error: "This link is not valid or has ended." });
    if (!/^[0-9a-f-]{36}$/i.test(t || "")) return gone();
    const [share] = await call("/rest/v1/shares?token=eq." + t);
    const today = new Date().toISOString().slice(0, 10);
    if (!share || (share.expires_on && share.expires_on < today)) return gone();

    const only = share.album_id ? "&id=eq." + share.album_id : "";
    const albums = await call("/rest/v1/albums?select=id,title,event_date,cover_path&order=created_at.desc" + only);

    if (og) {
      const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      const title = esc(share.album_id && albums[0] ? albums[0].title : "Church photo gallery");
      const image = share.preview_url ? '<meta property="og:image" content="' + esc(share.preview_url) + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : "";
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send('<!doctype html><html><head><meta charset="utf-8"><title>' + title + '</title><meta name="robots" content="noindex">' +
        '<meta property="og:title" content="' + title + '"><meta property="og:description" content="Photo collection by ' + CHURCH + '">' + image +
        '</head><body><script>location.replace("/gallery.html?t=' + t + '")</script><a href="/gallery.html?t=' + t + '">View gallery</a></body></html>');
    }

    const paths = await Promise.all(albums.map(async a => {
      if (a.cover_path) return a.cover_path;
      const [p] = await call("/rest/v1/photos?select=path&order=id&limit=1&album_id=eq." + a.id);
      return p?.path;
    }));
    const covers = await sign(paths.filter(Boolean));
    let n = 0;
    const out = albums.map((a, i) => ({ id: a.id, title: a.title, date: a.event_date, cover: paths[i] ? covers[n++] : null }));
    const chosen = albums.find(a => String(a.id) === album);
    let photos = [];
    if (chosen) {
      const rows = await call("/rest/v1/photos?select=path&order=id&album_id=eq." + chosen.id);
      photos = (await sign(rows.map(p => p.path))).filter(Boolean).map(view => ({ view }));
    }
    res.json({ albums: out, photos, download: share.allow_download });
  } catch (e) {
    res.status(500).json({ error: "The pictures could not be loaded: " + e.message });
  }
};
