/* ============================================================
   cloud.jsx — optionele Supabase-sync laag
   Exposes window.MVCloud
   - Lokale opslag (localStorage in store.jsx) blijft altijd werken.
   - Als er een Supabase-config is, wordt die de gedeelde bron:
     sessies komen op elk apparaat terug.
   Config-bronnen (in volgorde van voorrang):
     1) localStorage  "xv_mv_supabase_cfg"   (via instellingen in het portaal)
     2) window.MV_SUPABASE                    (ingebakken in config.js — geldt overal)
   ============================================================ */
(function () {
  const CFG_KEY = "xv_mv_supabase_cfg";
  const SUPABASE_CDN =
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";

  let client = null;
  let clientKey = null; // url|anonKey the current client was built for

  function getConfig() {
    try {
      const ls = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (ls && ls.url && ls.anonKey) return { url: ls.url.trim(), anonKey: ls.anonKey.trim(), source: "browser" };
    } catch (e) {}
    const g = window.MV_SUPABASE;
    if (g && g.url && g.anonKey && !/REPLACE/i.test(g.url) && !/REPLACE/i.test(g.anonKey)) {
      return { url: String(g.url).trim(), anonKey: String(g.anonKey).trim(), source: "config" };
    }
    return null;
  }

  function setConfig(cfg) {
    if (!cfg || !cfg.url || !cfg.anonKey) {
      localStorage.removeItem(CFG_KEY);
    } else {
      localStorage.setItem(CFG_KEY, JSON.stringify({ url: cfg.url.trim(), anonKey: cfg.anonKey.trim() }));
    }
    client = null;
    clientKey = null;
  }

  function clearConfig() {
    localStorage.removeItem(CFG_KEY);
    client = null;
    clientKey = null;
  }

  function configured() {
    return !!getConfig();
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (window.supabase && window.supabase.createClient) return res();
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => res();
      s.onerror = () => rej(new Error("Kon Supabase-bibliotheek niet laden"));
      document.head.appendChild(s);
    });
  }

  async function ensureClient() {
    const cfg = getConfig();
    if (!cfg) return null;
    const key = cfg.url + "|" + cfg.anonKey;
    if (client && clientKey === key) return client;
    await loadScript(SUPABASE_CDN);
    if (!window.supabase || !window.supabase.createClient) {
      throw new Error("Supabase-bibliotheek niet beschikbaar");
    }
    client = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: "xv_mv_auth",
      },
    });
    clientKey = key;
    return client;
  }

  // Fetch all sessions → returns map { id: sessionObject } or null if not configured.
  async function loadAll() {
    const c = await ensureClient();
    if (!c) return null;
    const { data, error } = await c.from("sessions").select("id,data,updated_at");
    if (error) throw error;
    const map = {};
    (data || []).forEach((row) => {
      if (row && row.data) map[row.id] = row.data;
    });
    return map;
  }

  // Save one full session (upsert by id).
  async function upsert(session) {
    const c = await ensureClient();
    if (!c || !session || !session.id) return false;
    const payload = {
      id: session.id,
      klant: (session.header && session.header.klant) || "",
      data: session,
      updated_at: new Date(session.updatedAt || Date.now()).toISOString(),
    };
    const { error } = await c.from("sessions").upsert(payload, { onConflict: "id" });
    if (error) throw error;
    return true;
  }

  async function remove(id) {
    const c = await ensureClient();
    if (!c) return false;
    const { error } = await c.from("sessions").delete().eq("id", id);
    if (error) throw error;
    return true;
  }

  // Validate a config without persisting it. Returns {ok:true} or {ok:false, error}.
  async function test(cfg) {
    try {
      await loadScript(SUPABASE_CDN);
      const c = window.supabase.createClient(cfg.url.trim(), cfg.anonKey.trim(), {
        auth: { persistSession: false },
      });
      const { error } = await c.from("sessions").select("id").limit(1);
      if (error) return { ok: false, error: error.message || String(error) };
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message || String(e) };
    }
  }

  // ---- Authentication (Supabase Auth, e-mail + wachtwoord) ----
  async function getUser() {
    const c = await ensureClient();
    if (!c) return null;
    const { data } = await c.auth.getSession();
    return data && data.session ? data.session.user : null;
  }

  async function signIn(email, password) {
    const c = await ensureClient();
    if (!c) return { ok: false, error: "Geen verbinding met de database." };
    const { data, error } = await c.auth.signInWithPassword({
      email: String(email || "").trim(),
      password: String(password || ""),
    });
    if (error) return { ok: false, error: error.message || String(error) };
    return { ok: true, user: data.user };
  }

  async function signOut() {
    const c = await ensureClient();
    if (c) { try { await c.auth.signOut(); } catch (e) {} }
  }

  // Subscribe to auth changes. Returns a promise resolving to an unsubscribe fn.
  async function onAuth(cb) {
    const c = await ensureClient();
    if (!c) return () => {};
    const { data } = c.auth.onAuthStateChange((_event, session) => {
      cb(session ? session.user : null);
    });
    return () => { try { data.subscription.unsubscribe(); } catch (e) {} };
  }

  window.MVCloud = {
    CFG_KEY,
    getConfig,
    setConfig,
    clearConfig,
    configured,
    ensureClient,
    loadAll,
    upsert,
    remove,
    test,
    getUser,
    signIn,
    signOut,
    onAuth,
  };
})();
