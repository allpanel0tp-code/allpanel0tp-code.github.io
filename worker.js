// Cloudflare Worker: অ্যাডমিন যাচাই করে OneSignal দিয়ে নোটিফিকেশন পাঠায়
// দরকারি Secret/Variable: ONESIGNAL_REST_KEY, ADMIN_EMAIL
const APP_ID = "6c6d1ee6-7eb3-4913-8110-1cba3f27d459";
const FIREBASE_KEY = "AIzaSyAWlFQaU4bddS-oe7GQMNJ2OIkyzG4EJa8";

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
    const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return out({ error: "POST only" }, 405);

    let b;
    try { b = JSON.parse(await req.text()); } catch (e) { return out({ error: "bad json" }, 400); }
    if (!b.token || !b.channelId || !b.title) return out({ error: "missing fields" }, 400);

    // শুধু অ্যাডমিন ইমেইল পারবে
    const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FIREBASE_KEY, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: b.token })
    });
    const j = await r.json().catch(() => ({}));
    const u = j.users && j.users[0];
    if (!u || !u.email || u.email.toLowerCase() !== String(env.ADMIN_EMAIL || "").toLowerCase()) return out({ error: "not admin" }, 403);

    const res = await fetch("https://api.onesignal.com/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Key " + env.ONESIGNAL_REST_KEY },
      body: JSON.stringify({
        app_id: APP_ID,
        target_channel: "push",
        filters: [{ field: "tag", key: "ch_" + b.channelId, relation: "=", value: "1" }],
        headings: { en: String(b.title).slice(0, 60) },
        contents: { en: String(b.body || "নতুন পোস্ট").slice(0, 200) },
        url: b.url
      })
    });
    return out(await res.json().catch(() => ({})), res.status);
  }
};
