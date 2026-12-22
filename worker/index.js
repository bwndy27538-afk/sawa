import { BRAND } from "../public/brand.js";
import { GIFTS, GIFT_CATEGORIES, COIN_PACKS, DIAMOND_PACKS, DIAMOND_RATE, BROADCAST_MIN, BROADCAST_DAILY_LIMIT } from "./gifts.js";

const enc = new TextEncoder();
const SEAT_COUNT = 9;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
const fail = (message, status = 400) => json({ error: message }, status);
const now = () => Date.now();
const rid = (n = 12) => {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
};

function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: 60000, hash: "SHA-256" },
    key,
    256
  );
  return bytesToHex(bits);
}
async function makePasswordHash(password) {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  return `p1$${salt}$${await hashPassword(password, salt)}`;
}
async function verifyPassword(stored, password) {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3) return false;
  const calc = await hashPassword(password, parts[1]);
  return calc === parts[2];
}

const AVATARS = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "a10", "a11", "a12"];

function normalizePhone(raw) {
  let p = String(raw || "").replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "2" + p; // 01xxxxxxxxx -> 201xxxxxxxxx
  if (/^1\d{9}$/.test(p)) p = "20" + p;
  return p;
}

async function getUser(env, id) {
  return env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
}

function publicUser(u, extra = {}) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    avatar: u.avatar,
    photo: u.photo || "",
    coverPhoto: u.cover_photo || "",
    bio: u.bio || "",
    gender: u.gender || "",
    country: u.country || "EG",
    level: u.level || 1,
    coins: u.is_official ? -1 : u.coins,
    diamonds: u.diamonds || 0,
    isOfficial: !!u.is_official,
    isVerified: !!u.is_verified,
    createdAt: u.created_at,
    ...extra
  };
}

async function authUser(request, env) {
  const header = request.headers.get("authorization") || "";
  const token = header.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?"
  ).bind(token).first();
  return row || null;
}

/* ---------------- seed ---------------- */
let seeded = false;
async function ensureSeed(env) {
  if (seeded) return;
  const flag = await env.DB.prepare("SELECT value FROM app_secrets WHERE name = 'seeded'").first();
  if (flag && flag.value) { seeded = true; return; }
  const stmts = [];
  for (const g of GIFTS) {
    stmts.push(
      env.DB.prepare("INSERT INTO gifts (id,name,price,category,sort) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, price=excluded.price, category=excluded.category, sort=excluded.sort")
        .bind(g.id, g.name, g.price, g.category, g.sort)
    );
  }
  const official = await env.DB.prepare("SELECT id FROM users WHERE id = 'official'").first();
  if (!official) {
    stmts.push(
      env.DB.prepare("INSERT INTO users (id,phone,password_hash,name,avatar,bio,country,coins,diamonds,level,is_official,is_verified,claim_code,created_at,last_seen) VALUES ('official',?,NULL,?,?,?, 'EG', 0, 0, 99, 1, 1, ?, ?, ?)")
        .bind(BRAND.officialPhone, BRAND.officialName, "a1", "الحساب الرسمي لتطبيق " + BRAND.nameAr, rid(8), now(), now())
    );
  }
  const rooms = await env.DB.prepare("SELECT COUNT(*) AS c FROM rooms").first();
  if (!rooms || rooms.c === 0) {
    const demo = [
      ["سهرة وناسة", "chat", "g1"],
      ["غرفة الموسيقى", "music", "g2"],
      ["تعارف وأصحاب", "chat", "g3"],
      ["ليل القاهرة", "chat", "g4"],
      ["غرفة اللعب", "game", "g5"],
      ["ناس رايقة", "chat", "g6"]
    ];
    let no = 100001;
    for (const [name, cat, cover] of demo) {
      stmts.push(
        env.DB.prepare("INSERT INTO rooms (id,no,name,topic,cover,category,owner_id,created_at,is_active) VALUES (?,?,?,?,?,?, 'official', ?, 1)")
          .bind("room_" + rid(6), no++, name, "", cover, cat, now())
      );
    }
  }
  stmts.push(env.DB.prepare("INSERT OR REPLACE INTO app_secrets (name,value,created_at) VALUES ('seeded','1',?)").bind(now()));
  if (stmts.length) await env.DB.batch(stmts);
  seeded = true;
}

/* ---------------- handlers ---------------- */
async function handleRegister(env, body) {
  const phone = normalizePhone(body.phone);
  const password = String(body.password || "");
  const name = String(body.name || "").trim().slice(0, 24);
  if (!/^\d{10,15}$/.test(phone)) return fail("رقم الموبايل مش صح");
  if (password.length < 6) return fail("كلمة السر لازم ٦ حروف أو أكتر");
  if (!name) return fail("اكتب اسمك");
  if (phone === normalizePhone(BRAND.officialPhone)) return fail("الرقم ده محجوز");
  const exists = await env.DB.prepare("SELECT id FROM users WHERE phone = ?").bind(phone).first();
  if (exists) return fail("الرقم مسجل قبل كده، ادخل بكلمة السر");
  const id = "u_" + rid(8);
  const hash = await makePasswordHash(password);
  const avatar = AVATARS.includes(body.avatar) ? body.avatar : AVATARS[Math.floor(Math.random() * AVATARS.length)];
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id,phone,password_hash,name,avatar,bio,gender,birthday,country,coins,diamonds,level,created_at,last_seen) VALUES (?,?,?,?,?,?,?,?,?,?,0,1,?,?)")
      .bind(id, phone, hash, name, avatar, "", String(body.gender || ""), String(body.birthday || ""), "EG", 1000, now(), now()),
    env.DB.prepare("INSERT INTO follows (follower_id,followee_id,created_at) VALUES (?,'official',?)").bind(id, now()),
    env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(id, 1000, "هدية الترحيب", now())
  ]);
  await welcomeFromOfficial(env, id);
  const token = rid(24);
  await env.DB.prepare("INSERT INTO sessions (token,user_id,created_at) VALUES (?,?,?)").bind(token, id, now()).run();
  const user = await getUser(env, id);
  return json({ token, user: publicUser(user) });
}



const IMG_LIMITS = { avatar: 700000, cover: 1400000 };

async function handlePhoto(env, me, body) {
  const kind = body.kind === "cover" ? "cover" : "avatar";
  const dataUrl = String(body.dataUrl || "");
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return fail("الصورة مش مقروءة");
  const b64 = m[2];
  if (b64.length > IMG_LIMITS[kind]) return fail("الصورة كبيرة أوي، جرب صورة أصغر");
  const id = "img_" + rid(10);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO images (id,owner,kind,mime,b64,created_at) VALUES (?,?,?,?,?,?)").bind(id, me.id, kind, m[1], b64, now()),
    env.DB.prepare(kind === "cover" ? "UPDATE users SET cover_photo = ? WHERE id = ?" : "UPDATE users SET photo = ? WHERE id = ?").bind("/api/img/" + id, me.id)
  ]);
  const fresh = await getUser(env, me.id);
  return json({ ok: true, user: publicUser(fresh) });
}

async function serveImage(env, id) {
  const row = await env.DB.prepare("SELECT mime,b64 FROM images WHERE id = ?").bind(id).first();
  if (!row) return new Response("not found", { status: 404 });
  const bin = Uint8Array.from(atob(row.b64), (c) => c.charCodeAt(0));
  return new Response(bin, {
    headers: {
      "content-type": row.mime,
      "cache-control": "public, max-age=31536000, immutable",
      "access-control-allow-origin": "*"
    }
  });
}


/* ---------------- official account assistant ---------------- */
const AI_MODEL = "gemini-flash-latest";
const AI_HOLDING = "ثانية واحدة، بقرا رسالتك وبرد عليك 🙌";
const AI_SYSTEM = `أنت الحساب الرسمي لتطبيق ${BRAND.nameAr}، تطبيق غرف صوتية ودردشة. تتكلم مصري بسيط وودود ومختصر (سطرين أو تلاتة كتير).
تساعد الناس في استخدام التطبيق: الغرف، الهدايا، الكوينز، البروفايل، الرسائل. لو حد سأل عن حاجة مش في التطبيق قول له بصراحة.
ممنوع تماماً: أي محتوى جنسي أو إيحاءات، شتائم، تحريض، كلام سياسي أو ديني جدلي، معلومات شخصية عن أي حد، أو وعود بفلوس أو هدايا مجانية. لو الطلب كده اعتذر بجملة قصيرة وحوّل الكلام لحاجة تانية في التطبيق.
متقولش إنك ذكاء اصطناعي ولا تذكر أي شركة أو خدمة برمجية. أنت حساب التطبيق الرسمي.`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function modelPool(env) {
  let pool = [];
  try { pool = JSON.parse(env.AI_POOL || "[]"); } catch { pool = []; }
  if (!pool.length && env.AI_KEY) pool = [{ name: "main", kind: "gemini", key: env.AI_KEY, model: AI_MODEL }];
  return Array.isArray(pool) ? pool.filter((p) => p && p.kind && p.key) : [];
}

async function callModel(provider, text) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    if (provider.kind === "gemini") {
      const model = provider.model || AI_MODEL;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${provider.key}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: AI_SYSTEM }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 220 }
        })
      });
      if (!res.ok) return { error: "http_" + res.status };
      const data = await res.json();
      const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      const out = parts.map((p) => p.text || "").join("").trim();
      return out ? { text: out } : { error: "empty" };
    }
    if (provider.kind === "openai") {
      const res = await fetch(provider.url || "https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + provider.key },
        signal: ctrl.signal,
        body: JSON.stringify({
          model: provider.model,
          max_tokens: 220,
          temperature: 0.7,
          messages: [{ role: "system", content: AI_SYSTEM }, { role: "user", content: text }]
        })
      });
      if (!res.ok) return { error: "http_" + res.status };
      const data = await res.json();
      const out = ((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "").trim();
      return out ? { text: out } : { error: "empty" };
    }
    return { error: "unknown_kind" };
  } catch (e) {
    return { error: e && e.name === "AbortError" ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}

async function healthyOrder(env, pool) {
  const ts = now();
  const rows = await env.DB.prepare("SELECT provider, fails, cooldown_until, last_used FROM ai_health").all();
  const map = new Map((rows.results || []).map((r) => [r.provider, r]));
  const ready = [];
  for (const p of pool) {
    const h = map.get(p.name);
    if (h && h.cooldown_until && h.cooldown_until > ts) continue;
    ready.push({ p, last: (h && h.last_used) || 0 });
  }
  ready.sort((a, b) => a.last - b.last);
  const order = ready.map((r) => r.p);
  if (!order.length) order.push(...pool);
  return order;
}

async function markProvider(env, name, ok) {
  const ts = now();
  const row = await env.DB.prepare("SELECT fails FROM ai_health WHERE provider = ?").bind(name).first();
  const fails = ok ? 0 : Math.min((row ? row.fails : 0) + 1, 6);
  const cooldown = ok ? 0 : Math.min(60 * Math.pow(2, fails - 1), 900) * 1000;
  await env.DB.prepare(
    "INSERT INTO ai_health (provider, fails, cooldown_until, last_used) VALUES (?,?,?,?) ON CONFLICT(provider) DO UPDATE SET fails = excluded.fails, cooldown_until = excluded.cooldown_until, last_used = excluded.last_used"
  ).bind(name, fails, ts + cooldown, ts).run();
}

async function answerAsOfficial(env, jobId) {
  const job = await env.DB.prepare("SELECT * FROM ai_jobs WHERE id = ?").bind(jobId).first();
  if (!job || job.status === "done") return;
  const pool = modelPool(env);
  const text = String(job.text).slice(0, 1000);
  let reply = "";
  for (const provider of await healthyOrder(env, pool)) {
    const out = await callModel(provider, text);
    if (out.text) { reply = out.text; await markProvider(env, provider.name, true); break; }
    await markProvider(env, provider.name, false);
  }
  const holding = !reply;
  if (holding) reply = AI_HOLDING;
  const ts = now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,created_at) VALUES (?,?,?,?)").bind(job.conv_id, "official", reply, ts),
    env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = ? WHERE id = ?").bind(ts, reply, job.conv_id),
    env.DB.prepare("UPDATE ai_jobs SET status = ? WHERE id = ?").bind(holding ? "holding" : "done", jobId)
  ]);
}

async function welcomeFromOfficial(env, userId) {
  const a = userId < "official" ? userId : "official";
  const b = userId < "official" ? "official" : userId;
  const existing = await env.DB.prepare("SELECT id FROM conversations WHERE a = ? AND b = ?").bind(a, b).first();
  const text = "أهلاً بيك في " + BRAND.nameAr + " 👋\nاتفرج على الغرف واقعد في أي واحدة، وابعت هدية لحد تعرفه. لو محتاج حاجة كلمني هنا.";
  const ts = now();
  if (existing) {
    await env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = ? WHERE id = ?").bind(ts, text, existing.id).run();
    return existing.id;
  }
  const id = "c_" + rid(8);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO conversations (id,a,b,last_at,last_text) VALUES (?,?,?,?,?)").bind(id, a, b, ts, text),
    env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,created_at) VALUES (?,?,?,?)").bind(id, "official", text, ts)
  ]);
  return id;
}

async function handleLogin(env, body) {
  const phone = normalizePhone(body.phone);
  const password = String(body.password || "");
  const user = await env.DB.prepare("SELECT * FROM users WHERE phone = ?").bind(phone).first();
  if (!user) return fail("مفيش حساب بالرقم ده");
  if (!user.password_hash) return fail("الحساب ده محتاج تفعيل بكلمة سر من صاحبه");
  const ok = await verifyPassword(user.password_hash, password);
  if (!ok) return fail("كلمة السر غلط");
  const token = rid(24);
  await env.DB.prepare("INSERT INTO sessions (token,user_id,created_at) VALUES (?,?,?)").bind(token, user.id, now()).run();
  await env.DB.prepare("UPDATE users SET last_seen = ? WHERE id = ?").bind(now(), user.id).run();
  return json({ token, user: publicUser(user) });
}

async function roomList(env, me) {
  const cutoff = now() - 40000;
  const rows = await env.DB.prepare(
    `SELECT r.*, (SELECT COUNT(*) FROM room_members m WHERE m.room_id = r.id AND m.last_seen > ?) AS listeners,
            (SELECT name FROM users u WHERE u.id = r.owner_id) AS owner_name
     FROM rooms r WHERE r.is_active = 1 ORDER BY listeners DESC, r.created_at DESC LIMIT 60`
  ).bind(cutoff).all();
  return json({
    rooms: (rows.results || []).map((r) => ({
      id: r.id, no: r.no, name: r.name, topic: r.topic, cover: r.cover, category: r.category,
      listeners: (r.listeners || 0) + (r.owner_id === "official" ? 1 : 0), ownerName: r.owner_name || BRAND.officialName, ownerId: r.owner_id
    }))
  });
}

async function roomState(env, me, roomId, since) {
  const room = await env.DB.prepare("SELECT * FROM rooms WHERE id = ?").bind(roomId).first();
  if (!room) return fail("الغرفة مش موجودة", 404);
  const cutoff = now() - 40000;
  if (me) {
    await env.DB.prepare("UPDATE room_members SET last_seen = ? WHERE room_id = ? AND user_id = ?").bind(now(), roomId, me.id).run();
    await env.DB.prepare("DELETE FROM room_members WHERE room_id = ? AND last_seen < ?").bind(roomId, cutoff).run();
  }
  const members = await env.DB.prepare(
    `SELECT m.seat, m.mic_on, m.joined_at, u.id, u.name, u.avatar, u.photo, u.level, u.is_verified, u.is_official
     FROM room_members m JOIN users u ON u.id = m.user_id
     WHERE m.room_id = ? AND m.last_seen > ? ORDER BY m.seat IS NULL, m.seat`
  ).bind(roomId, cutoff).all();
  const msgs = await env.DB.prepare(
    `SELECT rm.id, rm.kind, rm.text, rm.gift_id, rm.gift_count, rm.created_at, u.id AS uid, u.name, u.avatar, u.photo, u.is_official
     FROM room_messages rm LEFT JOIN users u ON u.id = rm.user_id
     WHERE rm.room_id = ? AND rm.id > ? ORDER BY rm.id ASC LIMIT 80`
  ).bind(roomId, Number(since || 0)).all();
  const seats = new Array(SEAT_COUNT).fill(null);
  const listeners = [];
  if (room.owner_id === "official") {
    const host = await getUser(env, "official");
    if (host) seats[0] = { id: host.id, name: host.name, avatar: host.avatar, level: host.level, verified: true, official: true, micOn: false, virtualHost: true };
  }
  for (const m of members.results || []) {
    const person = { id: m.id, name: m.name, avatar: m.avatar, photo: m.photo || "", level: m.level, verified: !!m.is_verified, official: !!m.is_official, micOn: !!m.mic_on };
    if (typeof m.seat === "number" && m.seat >= 0 && m.seat < SEAT_COUNT && !(m.seat === 0 && seats[0])) seats[m.seat] = person;
    else listeners.push(person);
  }
  const myMember = (members.results || []).find((m) => me && m.id === me.id);
  const fx = await env.DB.prepare("SELECT effects_on FROM room_effects WHERE room_id = ?").bind(roomId).first();
  const wk = await env.DB.prepare("SELECT coins FROM room_week WHERE room_id = ? AND week = ?").bind(roomId, weekKey()).first();
  const pk = await env.DB.prepare("SELECT * FROM packets WHERE room_id = ? AND left > 0 AND created_at > ? ORDER BY created_at DESC LIMIT 1").bind(roomId, now() - 900000).first();
  let packet = null;
  if (pk) {
    const mine = me ? await env.DB.prepare("SELECT 1 AS x FROM packet_claims WHERE packet_id = ? AND user_id = ?").bind(pk.id, me.id).first() : null;
    packet = { id: pk.id, coins: pk.coins, parts: pk.parts, left: pk.left, mine: !!mine, owner: !!(me && pk.from_id === me.id) };
  }
  return json({
    room: { id: room.id, no: room.no, name: room.name, topic: room.topic, cover: room.cover, category: room.category, ownerId: room.owner_id },
    seats,
    listeners,
    effects: fx ? !!fx.effects_on : true,
    progress: { coins: (wk && wk.coins) || 0, target: GIFT_TARGET },
    packet,
    mySeat: myMember && typeof myMember.seat === "number" ? myMember.seat : null,
    myMic: myMember ? !!myMember.mic_on : false,
    messages: (msgs.results || []).map((m) => ({
      id: m.id, kind: m.kind, text: m.text, giftId: m.gift_id, giftCount: m.gift_count,
      at: m.created_at, user: { id: m.uid, name: m.name || "زائر", avatar: m.avatar || "a1", photo: m.photo || "", official: !!m.is_official }
    }))
  });
}

async function handleJoinRoom(env, me, roomId, body) {
  const room = await env.DB.prepare("SELECT * FROM rooms WHERE id = ?").bind(roomId).first();
  if (!room) return fail("الغرفة مش موجودة", 404);
  const seat = body.seat === undefined || body.seat === null ? null : Number(body.seat);
  await env.DB.prepare("DELETE FROM room_members WHERE room_id = ? AND last_seen < ?").bind(roomId, now() - 40000).run();
  if (seat !== null) {
    const taken = await env.DB.prepare("SELECT user_id FROM room_members WHERE room_id = ? AND seat = ? AND last_seen > ?").bind(roomId, seat, now() - 40000).first();
    if (taken && taken.user_id !== me.id) return fail("المقعد مشغول");
  }
  await env.DB.prepare(
    "INSERT INTO room_members (room_id,user_id,seat,mic_on,joined_at,last_seen) VALUES (?,?,?,0,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET seat=excluded.seat, last_seen=excluded.last_seen"
  ).bind(roomId, me.id, seat, now(), now()).run();
  return json({ ok: true });
}

async function handleLeaveRoom(env, me, roomId) {
  await env.DB.prepare("DELETE FROM room_members WHERE room_id = ? AND user_id = ?").bind(roomId, me.id).run();
  return json({ ok: true });
}

async function handleMic(env, me, roomId, body) {
  await env.DB.prepare("UPDATE room_members SET mic_on = ?, last_seen = ? WHERE room_id = ? AND user_id = ?")
    .bind(body.on ? 1 : 0, now(), roomId, me.id).run();
  return json({ ok: true });
}

async function handleSay(env, me, roomId, body) {
  const text = String(body.text || "").trim().slice(0, 300);
  if (!text) return fail("اكتب رسالة");
  await env.DB.prepare("INSERT INTO room_messages (room_id,user_id,kind,text,created_at) VALUES (?,?, 'text', ?, ?)")
    .bind(roomId, me.id, text, now()).run();
  return json({ ok: true });
}

const DAY_MS = 86400000;
const GIFT_TARGET = 50000;
const dayKey = (ts = Date.now()) => new Date(ts + 2 * 3600000).toISOString().slice(0, 10);
const weekKey = (ts = Date.now()) => Math.floor((ts + 2 * 3600000) / (7 * DAY_MS));

// هدية اليوم: خصم ٣٠٪ على هدية واحدة، بتتغير كل يوم
function dailyDeal(ts = Date.now()) {
  const pool = GIFTS.filter((g) => g.price >= 99 && g.price <= 3999);
  const seed = Math.floor((ts + 2 * 3600000) / DAY_MS);
  const g = pool[seed % pool.length];
  return { giftId: g.id, percent: 30 };
}
const unitPrice = (gift, deal) => (deal && deal.giftId === gift.id ? Math.round(gift.price * (100 - deal.percent) / 100) : gift.price);

async function handleGift(env, me, roomId, body) {
  const gift = GIFTS.find((g) => g.id === body.giftId);
  if (!gift) return fail("الهدية مش موجودة");
  let count = Math.max(1, Math.min(99, Number(body.count || 1)));
  if (gift.single) count = 1;
  const target = await getUser(env, String(body.toUserId || ""));
  if (!target) return fail("المستلم مش موجود");
  const room = roomId ? await env.DB.prepare("SELECT id,name FROM rooms WHERE id = ?").bind(roomId).first() : null;
  const deal = dailyDeal();
  const useInv = !!body.useInventory;
  const total = useInv ? 0 : unitPrice(gift, deal) * count;
  const meFresh = await getUser(env, me.id);
  const isBroadcast = unitPrice(gift, deal) >= BROADCAST_MIN;
  if (isBroadcast) {
    const startOfDay = Math.floor((now() + 2 * 3600000) / DAY_MS) * DAY_MS - 2 * 3600000;
    const today = await env.DB.prepare("SELECT COUNT(*) AS c FROM gift_logs WHERE from_id = ? AND coins >= ? AND created_at > ?").bind(me.id, BROADCAST_MIN, startOfDay).first();
    if (!meFresh.is_official && ((today && today.c) || 0) >= BROADCAST_DAILY_LIMIT) return fail("وصلت حد الهدايا العامة النهارده، تعال بكرة");
  }
  if (useInv) {
    const inv = await env.DB.prepare("SELECT count FROM gift_inventory WHERE user_id = ? AND gift_id = ?").bind(me.id, gift.id).first();
    if (!inv || inv.count < count) return fail("الهدية دي مش في شنطتك");
  } else if (!meFresh.is_official && meFresh.coins < total) return fail("كوينزك مش كفاية");
  const stmts = [];
  if (useInv) {
    stmts.push(env.DB.prepare("UPDATE gift_inventory SET count = count - ? WHERE user_id = ? AND gift_id = ?").bind(count, me.id, gift.id));
  } else if (!meFresh.is_official) {
    stmts.push(env.DB.prepare("UPDATE users SET coins = coins - ? WHERE id = ?").bind(total, me.id));
    stmts.push(env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(me.id, -total, "هدية " + gift.name, now()));
  }
  stmts.push(env.DB.prepare("UPDATE users SET diamonds = diamonds + ?, level = level + ? WHERE id = ?").bind(total, total >= 1000 ? 1 : 0, target.id));
  stmts.push(env.DB.prepare("INSERT INTO gift_logs (from_id,to_id,room_id,gift_id,count,coins,created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(me.id, target.id, roomId || null, gift.id, count, total, now()));
  stmts.push(env.DB.prepare("INSERT INTO room_messages (room_id,user_id,kind,text,gift_id,gift_count,created_at) VALUES (?,?, 'gift', ?, ?, ?, ?)")
    .bind(roomId || null, me.id, `${me.name} بعت ${gift.name} لـ ${target.name}`, gift.id, count, now()));
  stmts.push(env.DB.prepare("INSERT INTO gift_wall (user_id,gift_id,count,coins,first_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id,gift_id) DO UPDATE SET count = count + excluded.count, coins = coins + excluded.coins")
    .bind(target.id, gift.id, count, total, now()));
  if (roomId) stmts.push(env.DB.prepare("INSERT INTO room_week (room_id,week,coins) VALUES (?,?,?) ON CONFLICT(room_id,week) DO UPDATE SET coins = coins + excluded.coins")
    .bind(roomId, weekKey(), total));
  const convId = String(body.convId || "");
  if (!roomId && convId) {
    const conv = await env.DB.prepare("SELECT * FROM conversations WHERE id = ?").bind(convId).first();
    if (conv && (conv.a === me.id || conv.b === me.id)) {
      const line = `بعت ${gift.name}` + (count > 1 ? ` ×${count}` : "");
      stmts.push(env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,kind,created_at) VALUES (?,?,?,'gift',?)").bind(convId, me.id, gift.id, now()));
      stmts.push(env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = ? WHERE id = ?").bind(now(), line, convId));
    }
  }
  await env.DB.batch(stmts);
  const cc = await env.DB.prepare("SELECT COUNT(*) AS c FROM gift_logs WHERE from_id = ? AND room_id = ? AND created_at > ?")
    .bind(me.id, roomId || "", now() - 20000).first();
  const combo = gift.single ? 1 : Math.max(1, (cc && cc.c) || 1);
  const big = isBroadcast;
  if (big && roomId) {
    const present = await env.DB.prepare("SELECT user_id FROM room_members WHERE room_id = ? AND last_seen > ?").bind(roomId, now() - 40000).all();
    const parts = Math.max(2, Math.min(20, (present.results || []).length));
    const bag = Math.max(100, Math.round(total * 0.1));
    await env.DB.prepare("INSERT INTO packets (id,room_id,from_id,coins,parts,left,created_at) VALUES (?,?,?,?,?,?,?)")
      .bind("pk_" + rid(8), roomId, me.id, bag, parts, parts, now()).run();
  }
  if (big) {
    await env.DB.prepare("INSERT INTO global_events (kind,gift_id,from_id,from_name,to_name,room_id,room_name,count,coins,created_at) VALUES ('gift',?,?,?,?,?,?,?,?,?)")
      .bind(gift.id, me.id, me.name || "", target.name || "", roomId || null, room ? room.name : "", count, total, now()).run();
  }
  const after = await getUser(env, me.id);
  return json({ ok: true, coins: after.is_official ? -1 : after.coins, combo, price: total, global: big, single: !!gift.single, gift: { id: gift.id, name: gift.name, price: gift.price } });
}

async function handleGiftPanel(env, me, roomId) {
  const deal = dailyDeal();
  const day = dayKey();
  const inv = await env.DB.prepare("SELECT gift_id, count FROM gift_inventory WHERE user_id = ? AND count > 0").bind(me.id).all();
  const daily = await env.DB.prepare("SELECT draw, bundle FROM gift_daily WHERE user_id = ? AND day = ?").bind(me.id, day).first();
  let topSender = null, progress = null, packet = null;
  if (roomId) {
    const t = await env.DB.prepare(
      "SELECT u.id, u.name, u.avatar, u.photo, SUM(g.coins) AS total FROM gift_logs g JOIN users u ON u.id = g.from_id WHERE g.room_id = ? AND g.created_at > ? GROUP BY u.id ORDER BY total DESC LIMIT 1"
    ).bind(roomId, now() - 7 * DAY_MS).first();
    if (t && t.total) topSender = { id: t.id, name: t.name, avatar: t.avatar, photo: t.photo || "", total: t.total };
    const w = await env.DB.prepare("SELECT coins FROM room_week WHERE room_id = ? AND week = ?").bind(roomId, weekKey()).first();
    progress = { coins: (w && w.coins) || 0, target: GIFT_TARGET };
    const p = await env.DB.prepare("SELECT * FROM packets WHERE room_id = ? AND left > 0 AND created_at > ? ORDER BY created_at DESC LIMIT 1").bind(roomId, now() - 900000).first();
    if (p) {
      const mine = await env.DB.prepare("SELECT 1 AS x FROM packet_claims WHERE packet_id = ? AND user_id = ?").bind(p.id, me.id).first();
      packet = { id: p.id, coins: p.coins, parts: p.parts, left: p.left, mine: !!mine, owner: p.from_id === me.id };
    }
  }
  const u = await getUser(env, me.id);
  return json({
    coins: u.is_official ? -1 : u.coins,
    discount: deal,
    inventory: (inv.results || []).map((r) => ({ giftId: r.gift_id, count: r.count })),
    draw: !(daily && daily.draw),
    bundle: { price: 199, gifts: 5, claimed: !!(daily && daily.bundle) },
    topSender, progress, packet
  });
}

async function handleDraw(env, me) {
  const day = dayKey();
  await env.DB.prepare("INSERT INTO gift_daily (user_id,day,draw,bundle) VALUES (?,?,0,0) ON CONFLICT(user_id,day) DO NOTHING").bind(me.id, day).run();
  const row = await env.DB.prepare("SELECT draw FROM gift_daily WHERE user_id = ? AND day = ?").bind(me.id, day).first();
  if (row && row.draw) return fail("سحبت النهارده، تعال بكرة");
  const pool = GIFTS.filter((g) => g.price <= 999);
  const g = pool[Math.floor(Math.random() * pool.length)];
  await env.DB.batch([
    env.DB.prepare("UPDATE gift_daily SET draw = 1 WHERE user_id = ? AND day = ?").bind(me.id, day),
    env.DB.prepare("INSERT INTO gift_inventory (user_id,gift_id,count) VALUES (?,?,1) ON CONFLICT(user_id,gift_id) DO UPDATE SET count = count + 1").bind(me.id, g.id)
  ]);
  return json({ ok: true, gift: { id: g.id, name: g.name, price: g.price } });
}

async function handleBundle(env, me) {
  const day = dayKey();
  await env.DB.prepare("INSERT INTO gift_daily (user_id,day,draw,bundle) VALUES (?,?,0,0) ON CONFLICT(user_id,day) DO NOTHING").bind(me.id, day).run();
  const row = await env.DB.prepare("SELECT bundle FROM gift_daily WHERE user_id = ? AND day = ?").bind(me.id, day).first();
  if (row && row.bundle) return fail("خدت باقة النهارده، تعال بكرة");
  const u = await getUser(env, me.id);
  const price = 199;
  if (!u.is_official && u.coins < price) return fail("كوينزك مش كفاية");
  const pool = GIFTS.filter((g) => g.price <= 999);
  const picks = Array.from({ length: 5 }, () => pool[Math.floor(Math.random() * pool.length)]);
  const stmts = [env.DB.prepare("UPDATE gift_daily SET bundle = 1 WHERE user_id = ? AND day = ?").bind(me.id, day)];
  if (!u.is_official) {
    stmts.push(env.DB.prepare("UPDATE users SET coins = coins - ? WHERE id = ?").bind(price, me.id));
    stmts.push(env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(me.id, -price, "باقة الهدايا اليومية", now()));
  }
  for (const g of picks) stmts.push(env.DB.prepare("INSERT INTO gift_inventory (user_id,gift_id,count) VALUES (?,?,1) ON CONFLICT(user_id,gift_id) DO UPDATE SET count = count + 1").bind(me.id, g.id));
  await env.DB.batch(stmts);
  return json({ ok: true, gifts: picks.map((g) => ({ id: g.id, name: g.name, price: g.price })) });
}

async function handlePacket(env, me, roomId, body) {
  const coins = Math.max(100, Math.min(50000, Number(body.coins || 0)));
  const parts = Math.max(2, Math.min(10, Number(body.parts || 3)));
  const u = await getUser(env, me.id);
  if (!u.is_official && u.coins < coins) return fail("كوينزك مش كفاية");
  const id = "pk_" + rid(8);
  const stmts = [];
  if (!u.is_official) {
    stmts.push(env.DB.prepare("UPDATE users SET coins = coins - ? WHERE id = ?").bind(coins, me.id));
    stmts.push(env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(me.id, -coins, "شنطة كوينز في الغرفة", now()));
  }
  stmts.push(env.DB.prepare("INSERT INTO packets (id,room_id,from_id,coins,parts,left,created_at) VALUES (?,?,?,?,?,?,?)").bind(id, roomId, me.id, coins, parts, parts, now()));
  stmts.push(env.DB.prepare("INSERT INTO room_messages (room_id,user_id,kind,text,created_at) VALUES (?,?, 'packet', ?, ?)")
    .bind(roomId, me.id, `${me.name} نزّل شنطة ${coins} كوين للغرفة`, now()));
  await env.DB.batch(stmts);
  if (coins >= 2000) {
    const room = await env.DB.prepare("SELECT name FROM rooms WHERE id = ?").bind(roomId).first();
    await env.DB.prepare("INSERT INTO global_events (kind,from_id,from_name,room_id,room_name,coins,count,created_at) VALUES ('packet',?,?,?,?,?,?,?)")
      .bind(me.id, me.name || "", roomId, room ? room.name : "", coins, parts, now()).run();
  }
  return json({ ok: true, id });
}

async function handlePacketClaim(env, me, packetId) {
  const p = await env.DB.prepare("SELECT * FROM packets WHERE id = ?").bind(packetId).first();
  if (!p || p.left <= 0) return fail("الشنطة خلصت");
  if (p.from_id === me.id) return fail("صاحب الشنطة مش بياخد منها");
  const mine = await env.DB.prepare("SELECT 1 AS x FROM packet_claims WHERE packet_id = ? AND user_id = ?").bind(packetId, me.id).first();
  if (mine) return fail("خدت نصيبك خلاص");
  const share = Math.max(1, Math.floor(p.coins / p.parts) + Math.floor(Math.random() * 20) - 10);
  await env.DB.batch([
    env.DB.prepare("UPDATE packets SET left = left - 1 WHERE id = ?").bind(packetId),
    env.DB.prepare("INSERT INTO packet_claims (packet_id,user_id,coins,created_at) VALUES (?,?,?,?)").bind(packetId, me.id, share, now()),
    env.DB.prepare("UPDATE users SET coins = coins + ? WHERE id = ?").bind(share, me.id),
    env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(me.id, share, "من شنطة الكوينز", now())
  ]);
  const u = await getUser(env, me.id);
  return json({ ok: true, share, coins: u.is_official ? -1 : u.coins });
}

async function handleGlobal(env, since) {
  const rows = await env.DB.prepare("SELECT * FROM global_events WHERE id > ? ORDER BY id DESC LIMIT 20").bind(Number(since || 0)).all();
  return json({
    events: (rows.results || []).map((e) => ({ id: e.id, kind: e.kind, giftId: e.gift_id, from: e.from_name, to: e.to_name, room: e.room_name, count: e.count, coins: e.coins, at: e.created_at }))
  });
}

async function handleGiftWall(env, userId) {
  const rows = await env.DB.prepare("SELECT gift_id, count, coins FROM gift_wall WHERE user_id = ?").bind(userId).all();
  const map = {};
  for (const r of rows.results || []) map[r.gift_id] = r;
  return json({
    wall: GIFTS.map((g) => ({ giftId: g.id, name: g.name, price: g.price, count: (map[g.id] && map[g.id].count) || 0, coins: (map[g.id] && map[g.id].coins) || 0 })),
    total: (rows.results || []).reduce((a, r) => a + (r.coins || 0), 0)
  });
}

async function handleGiftCards(env, me) {
  const got = await env.DB.prepare("SELECT g.id, g.gift_id, g.count, g.coins, g.created_at, u.name AS who, u.avatar, u.photo FROM gift_logs g LEFT JOIN users u ON u.id = g.from_id WHERE g.to_id = ? ORDER BY g.id DESC LIMIT 30").bind(me.id).all();
  const sent = await env.DB.prepare("SELECT g.id, g.gift_id, g.count, g.coins, g.created_at, u.name AS who, u.avatar, u.photo FROM gift_logs g LEFT JOIN users u ON u.id = g.to_id WHERE g.from_id = ? ORDER BY g.id DESC LIMIT 30").bind(me.id).all();
  const map = (rows) => (rows || []).map((r) => ({ id: r.id, giftId: r.gift_id, count: r.count, coins: r.coins, at: r.created_at, who: r.who || "", avatar: r.avatar || "a1", photo: r.photo || "" }));
  return json({ received: map(got.results), sent: map(sent.results) });
}

async function handleEffects(env, me, roomId, body) {
  const on = body.on ? 1 : 0;
  await env.DB.prepare("INSERT INTO room_effects (room_id,effects_on) VALUES (?,?) ON CONFLICT(room_id) DO UPDATE SET effects_on = excluded.effects_on").bind(roomId, on).run();
  return json({ ok: true, on: !!on });
}

async function handleBuy(env, me, body) {
  const kind = body.kind === "diamonds" ? "diamonds" : "coins";
  const pack = kind === "diamonds"
    ? DIAMOND_PACKS.find((p) => p.diamonds === Number(body.coins))
    : COIN_PACKS.find((p) => p.coins === Number(body.coins));
  if (!pack) return fail("الباقة مش موجودة");
  const sender = String(body.sender || "").trim().slice(0, 60);
  if (!sender) return fail("اكتب رقمك أو اسمك اللي حوّلت منه");
  const open = await env.DB.prepare("SELECT id FROM purchases WHERE user_id = ? AND status = 'pending'").bind(me.id).first();
  if (open) return fail("فيه طلب مستني التأكيد، استنى شوية");
  const amount = kind === "diamonds" ? pack.diamonds : pack.coins;
  const row = await env.DB.prepare("INSERT INTO purchases (user_id,pack_coins,price,sender,status,created_at,kind) VALUES (?,?,?,?, 'pending', ?, ?) RETURNING id")
    .bind(me.id, amount, pack.price, sender, now(), kind).first();
  return json({ ok: true, id: row && row.id });
}

async function handleMyPurchases(env, me) {
  const rows = await env.DB.prepare("SELECT * FROM purchases WHERE user_id = ? ORDER BY id DESC LIMIT 20").bind(me.id).all();
  return json({ purchases: (rows.results || []).map((p) => ({ id: p.id, coins: p.pack_coins, price: p.price, sender: p.sender, status: p.status, kind: p.kind || "coins", at: p.created_at })) });
}

async function handleExchange(env, me, body) {
  const coinsIn = Math.max(DIAMOND_RATE, Math.min(1000000, Math.floor(Number(body.coins || 0))));
  const u = await getUser(env, me.id);
  if (!u.is_official && u.coins < coinsIn) return fail("كوينزك مش كفاية");
  const diamonds = Math.floor(coinsIn / DIAMOND_RATE);
  if (diamonds < 1) return fail("الحد الأدنى " + DIAMOND_RATE + " كوين");
  const stmts = [];
  if (!u.is_official) {
    stmts.push(env.DB.prepare("UPDATE users SET coins = coins - ? WHERE id = ?").bind(coinsIn, me.id));
    stmts.push(env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(me.id, -coinsIn, "تبديل " + diamonds + " ألماسة", now()));
  }
  stmts.push(env.DB.prepare("UPDATE users SET diamonds = diamonds + ? WHERE id = ?").bind(diamonds, me.id));
  await env.DB.batch(stmts);
  const after = await getUser(env, me.id);
  return json({ ok: true, diamonds: after.diamonds, coins: after.is_official ? -1 : after.coins });
}

async function handleAdminList(env, me) {
  if (!me.is_official) return fail("مش مسموح", 403);
  const rows = await env.DB.prepare(
    "SELECT p.*, u.name, u.avatar, u.photo, u.phone FROM purchases p LEFT JOIN users u ON u.id = p.user_id ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC LIMIT 60"
  ).all();
  return json({
    purchases: (rows.results || []).map((p) => ({ id: p.id, coins: p.pack_coins, price: p.price, sender: p.sender, status: p.status, kind: p.kind || "coins", at: p.created_at, name: p.name || "", avatar: p.avatar || "a1", photo: p.photo || "", phone: p.phone || "" })),
    pending: (rows.results || []).filter((p) => p.status === "pending").length
  });
}

async function handleAdminDecide(env, me, id, confirm) {
  if (!me.is_official) return fail("مش مسموح", 403);
  const p = await env.DB.prepare("SELECT * FROM purchases WHERE id = ?").bind(Number(id)).first();
  if (!p) return fail("الطلب مش موجود");
  if (p.status !== "pending") return fail("الطلب متقرر خلاص");
  const stmts = [env.DB.prepare("UPDATE purchases SET status = ?, confirmed_at = ? WHERE id = ?").bind(confirm ? "confirmed" : "rejected", now(), p.id)];
  if (confirm) {
    if (p.kind === "diamonds") {
      stmts.push(env.DB.prepare("UPDATE users SET diamonds = diamonds + ? WHERE id = ?").bind(p.pack_coins, p.user_id));
    } else {
      stmts.push(env.DB.prepare("UPDATE users SET coins = coins + ? WHERE id = ?").bind(p.pack_coins, p.user_id));
      stmts.push(env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,?,?,?)").bind(p.user_id, p.pack_coins, "شحن " + p.pack_coins + " كوين", now()));
    }
  }
  await env.DB.batch(stmts);
  return json({ ok: true, status: confirm ? "confirmed" : "rejected" });
}

async function handleProfile(env, me, userId) {
  const u = await getUser(env, userId);
  if (!u) return fail("المستخدم مش موجود", 404);
  const followers = await env.DB.prepare("SELECT COUNT(*) AS c FROM follows WHERE followee_id = ?").bind(userId).first();
  const following = await env.DB.prepare("SELECT COUNT(*) AS c FROM follows WHERE follower_id = ?").bind(userId).first();
  const posts = await env.DB.prepare("SELECT * FROM posts WHERE user_id = ? ORDER BY id DESC LIMIT 20").bind(userId).all();
  const isFollowing = me
    ? !!(await env.DB.prepare("SELECT 1 AS x FROM follows WHERE follower_id = ? AND followee_id = ?").bind(me.id, userId).first())
    : false;
  const received = await env.DB.prepare("SELECT COALESCE(SUM(coins),0) AS c FROM gift_logs WHERE to_id = ?").bind(userId).first();
  return json({
    user: publicUser(u, { followers: followers.c, following: following.c, received: received.c, isFollowing }),
    posts: (posts.results || []).map((p) => ({ id: p.id, text: p.text, color: p.color, at: p.created_at }))
  });
}

async function handleFollow(env, me, body, unfollow) {
  const target = String(body.userId || "");
  if (!target || target === me.id) return fail("مش ممكن");
  if (unfollow) {
    if (target === "official") return fail("الحساب الرسمي مش بيتشال من المتابعين");
    await env.DB.prepare("DELETE FROM follows WHERE follower_id = ? AND followee_id = ?").bind(me.id, target).run();
    return json({ ok: true, following: false });
  }
  await env.DB.prepare("INSERT OR IGNORE INTO follows (follower_id,followee_id,created_at) VALUES (?,?,?)").bind(me.id, target, now()).run();
  return json({ ok: true, following: true });
}

async function handleMoments(env, me) {
  const rows = await env.DB.prepare(
    `SELECT p.*, u.name, u.avatar, u.photo, u.is_verified, u.is_official,
       (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes,
       (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = p.id) AS comments,
       (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?) AS mine
     FROM posts p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 50`
  ).bind(me ? me.id : "").all();
  return json({
    posts: (rows.results || []).map((p) => ({
      id: p.id, text: p.text, color: p.color, at: p.created_at, likes: p.likes, comments: p.comments,
      liked: !!p.mine, user: { id: p.user_id, name: p.name, avatar: p.avatar, photo: p.photo || "", official: !!p.is_official, verified: !!p.is_verified }
    }))
  });
}

async function handleChats(env, me) {
  const rows = await env.DB.prepare(
    `SELECT c.*, u.name AS other_name, u.avatar AS other_avatar, u.photo AS other_photo, u.id AS other_id,
            u.is_verified AS other_verified, u.is_official AS other_official, u.last_seen AS other_seen,
            (SELECT COUNT(*) FROM conv_read r WHERE r.conv_id = c.id AND r.user_id = ?) AS seen,
            (SELECT COUNT(*) FROM messages m WHERE m.conv_id = c.id AND m.from_id <> ?
               AND m.id > COALESCE((SELECT r2.last_id FROM conv_read r2 WHERE r2.conv_id = c.id AND r2.user_id = ?), 0)) AS unread
     FROM conversations c JOIN users u ON u.id = CASE WHEN c.a = ? THEN c.b ELSE c.a END
     WHERE c.a = ? OR c.b = ? ORDER BY c.last_at DESC LIMIT 50`
  ).bind(me.id, me.id, me.id, me.id, me.id, me.id).all();
  return json({
    chats: (rows.results || []).map((c) => ({
      id: c.id, at: c.last_at, text: c.last_text, unread: c.unread || 0,
      online: !!(c.other_seen && now() - c.other_seen < 300000),
      isNew: !!(c.unread > 0 && !c.seen),
      user: { id: c.other_id, name: c.other_name || "مستخدم", avatar: c.other_avatar || "a1", photo: c.other_photo || "", verified: !!c.other_verified, official: !!c.other_official }
    }))
  });
}

async function handleWave(env, me, body) {
  const other = String(body.userId || "");
  if (!other || other === me.id) return fail("مش ممكن");
  const target = await getUser(env, other);
  if (!target) return fail("المستخدم مش موجود");
  const a = me.id < other ? me.id : other;
  const b = me.id < other ? other : me.id;
  let conv = await env.DB.prepare("SELECT * FROM conversations WHERE a = ? AND b = ?").bind(a, b).first();
  if (!conv) {
    const id = "c_" + rid(8);
    await env.DB.prepare("INSERT INTO conversations (id,a,b,last_at,last_text) VALUES (?,?,?,?, '')").bind(id, a, b, now()).run();
    conv = { id };
  }
  const last = await env.DB.prepare("SELECT created_at FROM messages WHERE conv_id = ? AND from_id = ? AND text = 'لوّح لك' ORDER BY id DESC LIMIT 1").bind(conv.id, me.id).first();
  if (last && now() - last.created_at < 3600000) return fail("لوّحت له قريب، استنى شوية");
  await env.DB.batch([
    env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,kind,created_at) VALUES (?,?, 'لوّح لك', 'text', ?)").bind(conv.id, me.id, now()),
    env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = 'لوّح لك' WHERE id = ?").bind(now(), conv.id)
  ]);
  return json({ ok: true, convId: conv.id });
}

async function handleOpenChat(env, me, body) {
  const other = String(body.userId || "");
  if (!other || other === me.id) return fail("مش ممكن");
  const a = me.id < other ? me.id : other;
  const b = me.id < other ? other : me.id;
  let conv = await env.DB.prepare("SELECT * FROM conversations WHERE a = ? AND b = ?").bind(a, b).first();
  if (!conv) {
    const id = "c_" + rid(8);
    await env.DB.prepare("INSERT INTO conversations (id,a,b,last_at,last_text) VALUES (?,?,?,?, '')").bind(id, a, b, now()).run();
    conv = { id };
  }
  return json({ convId: conv.id });
}

async function handleChatImage(env, me, convId, body) {
  const conv = await env.DB.prepare("SELECT * FROM conversations WHERE id = ?").bind(convId).first();
  if (!conv || (conv.a !== me.id && conv.b !== me.id)) return fail("المحادثة مش موجودة", 404);
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ""));
  if (!m) return fail("الصورة مش مقروءة");
  if (m[2].length > 1200000) return fail("الصورة كبيرة، جرب أصغر");
  const id = "img_" + rid(10);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO images (id,owner,kind,mime,b64,created_at) VALUES (?,?, 'chat', ?,?,?)").bind(id, me.id, m[1], m[2], now()),
    env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,kind,created_at) VALUES (?,?, 'image', ?)").bind(convId, me.id, "/api/img/" + id, now()),
    env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = 'صورة' WHERE id = ?").bind(now(), convId)
  ]);
  return json({ ok: true, url: "/api/img/" + id });
}

function notifyUser(env, userId, payload) {
  try {
    const stub = env.USERS.get(env.USERS.idFromName("u:" + userId));
    return stub.fetch("https://hub/notify", { method: "POST", body: JSON.stringify(payload) });
  } catch { return null; }
}

async function handleChatMessages(env, me, convId, body, ctx) {
  const conv = await env.DB.prepare("SELECT * FROM conversations WHERE id = ?").bind(convId).first();
  if (!conv || (conv.a !== me.id && conv.b !== me.id)) return fail("المحادثة مش موجودة", 404);
  if (body && body.text) {
    const text = String(body.text).trim().slice(0, 500);
    if (!text) return fail("اكتب رسالة");
    await env.DB.batch([
      env.DB.prepare("INSERT INTO messages (conv_id,from_id,text,created_at) VALUES (?,?,?,?)").bind(convId, me.id, text, now()),
      env.DB.prepare("UPDATE conversations SET last_at = ?, last_text = ? WHERE id = ?").bind(now(), text, convId)
    ]);
    const otherSide = conv.a === me.id ? conv.b : conv.a;
    const push = { t: "msg", convId, from: me.id, fromName: me.name || "", text, at: now() };
    if (ctx && ctx.waitUntil) ctx.waitUntil(Promise.resolve(notifyUser(env, otherSide, push)));
    else notifyUser(env, otherSide, push);
    if (otherSide === "official" && me.id !== "official") {
      const job = await env.DB.prepare("INSERT INTO ai_jobs (conv_id,user_id,text,status,attempts,created_at) VALUES (?,?,?, 'queued', 0, ?) RETURNING id")
        .bind(convId, me.id, text, now()).first();
      const jobId = job && job.id;
      if (jobId && ctx && ctx.waitUntil) ctx.waitUntil(answerAsOfficial(env, jobId));
      else if (jobId) await answerAsOfficial(env, jobId);
    }
  }
  const rows = await env.DB.prepare(
    `SELECT m.*, u.name, u.avatar, u.photo FROM messages m JOIN users u ON u.id = m.from_id WHERE m.conv_id = ? ORDER BY m.id ASC LIMIT 200`
  ).bind(convId).all();
  const lastId = (rows.results || []).reduce((mx, m) => Math.max(mx, m.id || 0), 0);
  await env.DB.prepare(
    "INSERT INTO conv_read (conv_id,user_id,last_id) VALUES (?,?,?) ON CONFLICT(conv_id,user_id) DO UPDATE SET last_id = excluded.last_id"
  ).bind(convId, me.id, lastId).run();
  const otherId = conv.a === me.id ? conv.b : conv.a;
  const other = await getUser(env, otherId);
  return json({
    messages: (rows.results || []).map((m) => ({ id: m.id, text: m.text, kind: m.kind || "text", at: m.created_at, mine: m.from_id === me.id, from: { id: m.from_id, name: m.name, avatar: m.avatar, photo: m.photo || "" } })),
    other: publicUser(other)
  });
}

async function handleWallet(env, me) {
  const u = await getUser(env, me.id);
  const tx = await env.DB.prepare("SELECT * FROM coin_tx WHERE user_id = ? ORDER BY id DESC LIMIT 30").bind(me.id).all();
  const sent = await env.DB.prepare("SELECT COALESCE(SUM(coins),0) AS c FROM gift_logs WHERE from_id = ?").bind(me.id).first();
  const recv = await env.DB.prepare("SELECT COALESCE(SUM(coins),0) AS c FROM gift_logs WHERE to_id = ?").bind(me.id).first();
  return json({
    coins: u.is_official ? -1 : u.coins, diamonds: u.diamonds || 0, official: !!u.is_official,
    sent: sent.c, received: recv.c, packs: COIN_PACKS, diamondPacks: DIAMOND_PACKS, rate: DIAMOND_RATE, payPhone: BRAND.payPhone || "",
    purchases: (await env.DB.prepare("SELECT * FROM purchases WHERE user_id = ? ORDER BY id DESC LIMIT 10").bind(me.id).all()).results.map((p) => ({ id: p.id, coins: p.pack_coins, price: p.price, status: p.status, at: p.created_at })),
    history: (tx.results || []).map((t) => ({ delta: t.delta, reason: t.reason, at: t.created_at }))
  });
}

async function handleCheckin(env, me) {
  const last = await env.DB.prepare("SELECT created_at FROM coin_tx WHERE user_id = ? AND reason = 'حضور يومي' ORDER BY id DESC LIMIT 1").bind(me.id).first();
  const day = 24 * 60 * 60 * 1000;
  if (last && now() - last.created_at < day) return fail("خدت مكافأة النهارده، تعال بكرة");
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET coins = coins + 200 WHERE id = ?").bind(me.id),
    env.DB.prepare("INSERT INTO coin_tx (user_id,delta,reason,created_at) VALUES (?,200,'حضور يومي',?)").bind(me.id, now())
  ]);
  const u = await getUser(env, me.id);
  return json({ ok: true, coins: u.coins });
}

async function handleRank(env) {
  const senders = await env.DB.prepare(
    `SELECT u.id, u.name, u.avatar, SUM(g.coins) AS total FROM gift_logs g JOIN users u ON u.id = g.from_id GROUP BY u.id ORDER BY total DESC LIMIT 10`
  ).all();
  const receivers = await env.DB.prepare(
    `SELECT u.id, u.name, u.avatar, SUM(g.coins) AS total FROM gift_logs g JOIN users u ON u.id = g.to_id GROUP BY u.id ORDER BY total DESC LIMIT 10`
  ).all();
  return json({ senders: senders.results || [], receivers: receivers.results || [] });
}

async function handleClaim(env, body) {
  const code = String(body.code || "");
  const password = String(body.password || "");
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = 'official'").first();
  if (!user) return fail("الحساب الرسمي مش موجود", 404);
  if (!user.claim_code) return fail("الحساب متفعل خلاص");
  if (code !== user.claim_code) return fail("كود التفعيل غلط");
  if (password.length < 6) return fail("كلمة السر قصيرة");
  const hash = await makePasswordHash(password);
  await env.DB.prepare("UPDATE users SET password_hash = ?, claim_code = NULL WHERE id = 'official'").bind(hash).run();
  return json({ ok: true });
}


/* ---------------- realtime hub (voice signalling + presence) ---------------- */
export class Lobby {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    const ttl = 3000;
    const nowMs = Date.now();
    if (url.pathname === "/list") {
      const c = this.state.cache;
      if (c && nowMs - c.at < ttl) return new Response(JSON.stringify(c), { headers: { "content-type": "application/json" } });
      const cutoff = nowMs - 40000;
      const res = await this.env.DB.prepare(
        `SELECT r.*, (SELECT COUNT(*) FROM room_members m WHERE m.room_id = r.id AND m.last_seen > ?) AS listeners,
                (SELECT name FROM users u WHERE u.id = r.owner_id) AS owner_name
         FROM rooms r WHERE r.is_active = 1 ORDER BY listeners DESC, r.created_at DESC LIMIT 60`
      ).bind(cutoff).all();
      const fc = await this.env.DB.prepare("SELECT COUNT(*) AS c FROM follows WHERE followee_id = 'official'").first();
      const rooms = (res.results || []).map((r) => ({
        id: r.id, no: r.no, name: r.name, topic: r.topic, cover: r.cover, category: r.category,
        listeners: (r.listeners || 0) + (r.owner_id === "official" ? 1 : 0),
        ownerName: r.owner_name || "الحساب الرسمي", ownerId: r.owner_id
      }));
      this.state.cache = { at: nowMs, rooms, followers: (fc && fc.c) || 0 };
      return new Response(JSON.stringify(this.state.cache), { headers: { "content-type": "application/json" } });
    }
    return new Response("lobby", { status: 200 });
  }
}

export class UserHub {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/cache") {
      if (request.method === "POST") {
        let body = {};
        try { body = await request.json(); } catch {}
        this.state.homeCache = { at: Date.now(), body };
        return new Response("ok");
      }
      const c = this.state.homeCache;
      if (c && Date.now() - c.at < 3000) return new Response(JSON.stringify(c.body), { headers: { "content-type": "application/json" } });
      return new Response("null", { headers: { "content-type": "application/json" } });
    }
    if (request.method === "POST") {
      let body = {};
      try { body = await request.json(); } catch {}
      const data = JSON.stringify(body);
      if (!this.state.sessions) this.state.sessions = new Set();
      for (const ws of this.state.sessions) {
        try { ws.send(data); } catch { this.state.sessions.delete(ws); }
      }
      return new Response("ok");
    }
    if (request.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    if (!this.state.sessions) this.state.sessions = new Set();
    this.state.sessions.add(server);
    server.addEventListener("close", () => { try { this.state.sessions.delete(server); } catch {} });
    server.addEventListener("error", () => { try { this.state.sessions.delete(server); } catch {} });
    try { server.send(JSON.stringify({ t: "hello" })); } catch {}
    return new Response(null, { status: 101, webSocket: client });
  }
}

export class RoomHub {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }
    const userId = url.searchParams.get("u") || "";
    const userName = url.searchParams.get("n") || "";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    server.uid = userId;
    server.uname = userName;
    if (!this.state.sessions) this.state.sessions = new Set();
    this.state.sessions.add(server);

    const peers = [...this.state.sessions].filter((s) => s !== server && s.uid).map((s) => ({ id: s.uid, name: s.uname }));
    try { server.send(JSON.stringify({ t: "peers", peers })); } catch {}
    this.broadcast({ t: "peer-joined", peer: { id: userId, name: userName } }, server);

    server.addEventListener("message", (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      msg.from = userId;
      if (msg.t === "offer" || msg.t === "answer" || msg.t === "ice") {
        for (const s of this.state.sessions) {
          if (s !== server && s.uid === msg.to) { try { s.send(JSON.stringify(msg)); } catch {} }
        }
      } else if (msg.t === "mic") {
        this.broadcast({ t: "mic", from: userId, on: !!msg.on }, server);
      } else if (msg.t === "bye") {
        this.broadcast({ t: "peer-left", from: userId }, server);
      }
    });

    const drop = () => {
      this.state.sessions.delete(server);
      this.broadcast({ t: "peer-left", from: userId });
    };
    server.addEventListener("close", drop);
    server.addEventListener("error", drop);
    return new Response(null, { status: 101, webSocket: client });
  }
  broadcast(msg, except) {
    const data = JSON.stringify(msg);
    for (const s of this.state.sessions) {
      if (s === except) continue;
      try { s.send(data); } catch {}
    }
  }
}

/* ---------------- router ---------------- */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);

    try {
      await ensureSeed(env);
      const method = request.method;
      let body = {};
      if (method === "POST" || method === "PATCH") {
        try { body = await request.json(); } catch { body = {}; }
      }

      if (path === "/api/bootstrap") {
        return json({
          brand: { nameAr: BRAND.nameAr, nameEn: BRAND.nameEn, taglineAr: BRAND.taglineAr, version: BRAND.version, officialName: BRAND.officialName },
          categories: GIFT_CATEGORIES, gifts: GIFTS, avatars: AVATARS, seatCount: SEAT_COUNT, googleClientId: BRAND.googleClientId || "", payPhone: BRAND.payPhone || ""
        });
      }
      if (path.startsWith("/api/img/") && method === "GET") return serveImage(env, path.slice("/api/img/".length));
      if (path === "/api/auth/register" && method === "POST") return handleRegister(env, body);
      if (path === "/api/auth/login" && method === "POST") return handleLogin(env, body);
      if (path === "/api/claim" && method === "POST") return handleClaim(env, body);

      let me = await authUser(request, env);
      if (!me && url.searchParams.get("t")) {
        const row = await env.DB.prepare("SELECT user_id FROM sessions WHERE token = ?").bind(url.searchParams.get("t")).first();
        if (row) me = await getUser(env, row.user_id);
      }
      if (!me) return fail("لازم تسجل دخول", 401);

      if (path === "/api/auth/me") return json({ user: publicUser(me) });
      if (path === "/api/me/photo" && method === "POST") return handlePhoto(env, me, body);
      if (path === "/api/me/password" && method === "POST") {
        const next = String(body.password || "");
        if (next.length < 6) return fail("كلمة السر قصيرة");
        if (!me.is_official) {
          const u = await getUser(env, me.id);
          const ok = await verifyPassword(u.password_hash, String(body.old || ""));
          if (!ok) return fail("كلمة السر القديمة غلط");
        }
        await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(await makePasswordHash(next), me.id).run();
        return json({ ok: true });
      }
      if (path === "/api/auth/logout" && method === "POST") {
        const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
        await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
        return json({ ok: true });
      }
      if (path === "/api/people") {
        const rows = await env.DB.prepare(
          `SELECT id,name,avatar,photo,level,is_verified,is_official,bio,birthday,created_at FROM users WHERE id <> ?
           ORDER BY CASE WHEN id = 'official' THEN 0 ELSE 1 END, last_seen DESC LIMIT 60`
        ).bind(me.id).all();
        const year = new Date(now() + 2 * 3600000).getUTCFullYear();
        return json({ people: (rows.results || []).map((u) => {
          const by = String(u.birthday || "").slice(0, 4);
          const age = /^\d{4}$/.test(by) ? Math.max(0, year - Number(by)) : 0;
          return {
            id: u.id, name: u.name || "مستخدم", avatar: u.avatar || "a1", photo: u.photo || "",
            level: u.level || 1, verified: !!u.is_verified, official: !!u.is_official,
            status: (u.bio || "").trim(), age,
            isNew: !!(u.created_at && now() - u.created_at < 7 * 86400000)
          };
        }) });
      }
      if (path === "/api/home") {
        const cutoff = now() - 40000;
        const startOfDay = Math.floor((now() + 2 * 3600000) / 86400000) * 86400000 - 2 * 3600000;
        let userStub = null;
        try {
          userStub = env.USERS.get(env.USERS.idFromName("u:" + me.id));
          const cr = await userStub.fetch("https://hub/cache");
          const ct = await cr.text();
          if (ct && ct !== "null") return new Response(ct, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
        } catch {}
        let roomsJson = [], followCount = { c: 0 };
        try {
          const stub = env.LOBBY.get(env.LOBBY.idFromName("main"));
          const lr = await stub.fetch("https://lobby/list");
          const lb = await lr.json();
          roomsJson = lb.rooms || [];
          followCount = { c: lb.followers || 0 };
        } catch {}
        const todayMsgs = await env.DB.prepare("SELECT COUNT(*) AS c FROM messages WHERE from_id = ? AND created_at > ?").bind(me.id, startOfDay).first();
        const textLeft = Math.max(0, 10 - ((todayMsgs && todayMsgs.c) || 0));
        const payload = {
          user: publicUser(me),
          rooms: roomsJson || [],
          officialFollowers: followCount.c,
          textLeft
        };
        if (userStub && ctx && ctx.waitUntil) ctx.waitUntil(Promise.resolve(userStub.fetch("https://hub/cache", { method: "POST", body: JSON.stringify(payload) })).catch(() => {}));
        return json(payload);
      }
      if (path === "/api/rooms" && method === "POST") {
        const name = String(body.name || "").trim().slice(0, 30);
        if (!name) return fail("اكتب اسم الغرفة");
        const no = 100000 + Math.floor(Math.random() * 899999);
        const id = "room_" + rid(6);
        const cover = ["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"].includes(body.cover) ? body.cover : "g1";
        await env.DB.prepare("INSERT INTO rooms (id,no,name,topic,cover,category,owner_id,created_at,is_active) VALUES (?,?,?,?,?,?,?,?,1)")
          .bind(id, no, name, String(body.topic || "").slice(0, 60), cover, String(body.category || "chat"), me.id, now()).run();
        await env.DB.prepare("INSERT INTO room_members (room_id,user_id,seat,mic_on,joined_at,last_seen) VALUES (?,?,0,0,?,?)")
          .bind(id, me.id, now(), now()).run();
        return json({ id });
      }
      let m;
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/ws$/))) {
        const id = env.ROOMS.idFromName(m[1]);
        const stub = env.ROOMS.get(id);
        const u = new URL("https://hub/ws");
        u.searchParams.set("u", me.id);
        u.searchParams.set("n", me.name || "");
        u.searchParams.set("room", m[1]);
        return stub.fetch(new Request(u.toString(), request));
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/state$/))) {
        return roomState(env, me, m[1], url.searchParams.get("since"));
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/join$/))) {
        return handleJoinRoom(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/leave$/))) {
        return handleLeaveRoom(env, me, m[1]);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/mic$/))) {
        return handleMic(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/say$/))) {
        return handleSay(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/gift$/))) {
        return handleGift(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/effects$/))) {
        return handleEffects(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/rooms\/([^/]+)\/packet$/)) && method === "POST") {
        return handlePacket(env, me, m[1], body);
      }
      if ((m = path.match(/^\/api\/packets\/([^/]+)\/claim$/)) && method === "POST") {
        return handlePacketClaim(env, me, m[1]);
      }
      if (path === "/api/gift-panel") return handleGiftPanel(env, me, url.searchParams.get("room") || "");
      if (path === "/api/gifts/draw" && method === "POST") return handleDraw(env, me);
      if (path === "/api/gifts/bundle" && method === "POST") return handleBundle(env, me);
      if (path === "/api/gifts/cards") return handleGiftCards(env, me);
      if ((m = path.match(/^\/api\/users\/([^/]+)\/gift-wall$/))) return handleGiftWall(env, m[1]);
      if (path === "/api/global") return handleGlobal(env, url.searchParams.get("since"));
      if (path === "/api/purchases" && method === "POST") return handleBuy(env, me, body);
      if (path === "/api/diamonds/exchange" && method === "POST") return handleExchange(env, me, body);
      if (path === "/api/purchases" && method === "GET") return handleMyPurchases(env, me);
      if (path === "/api/admin/purchases" && method === "GET") return handleAdminList(env, me);
      if ((m = path.match(/^\/api\/admin\/purchases\/(\d+)\/(confirm|reject)$/)) && method === "POST") {
        return handleAdminDecide(env, me, m[1], m[2] === "confirm");
      }
      if (path === "/api/ws") {
        const stub = env.USERS.get(env.USERS.idFromName("u:" + me.id));
        const u = new URL("https://hub/ws");
        u.searchParams.set("u", me.id);
        return stub.fetch(new Request(u.toString(), request));
      }
      if (path === "/api/gifts") return json({ categories: GIFT_CATEGORIES, gifts: GIFTS });
      if ((m = path.match(/^\/api\/users\/([^/]+)$/))) return handleProfile(env, me, m[1]);
      if (path === "/api/follow" && method === "POST") return handleFollow(env, me, body, false);
      if (path === "/api/unfollow" && method === "POST") return handleFollow(env, me, body, true);
      if (path === "/api/moments" && method === "GET") return handleMoments(env, me);
      if (path === "/api/moments" && method === "POST") {
        const text = String(body.text || "").trim().slice(0, 500);
        if (!text) return fail("اكتب حاجة");
        const color = String(body.color || "m1").slice(0, 8);
        await env.DB.prepare("INSERT INTO posts (user_id,text,color,created_at) VALUES (?,?,?,?)").bind(me.id, text, color, now()).run();
        return json({ ok: true });
      }
      if ((m = path.match(/^\/api\/moments\/(\d+)\/like$/))) {
        const pid = Number(m[1]);
        const liked = await env.DB.prepare("SELECT 1 AS x FROM post_likes WHERE post_id = ? AND user_id = ?").bind(pid, me.id).first();
        if (liked) await env.DB.prepare("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?").bind(pid, me.id).run();
        else await env.DB.prepare("INSERT INTO post_likes (post_id,user_id) VALUES (?,?)").bind(pid, me.id).run();
        const c = await env.DB.prepare("SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?").bind(pid).first();
        return json({ likes: c.c, liked: !liked });
      }
      if ((m = path.match(/^\/api\/moments\/(\d+)\/comment$/))) {
        const pid = Number(m[1]);
        const text = String(body.text || "").trim().slice(0, 300);
        if (!text) return fail("اكتب تعليق");
        await env.DB.prepare("INSERT INTO post_comments (post_id,user_id,text,created_at) VALUES (?,?,?,?)").bind(pid, me.id, text, now()).run();
        const rows = await env.DB.prepare("SELECT c.text, c.created_at, u.name, u.avatar FROM post_comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.id ASC").bind(pid).all();
        return json({ comments: rows.results || [] });
      }
      if (path === "/api/chats" && method === "GET") return handleChats(env, me);
      if (path === "/api/chats/open" && method === "POST") return handleOpenChat(env, me, body);
      if (path === "/api/wave" && method === "POST") return handleWave(env, me, body);
      if ((m = path.match(/^\/api\/chats\/([^/]+)\/image$/)) && method === "POST") {
        return handleChatImage(env, me, m[1], body);
      }
      if (path === "/api/gifts/send" && method === "POST") return handleGift(env, me, "", body);
      if ((m = path.match(/^\/api\/chats\/([^/]+)$/))) {
        return handleChatMessages(env, me, m[1], method === "POST" ? body : null, ctx);
      }
      if (path === "/api/wallet") return handleWallet(env, me);
      if (path === "/api/wallet/checkin" && method === "POST") return handleCheckin(env, me);
      if (path === "/api/rank") return handleRank(env);
      if (path === "/api/rooms" && method === "GET") return roomList(env, me);

      return fail("مش موجود", 404);
    } catch (e) {
      return json({ error: "حصل خطأ في السيرفر", detail: String(e && e.message || e) }, 500);
    }
  }
};
