<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Users</title>
<link rel="stylesheet" href="style.css">
<style>
article{background:#fff;border-left:4px solid var(--accent);padding:12px;margin:10px 0;overflow-wrap:anywhere}
article button{margin-top:6px;padding:8px}
</style>
</head>
<body>
<header><h1>Users</h1></header>
<main>
  <p><a href="dashboard.html">Back to dashboard</a></p>
  <form id="form">
    <h2>Register a user</h2>
    <input id="name" placeholder="Full name" required>
    <input id="email" type="email" placeholder="Email" required>
    <input id="password" placeholder="Temporary password (8+ characters)" minlength="8" autocomplete="off" required>
    <select id="role"><option value="member">Member</option><option value="secretary">Secretary</option><option value="accountant">Accountant</option><option value="admin">Admin</option></select>
    <label><input type="checkbox" id="register" checked style="width:auto"> Also add to the membership register</label>
    <button>Create user</button>
  </form>
  <p id="msg"></p>
  <div id="list"></div>
</main>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
<script src="config.js"></script>
<script>
const $ = id => document.getElementById(id);
const say = t => $("msg").textContent = t;

async function api(body) {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.href = "index.html";
  const r = await fetch("/api/users", {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
    body: body && JSON.stringify(body)
  });
  const data = await r.json().catch(() => ({ error: "The server function was not found." }));
  if (!r.ok) throw new Error(data.error);
  return data;
}
const run = async job => {
  try { say("Please wait…"); await job(); }
  catch (e) { say(e.message); }
};
function add(tag, text, parent) {
  const e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
}
async function load() {
  const users = await api();
  $("list").textContent = "";
  users.forEach(u => {
    const card = add("article", "", $("list"));
    add("strong", u.email, card);
    const pick = add("select", "", card);
    ["member", "secretary", "accountant", "admin"].forEach(r => add("option", r, pick));
    pick.value = u.role;
    pick.onchange = () => run(async () => {
      try { await api({ action: "role", id: u.id, role: pick.value }); say("Role changed."); }
      catch (e) { pick.value = u.role; throw e; }
      await load();
    });
    add("button", "Set new password", card).onclick = () => {
      const password = prompt("New password for " + u.email + " (8+ characters)");
      if (password) run(async () => { await api({ action: "password", id: u.id, password }); say("Password changed."); });
    };
    add("button", "Remove login", card).onclick = () => {
      if (confirm("Remove the login for " + u.email + "?")) run(async () => { await api({ action: "delete", id: u.id }); await load(); say("Login removed."); });
    };
  });
}
$("form").onsubmit = e => {
  e.preventDefault();
  run(async () => {
    const email = $("email").value.trim().toLowerCase();
    await api({ action: "create", email, password: $("password").value, role: $("role").value });
    let note = "User created.";
    if ($("register").checked) {
      const found = await db.from("members").select("id").eq("email", email);
      if (!found.error && !found.data.length) {
        const r = await db.from("members").insert({ full_name: $("name").value.trim(), email });
        if (r.error) note += " Membership record not added: " + r.error.message;
      }
    }
    e.target.reset();
    await load();
    say(note);
  });
};
run(async () => { await load(); say(""); });
</script>
</body>
</html>
