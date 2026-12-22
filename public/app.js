import { BRAND } from "./brand.js";
import { giftArt as svgGift } from "./gift-art.js";
import { avatarSvg } from "./avatars.js";

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
const LS = "sawa_token";

const state = {
  token: localStorage.getItem(LS) || "",
  me: null,
  boot: null,
  rooms: [],
  room: null,
  giftCat: "love",
  giftSel: null,
  giftTarget: null,
  lastMsgId: 0,
  timers: []
};

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove("on"), 2200);
}

let uws = null;
function userSocket() {
  if (!state.token || uws) return;
  try {
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    uws = new WebSocket(proto + "//" + location.host + "/api/ws?t=" + encodeURIComponent(state.token));
    uws.onmessage = (ev) => {
      let m = null;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t !== "msg") return;
      state.lastPush = { ...m, atClient: Date.now() };
      const h = location.hash || "";
      if (h.startsWith("#/chat/") && state.chatRepaint && h.includes(m.convId)) state.chatRepaint();
      else if (h === "#/chats") viewChats();
      else if (state.me) {
        state.pendingUnread = (state.pendingUnread || 0) + 1;
        const bd = document.getElementById("rUnread");
        if (bd) { bd.textContent = String(state.pendingUnread); bd.classList.add("on"); }
      }
    };
    uws.onopen = () => {
      const h = location.hash || "";
      if (h.startsWith("#/chat/") && state.chatRepaint) state.chatRepaint();
    };
    uws.onclose = () => { uws = null; setTimeout(userSocket, 3000); };
    uws.onerror = () => { try { uws.close(); } catch {} };
  } catch {}
}

async function api(path, { method = "GET", body } = {}) {
  const headers = { "content-type": "application/json" };
  if (state.token) headers.authorization = "Bearer " + state.token;
  const res = await fetch("/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(data.error || "حصل خطأ");
  return data;
}

const ic = {
  gem: '<svg viewBox="0 0 24 24"><path d="M7 3h10l4 6-9 12L3 9z"/></svg>',
  video: '<svg viewBox="0 0 24 24"><path d="M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zm14 3.5 4-2.5v11l-4-2.5z"/></svg>',
  image: '<svg viewBox="0 0 24 24"><path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 13h14l-4.5-6-3.5 4.5L8.5 12z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 1 1-4.9 12L2 18.1 3.4 19.5l3.1-3.1A7 7 0 0 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M12.6 2.2a1.5 1.5 0 0 0-1.5 1.5v6.1h-.7V4.4a1.4 1.4 0 0 0-2.8 0v5.4h-.7V6.2a1.4 1.4 0 0 0-2.8 0v7.4c0 4.1 2.9 7.2 6.9 7.2 3.9 0 6.4-2.6 6.4-6.6V8.1a1.4 1.4 0 0 0-2.8 0v2.5h-.7V3.7a1.5 1.5 0 0 0-1.3-1.5z"/></svg>',
  filter: '<svg viewBox="0 0 24 24"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><path d="M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5h2v3a3 3 0 0 1-2-3zm14 0h-2v3a3 3 0 0 0 2-3zM11 13h2v4h3v2H8v-2h3z"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-3.5 6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm7 0a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zM7.5 14h9a4.6 4.6 0 0 1-9 0z"/></svg>',
  expand: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5v2H6v3zm11-5h5v5h-2V6h-3zM4 15h2v3h3v2H4zm14 0h2v5h-5v-2h3z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm0 18a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 6.3L20.5 10l-5.3 3.3L16.8 20 12 16.6 7.2 20l1.6-6.7L3.5 10l6.3-1.7z"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>',
  me: '<svg viewBox="0 0 24 24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.6-8 5.8V21h16v-1.2c0-3.2-3.6-5.8-8-5.8z"/></svg>',
  coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffc83d"/><circle cx="12" cy="12" r="6" fill="none" stroke="#b8860b" stroke-width="1.4"/><path d="M12 8v8M10 10h4M10 14h4" stroke="#b8860b" stroke-width="1.4" stroke-linecap="round"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><path d="M3 9h18v3H3zM4 12h16v8H4zM11 9h2v11h-2zM8.5 3a2.5 2.5 0 0 1 2.2 3.6L12 9l1.3-2.4A2.5 2.5 0 1 1 15.5 9H8.5a2.5 2.5 0 0 1 0-6z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0h-2a4 4 0 0 1-8 0zm5 7h2v4h-2z"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18-1.4 1.4L3 4.4zM12 3a3 3 0 0 1 3 3v4.2l-2-2V6a1 1 0 0 0-2 0v1.2L9 5.2V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 8.6 5.4l-1.5-1.5A4 4 0 0 1 8 11zm5 7h2v4h-2z"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M3 11l18-8-8 18-2-8z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M14 5l-7 7 7 7 1.5-1.5L10 12l5.5-5.5z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21C6 16.5 3 13 3 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 2.5C21 13 18 16.5 12 21z"/></svg>',
  comment: '<svg viewBox="0 0 24 24"><path d="M4 4h16v12H9l-5 4z"/></svg>',
  verified: '<svg class="badge" viewBox="0 0 24 24"><path d="M12 1.5l2.6 2.1 3.3-.5 1 3.2 2.9 1.7-1.3 3 1.3 3-2.9 1.7-1 3.2-3.3-.5L12 22.5l-2.6-2.1-3.3.5-1-3.2L2.2 16l1.3-3-1.3-3 2.9-1.7 1-3.2 3.3.5z" fill="#2ee6a8"/><path d="M7.5 12.4l2.6 2.6 5-5" stroke="#0b0817" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="M3 18h18l-1.5-9-4.5 3.5L12 5 9 12.5 4.5 9z" fill="#ffd54f"/></svg>',
  exit: '<svg viewBox="0 0 24 24"><path d="M10 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7v-2h7V5h-7zM8 12l4-4v3h5v2h-5v3z"/></svg>',
  users: '<svg viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3.3 3.1-6 7-6s7 2.7 7 6zm14.5-5.5c2.6.4 4.5 2.6 4.5 5.5h-4c0-2.1-.6-4-1.7-5.3z"/></svg>'
};

const COVERS = { g1: "cafe", g2: "stage", g3: "city", g4: "majlis", g5: "game", g6: "roof", g7: "city", g8: "stage" };
const coverOf = (id) => "/covers/" + (COVERS[id] || "cafe") + ".webp";
const giftArt = (id) => `<span class="gart"><img src="/gifts/${id}.webp" alt="" loading="lazy" onerror="this.parentNode.classList.add('noimg')"><span class="gsvg">${svgGift(id)}</span></span>`;
const avatar = (id, cls = "av", photo = "") => `<div class="${cls}">${photo ? `<img src="${photo}" alt="">` : avatarSvg(id)}</div>`;
const coins = (n) => (n === -1 ? "∞" : n >= 1000 ? (n / 1000).toFixed(n % 1000 ? 1 : 0) + "k" : String(n));

function clearTimers() {
  state.timers.forEach((t) => clearInterval(t));
  state.timers = [];
}

function tabbar(active) {
  const tabs = [
    ["#/rooms", "الغرف", ic.home],
    ["#/moments", "اللحظات", ic.spark],
    ["#/chats", "الرسائل", ic.chat],
    ["#/me", "أنا", ic.me]
  ];
  return `<nav class="tabbar"><button class="tabRefresh" id="tabRefresh" aria-label="تحديث">${ic.refresh}</button>${tabs
    .map(([href, label, icon]) => `<a href="${href}" class="${active === href ? "on" : ""}">${icon}<span>${label}</span></a>`)
    .join("")}</nav>`;
}
document.addEventListener("click", (e) => {
  if (e.target.closest && e.target.closest("#tabRefresh")) location.reload();
});

/* ---------- auth ---------- */
let authMode = "login";
let authAvatar = "a1";
const authForm = { phone: "", name: "", password: "" };

function viewAuth() {
  const avs = (state.boot?.avatars || ["a1"]).map((a) => `<button data-av="${a}" class="${authAvatar === a ? "on" : ""}">${avatarSvg(a)}</button>`).join("");
  app.innerHTML = `
  <div class="screen noTabs auth">
    <div class="hero">
      <img src="/icon.svg" width="76" height="76" alt="">
      <h1>${esc(BRAND.nameAr)}</h1>
      <div class="tag">${esc(BRAND.taglineAr)}</div>
    </div>
    <div class="card" style="width:100%;max-width:420px">
      <div class="seg">
        <button data-mode="login" class="${authMode === "login" ? "on" : ""}">تسجيل الدخول</button>
        <button data-mode="register" class="${authMode === "register" ? "on" : ""}">حساب جديد</button>
      </div>
      <label class="field"><span>رقم الموبايل</span><input id="phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" value="${esc(authForm.phone)}"></label>
      ${authMode === "register" ? `<label class="field"><span>اسمك</span><input id="name" maxlength="24" placeholder="اكتب اسمك" value="${esc(authForm.name)}"></label>` : ""}
      <label class="field"><span>كلمة السر</span><input id="pass" type="password" placeholder="٦ حروف على الأقل" autocomplete="current-password" value="${esc(authForm.password)}"></label>
      ${authMode === "register" ? `<div class="dim" style="margin:-4px 0 8px">اختار صورتك</div><div class="avatars">${avs}</div>` : ""}
      <button class="btn" id="go">${authMode === "login" ? "دخول" : "اعمل حساب"}</button>
      <div class="dim" style="text-align:center;margin-top:12px">بالمتابعة انت موافق على شروط الاستخدام وسياسة الخصوصية</div>
    </div>
  </div>`;
  const grab = () => {
    const ph = app.querySelector("#phone"); if (ph) authForm.phone = ph.value;
    const nm = app.querySelector("#name"); if (nm) authForm.name = nm.value;
    const ps = app.querySelector("#pass"); if (ps) authForm.password = ps.value;
  };
  app.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { grab(); authMode = b.dataset.mode; viewAuth(); });
  app.querySelectorAll("[data-av]").forEach((b) => b.onclick = () => {
    authAvatar = b.dataset.av;
    app.querySelectorAll("[data-av]").forEach((x) => x.classList.toggle("on", x.dataset.av === authAvatar));
  });
  app.querySelector("#go").onclick = async () => {
    const phone = app.querySelector("#phone").value.trim();
    const password = app.querySelector("#pass").value;
    try {
      authForm.phone = phone; authForm.password = password;
      if (authMode === "login") {
        const r = await api("/auth/login", { method: "POST", body: { phone, password } });
        state.token = r.token; localStorage.setItem(LS, r.token); state.me = r.user;
        go("#/home");
      } else {
        const name = app.querySelector("#name").value.trim();
        const r = await api("/auth/register", { method: "POST", body: { phone, password, name, avatar: authAvatar } });
        state.token = r.token; localStorage.setItem(LS, r.token); state.me = r.user;
        toast("أهلاً بيك في " + BRAND.nameAr);
        go("#/home");
      }
    } catch (e) { toast(e.message); }
  };
}

/* ---------- home (people) ---------- */
async function viewPeople() {
  const [h, pl] = await Promise.all([api("/home"), api("/people")]);
  state.me = h.user;
  const live = h.rooms.filter((r) => r.listeners > 0);
  app.innerHTML = `
  <div class="screen homeV2">
    <div class="homeTop">
      <div class="wordmark">${esc(BRAND.nameAr)}</div>
      <div class="hIcons">
        <a class="hIc" href="#/rooms">${ic.filter}</a>
        <a class="hIc" href="#/moments">${ic.calendar}</a>
        <a class="hIc" href="#/rank">${ic.trophy}</a>
      </div>
    </div>
    <div class="tiles">
      <a class="tile" href="#/rooms">
        <span class="tIc"><img src="/ui/icon-voice-room.webp" alt=""></span>
        <b>غرفة الدردشة</b>
        <small>${live.length === 0 ? "ابدأ غرفة" : live.length === 1 ? "غرفة واحدة شغالة" : live.length === 2 ? "غرفتين شغالين" : live.length + " غرف شغالة"}</small>
      </a>
      <button class="tile" id="matchVoice">
        <span class="tIc"><img src="/ui/icon-voice-match.webp" alt=""></span>
        <b>الدردشة الصوتية</b>
        <small>${live.length ? "غرفة عشوائية" : "مفيش غرف دلوقتي"}</small>
      </button>
      <button class="tile" id="matchText">
        <span class="tIc"><img src="/ui/icon-text-chat.webp" alt=""></span>
        <b>الدردشة النصية</b>
        <small>${h.textLeft} المرات المتبقية</small>
      </button>
    </div>
    <div class="peopleList">
      ${pl.people.length ? pl.people.map((u) => `
        <div class="pRow">
          <button class="pMain" data-open="${u.id}">
            ${avatar(u.avatar, "pAv", u.photo)}
            <div class="pInfo">
              <div class="pName"><b>${esc(u.name)}</b>${u.verified ? ic.verified : ""}${u.isNew ? `<span class="pNew">NEW</span>` : ""}${u.age ? `<span class="pAge">${u.age}</span>` : ""}</div>
              <div class="pStat">${esc(u.status || "لسه مكتبش حاجة")}</div>
            </div>
          </button>
          <button class="pWave" data-wave="${u.id}" aria-label="لوّح">${ic.hand}</button>
        </div>`).join("") : `<div class="empty">مفيش ناس تانية لسه</div>`}
    </div>
    ${tabbar("#/home")}
  </div>`;
  app.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => openUser(b.dataset.open));
  app.querySelectorAll("[data-wave]").forEach((b) => b.onclick = async () => {
    try {
      await api("/wave", { method: "POST", body: { userId: b.dataset.wave } });
      b.classList.add("done");
      toast("وصلتلو الموجة");
    } catch (e) { toast(e.message); }
  });
  const mv = app.querySelector("#matchVoice");
  if (mv) mv.onclick = () => {
    const pool = live.length ? live : h.rooms;
    if (!pool.length) return toast("مفيش غرف دلوقتي، اعمل غرفة جديدة");
    const pick = pool[Math.floor(Math.random() * pool.length)];
    go("#/room/" + pick.id);
  };
  const mt = app.querySelector("#matchText");
  if (mt) mt.onclick = async () => {
    const others = pl.people.filter((u) => u.id !== state.me.id);
    if (!others.length) return toast("مفيش حد تاني لسه");
    const pick = others[Math.floor(Math.random() * others.length)];
    try {
      const r = await api("/chats/open", { method: "POST", body: { userId: pick.id } });
      go("#/chat/" + r.convId);
    } catch (e) { toast(e.message); }
  };
}

/* ---------- rooms ---------- */
let homeFilter = "all";
async function viewRooms() {
  watchGlobal();
  state.timers.push(setInterval(watchGlobal, 60000));
  const data = await api("/home");
  state.me = data.user;
  const cats = [["all", "الكل"], ["chat", "دردشة"], ["music", "موسيقى"], ["game", "ألعاب"]];
  const rooms = data.rooms.filter((r) => homeFilter === "all" || r.category === homeFilter);
  app.innerHTML = `
  <div class="screen">
    <div class="topbar">
      <a class="icon-btn" href="#/home">${ic.back || "‹"}</a>
      <div class="logo"><img src="/icon.svg" width="28" height="28" alt="">${esc(BRAND.nameAr)}</div>
      <div class="grow"></div>
      <a class="coins" href="#/wallet">${ic.coin}<span>${coins(state.me.coins)}</span></a>
    </div>
    <div class="banner"><img src="/covers/city.webp" alt="">
      <h2>${esc(BRAND.nameAr)} — ${esc(BRAND.taglineAr)}</h2>
      <p>${data.officialFollowers} متابع للحساب الرسمي</p>
      <a class="cta" href="#/wallet">اشحن كوينز</a>
    </div>
    <div class="chips">${cats.map(([id, n]) => `<button class="chip ${homeFilter === id ? "on" : ""}" data-cat="${id}">${n}</button>`).join("")}</div>
    <div class="rooms">
      ${rooms.length ? rooms.map((r) => `
        <a class="room" href="#/room/${r.id}">
          <div class="cov ${esc(r.cover)}"></div>
          <img class="covimg" src="${coverOf(r.cover)}" alt="" loading="lazy" onerror="this.style.display='none';this.parentNode.classList.add('nofoto')">
          <div class="top">
            ${r.listeners > 0
              ? `<span class="pill live"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 00-9 9v5a3 3 0 003 3h1v-8H5v-1a7 7 0 1114 0v1h-2v8h1a3 3 0 003-3v-5a9 9 0 00-9-9z"/></svg>${r.listeners}</span>`
              : `<span class="pill new">جديد</span>`}
            <span class="pill">${r.category === "music" ? "موسيقى" : r.category === "game" ? "ألعاب" : "دردشة"}</span>
          </div>
          <div class="scrim"></div>
          <div class="inner">
            <div class="name">${esc(r.name)}</div>
            <div class="host"><span class="hav">${avatarSvg(r.ownerId === "official" ? "a1" : "a3")}</span><span>${esc(r.ownerName)}</span></div>
            <div class="no">ID ${r.no}</div>
          </div>
        </a>`).join("") : `<div class="empty" style="grid-column:1/-1">مفيش غرف هنا لسه</div>`}
    </div>
    <button class="fab" id="newRoom">${ic.plus}غرفة جديدة</button>
    ${tabbar("#/rooms")}
  </div>`;
  app.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { homeFilter = b.dataset.cat; viewHome(); });
  app.querySelector("#newRoom").onclick = newRoomSheet;
}

function newRoomSheet() {
  const covers = ["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8"];
  let cover = "g1";
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h3>غرفة جديدة</h3>
    <label class="field"><span>اسم الغرفة</span><input id="rname" maxlength="30" placeholder="مثلاً: سهرة الأصحاب"></label>
    <div class="dim" style="margin-bottom:6px">شكل الغرفة</div>
    <div class="rooms" style="padding:0;grid-template-columns:repeat(4,1fr);gap:6px">
      ${covers.map((c) => `<button data-cov="${c}" style="height:52px;border-radius:12px" class="${c} ${c === cover ? "on" : ""}"></button>`).join("")}
    </div>
    <div style="height:14px"></div>
    <button class="btn" id="create">افتح الغرفة</button>
    <div style="height:8px"></div>
    <button class="btn ghost" id="cancel">إلغاء</button></div>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.onclick = (e) => { if (e.target === wrap) close(); };
  wrap.querySelector("#cancel").onclick = close;
  wrap.querySelectorAll("[data-cov]").forEach((b) => b.onclick = () => {
    cover = b.dataset.cov;
    wrap.querySelectorAll("[data-cov]").forEach((x) => x.classList.toggle("on", x.dataset.cov === cover));
  });
  wrap.querySelector("#create").onclick = async () => {
    const name = wrap.querySelector("#rname").value.trim();
    if (!name) return toast("اكتب اسم الغرفة");
    try {
      const r = await api("/rooms", { method: "POST", body: { name, cover } });
      close();
      go("#/room/" + r.id);
    } catch (e) { toast(e.message); }
  };
}

/* ---------- room ---------- */
let roomId = null;
async function viewRoom(id) {
  roomId = id;
  clearTimers();
  state.lastMsgId = 0;
  state.giftTarget = null;
  try {
    await api(`/rooms/${id}/join`, { method: "POST", body: {} });
  } catch (e) { toast(e.message); }
  voiceSocket(id);
  app.innerHTML = `<div class="roomView" id="rv"><div class="inner" id="rin"></div></div>`;
  await paintRoom();
  state.timers.push(setInterval(paintRoom, 6000));
  watchGlobal();
  state.timers.push(setInterval(watchGlobal, 60000));
}

async function paintRoom() {
  if (!roomId) return;
  let d;
  try { d = await api(`/rooms/${roomId}/state?since=0`); } catch { return; }
  state.roomData = d;
  const rv = document.getElementById("rv");
  if (!rv) return;
  let shell = document.getElementById("rin");
  if (!shell.dataset.built) {
    shell.dataset.built = "1";
    shell.innerHTML = `
      <div class="rTop">
        <a class="rCoins" href="#/wallet">${ic.coin}<span id="rcoins"></span></a>
        <div class="rCard">
          <span class="rCardAv" id="rCardAv"></span>
          <div class="rCardT"><b id="rtitle"></b><small id="rsub"></small></div>
        </div>
        <div class="rTopIcons">
          <button class="rIb" id="rexpand">${ic.expand}</button>
          <button class="rIb" id="rback">${ic.more}</button>
        </div>
      </div>
      <div class="rProg" id="rProg"><span>تقدم الهدايا</span><div class="gBar"><i id="rProgBar"></i></div><b id="rProgTxt"></b></div>
      <div class="seats" id="rseats"></div>
      <div class="rChat" id="rChat"></div>
      <div class="rInput" id="rInputWrap"><input id="rinput" placeholder="اكتب رسالة…" maxlength="300"><button class="ib" id="rsend">${ic.send}</button></div>
      <div class="rBar">
        <button class="rBarIc mic" id="rmic"></button>
        <button class="rBarIc" id="remoji">${ic.smile}</button>
        <button class="rBarIc" id="rchatBtn">${ic.chat}<span class="rBadge" id="rUnread"></span></button>
        <button class="rBarIc" id="rgift">${ic.gift}</button>
        <button class="rBarIc" id="rgrid">${ic.grid}</button>
      </div>`;
    document.getElementById("rback").onclick = () => { leaveRoom(); go("#/rooms"); };
    document.getElementById("rexpand").onclick = () => toast("الشاشة الكاملة قريب");
    document.getElementById("rgrid").onclick = () => state.roomData && roomTools(state.roomData);
    document.getElementById("rgift").onclick = () => state.roomData && giftSheet(state.roomData);
    document.getElementById("remoji").onclick = () => document.getElementById("rinput").focus();
    document.getElementById("rchatBtn").onclick = () => {
      const w = document.getElementById("rInputWrap");
      w.classList.toggle("on");
      if (w.classList.contains("on")) document.getElementById("rinput").focus();
    };
    document.getElementById("rmic").onclick = async () => {
      const on = !(state.roomData && state.roomData.myMic);
      const ok = await setMic(on);
      if (!ok) return;
      try { await api(`/rooms/${roomId}/mic`, { method: "POST", body: { on } }); } catch (e) { toast(e.message); }
      paintRoom();
    };
    const send = async () => {
      const inp = document.getElementById("rinput");
      const text = inp.value.trim();
      if (!text) return;
      inp.value = "";
      try { await api(`/rooms/${roomId}/say`, { method: "POST", body: { text } }); paintRoom(); } catch (e) { toast(e.message); }
    };
    document.getElementById("rsend").onclick = send;
    document.getElementById("rinput").onkeydown = (e) => { if (e.key === "Enter") send(); };
  }
  document.getElementById("rtitle").textContent = d.room.name;
  document.getElementById("rsub").textContent = "ID " + d.room.no;
  document.getElementById("rcoins").textContent = coins(state.me ? state.me.coins : 0);
  const cardAv = document.getElementById("rCardAv");
  const owner = d.seats[0] || (d.listeners || [])[0];
  if (cardAv && owner) cardAv.innerHTML = owner.photo ? `<img src="${owner.photo}" alt="">` : avatarSvg(owner.avatar);
  try {
    const ch = await api("/chats");
    const un = (ch.chats || []).reduce((a, c) => a + (c.unread || 0), 0);
    const bd = document.getElementById("rUnread");
    if (bd) { bd.textContent = un > 99 ? "99+" : String(un); bd.classList.toggle("on", un > 0); }
  } catch {}
  const pr = d.progress || { coins: 0, target: 50000 };
  const bar = document.getElementById("rProgBar"), pt = document.getElementById("rProgTxt");
  if (bar) bar.style.width = Math.min(100, Math.round((pr.coins / pr.target) * 100)) + "%";
  if (pt) pt.textContent = coins(pr.coins) + " من " + coins(pr.target);
  if (d.packet && d.packet.left > 0 && !d.packet.mine && !d.packet.owner) {
    let pkEl = document.getElementById("pkClaim");
    if (!pkEl) {
      pkEl = document.createElement("button");
      pkEl.id = "pkClaim"; pkEl.className = "pkClaim";
      document.getElementById("rChat").appendChild(pkEl);
      pkEl.onclick = async () => {
        try { const r = await api(`/packets/${d.packet.id}/claim`, { method: "POST" }); toast("خدت " + r.share + " كوين"); pkEl.remove(); paintRoom(); } catch (e) { toast(e.message); }
      };
    }
    pkEl.textContent = `افتح شنطة ${coins(d.packet.coins)} · فاضل ${d.packet.left}`;
  }
  const micBtn = document.getElementById("rmic");
  micBtn.className = "rBarIc mic " + (d.myMic ? "on" : "");
  micBtn.innerHTML = d.myMic ? ic.mic : ic.micOff;

  const seatsEl = document.getElementById("rseats");
  seatsEl.innerHTML = d.seats.slice(0, 8).map((p, i) => {
    if (!p) return `<div class="seat empty" data-seat="${i}"><span class="sCircle"><span class="plus">+</span></span><small class="num">${i + 1}</small></div>`;
    return `<div class="seat" data-user="${p.id}" data-seat="${i}">
      ${i === 0 ? `<span class="crown">${ic.crown}</span>` : ""}
      <span class="sCircle ${p.micOn ? "on" : ""}">${p.photo ? `<img src="${p.photo}" alt="">` : avatarSvg(p.avatar)}</span>
      <small class="nm">${esc(p.name)}</small></div>`;
  }).join("");
  seatsEl.querySelectorAll("[data-seat]").forEach((el) => el.onclick = async () => {
    const seat = Number(el.dataset.seat);
    const uid = el.dataset.user;
    if (uid) { state.giftTarget = uid; openUser(uid); return; }
    try { await api(`/rooms/${roomId}/join`, { method: "POST", body: { seat } }); paintRoom(); } catch (e) { toast(e.message); }
  });

  const chatEl = document.getElementById("rChat");
  const nearBottom = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 60;
  chatEl.innerHTML = d.messages.length
    ? d.messages.map((m) => {
        if (m.kind === "gift") {
          return `<div class="giftMsg">${giftArt(m.giftId)}<div class="gTxt"><b>${esc(m.user.name)}</b> بعت هدية ×${m.giftCount}</div></div>`;
        }
        if (m.kind === "packet") {
          return `<div class="packetMsg"><b>${esc(m.text)}</b></div>`;
        }
        return `<div class="msg"><div class="mHead"><span class="mBadge">${m.user.level || 1}</span><span class="who">${esc(m.user.name)}</span>${m.user.official ? ic.verified : ""}</div><div class="bubble">${esc(m.text)}</div></div>`;
      }).join("")
    : `<div class="empty">ابدأ الكلام…</div>`;
  if (nearBottom) chatEl.scrollTop = chatEl.scrollHeight;
}

async function leaveRoom() {
  clearTimers();
  voiceClose();
  if (roomId) { try { await api(`/rooms/${roomId}/leave`, { method: "POST" }); } catch {} }
  roomId = null;
  state.lastMsgId = 0;
}

/* ---------- gift engine: panel, effects, combo, global ---------- */
let gPanel = null;
let gCombo = { giftId: null, n: 0, at: 0 };
let globalSince = 0;
const gTier = (price) => (price >= 3999 ? 4 : price >= 999 ? 3 : price >= 199 ? 2 : 1);

function fxLayer() {
  let el = document.getElementById("fxLayer");
  if (!el) { el = document.createElement("div"); el.id = "fxLayer"; document.body.appendChild(el); }
  return el;
}

function giftFx(gift, count, combo, price) {
  const tier = gTier(price);
  const el = document.createElement("div");
  el.className = "gfx t" + tier;
  el.innerHTML = `<div class="gfxArt"><img src="/gifts/${gift.id}.webp" alt=""></div>
    <div class="gfxName">${esc(gift.name)}${count > 1 ? " ×" + count : ""}</div>
    ${combo > 1 ? `<div class="gfxCombo">كومبو ×${combo}</div>` : ""}`;
  fxLayer().appendChild(el);
  setTimeout(() => el.remove(), tier >= 3 ? 2600 : 1900);
}

function rainFx(gift) {
  const layer = fxLayer();
  const el = document.createElement("div");
  el.className = "rainFx";
  el.innerHTML = `<div class="rainWord">هدية عامة</div><img src="/gifts/${gift.id}.webp" alt="">
    <div class="rainNote">شنطة كوينز نزلت لكل اللي في الغرفة</div>`;
  layer.appendChild(el);
  for (let i = 0; i < 14; i++) {
    const b = document.createElement("i");
    b.className = "rainBag";
    b.style.left = Math.round(Math.random() * 88 + 4) + "%";
    b.style.animationDelay = (Math.random() * 1.2).toFixed(2) + "s";
    b.style.transform = "scale(" + (0.7 + Math.random() * 0.6).toFixed(2) + ")";
    layer.appendChild(b);
  }
  setTimeout(() => { el.remove(); layer.querySelectorAll(".rainBag").forEach((n) => n.remove()); }, 4200);
}

function globalBanner(ev) {
  const el = document.createElement("div");
  el.className = "gBanner";
  const txt = ev.kind === "packet"
    ? `${ev.from} نزّل شنطة ${coins(ev.coins)} كوين في غرفة ${ev.room || ""}`
    : `${ev.from} بعت ${ev.giftId ? "" : ""}هدية ${coins(ev.coins)} لـ ${ev.to} في غرفة ${ev.room || ""}`;
  el.innerHTML = `<span class="gBArt"><img src="/gifts/${ev.giftId || "star"}.webp" alt=""></span><span class="gBTxt">${esc(txt)}</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 4200);
  setTimeout(() => el.remove(), 5000);
}

async function watchGlobal() {
  try {
    const r = await api(`/global?since=${globalSince}`);
    const evs = (r.events || []).filter((e) => e.id > globalSince).sort((a, b) => a.id - b.id);
    if (evs.length) {
      globalSince = evs[evs.length - 1].id;
      const last = evs[evs.length - 1];
      if (Date.now() - last.at < 60000) globalBanner(last);
    }
  } catch {}
}

async function giftPanel(roomData) {
  return api(`/gift-panel?room=${encodeURIComponent(roomId || "")}`);
}

async function giftSheet(roomData, chat) {
  const gifts = state.boot.gifts;
  const cats = state.boot.categories;
  const targets = [];
  if (chat) targets.push(chat.user);
  else { (roomData.seats || []).forEach((p) => p && targets.push(p)); (roomData.listeners || []).forEach((p) => targets.push(p)); }
  if (!targets.length) return toast("مفيش حد في الغرفة تبعتله");
  const tgt = targets.find((t) => t.id === state.giftTarget) || targets.find((t) => t.official) || targets[0];
  state.giftTarget = tgt.id;
  let qty = 1;
  let tab = "gifts";
  let useInv = false;
  let inv = {};
  let deal = null, drawOn = true, bundle = null, topSender = null, progress = null, packet = null, bal = 0;
  try {
    const p = await giftPanel(roomData || {});
    gPanel = p;
    (p.inventory || []).forEach((i) => { inv[i.giftId] = i.count; });
    deal = p.discount; drawOn = p.draw; bundle = p.bundle; topSender = p.topSender; progress = p.progress; packet = p.packet; bal = p.coins;
  } catch (e) { toast(e.message); return; }
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  const priceOf = (g) => (deal && deal.giftId === g.id ? Math.round(g.price * (100 - deal.percent) / 100) : g.price);
  const selGift = () => gifts.find((g) => g.id === state.giftSel);
  const draw = () => {
    const list = gifts.filter((g) => g.category === state.giftCat);
    const g = selGift();
    const total = g ? (useInv ? 0 : priceOf(g) * qty) : 0;
    const invCount = g ? inv[g.id] || 0 : 0;
    const body = tab === "gifts"
      ? `<div class="gcats">${cats.map((c) => `<button data-cat="${c.id}" class="${state.giftCat === c.id ? "on" : ""}">${esc(c.name)}</button>`).join("")}</div>
        <div class="ggrid">${list.map((gg) => `
          <button class="gitem ${state.giftSel === gg.id ? "on" : ""}" data-gift="${gg.id}">
            ${deal && deal.giftId === gg.id ? `<span class="gDeal">-${deal.percent}%</span>` : ""}
            ${inv[gg.id] ? `<span class="gOwn">${inv[gg.id]}</span>` : ""}
            ${giftArt(gg.id)}<b>${esc(gg.name)}</b>
            <span class="gPrice">${deal && deal.giftId === gg.id ? `<s>${gg.price}</s>${priceOf(gg)}` : gg.price}</span>
          </button>`).join("")}</div>`
      : tab === "bag"
      ? `<div class="gBag">${Object.keys(inv).length
          ? Object.entries(inv).map(([id, n]) => {
              const gg = gifts.find((x) => x.id === id);
              if (!gg) return "";
              return `<button class="gitem ${state.giftSel === id && useInv ? "on" : ""}" data-bag="${id}">${giftArt(id)}<b>${esc(gg.name)}</b><span class="gOwn inline">${n}</span></button>`;
            }).join("")
          : `<div class="empty">شنطتك فاضية. اسحب سحب مجاني أو خد باقة اليوم.</div>`}</div>
        <div class="gDaily">
          <button class="gDailyCard" id="gDraw" ${drawOn ? "" : "disabled"}>
            <span class="gDIcon">${ic.gift}</span>
            <div class="t"><b>سحب مجاني</b><small>${drawOn ? "هدية كل يوم ببلاش" : "سحبت النهارده، تعال بكرة"}</small></div>
          </button>
          <button class="gDailyCard" id="gBundle" ${bundle && bundle.claimed ? "disabled" : ""}>
            <span class="gDIcon gold">${ic.coin}</span>
            <div class="t"><b>باقة اليوم · ${bundle ? bundle.price : 199}</b><small>${bundle && bundle.claimed ? "خدتها النهارده" : `${bundle ? bundle.gifts : 5} هدايا عشوائية لشنطتك`}</small></div>
          </button>
        </div>`
      : `<div class="gPacket">
          <b>شنطة كوينز</b>
          <p class="dim">نزّل شنطة في الغرفة، وكل واحد يفتح نصيبه. الكوينز بتتخصم منك على طول.</p>
          <div class="row" style="gap:8px;margin:10px 0">
            ${[500, 1000, 2000, 5000].map((c) => `<button class="chip ${state.pkCoins === c ? "on" : ""}" data-pk="${c}">${coins(c)}</button>`).join("")}
          </div>
          <button class="btn" id="pkSend">نزّل الشنطة · ${coins(state.pkCoins || 500)}</button>
        </div>`;
    wrap.innerHTML = `<div class="sheet giftSheet"><div class="grab"></div>
      <div class="gTop"><b class="gTitle">الهدايا</b><span class="gBal">${ic.coin}${coins(bal)}</span></div>
      <div class="gTargets">${targets.map((t) => `<button class="gTgt ${t.id === tgt.id ? "on" : ""}" data-tgt="${t.id}">${avatar(t.avatar, "av xs", t.photo)}<span>${esc(t.name)}</span></button>`).join("")}</div>
      ${progress ? `<div class="gProg"><span>تقدم هدايا الغرفة</span><div class="gBar"><i style="width:${Math.min(100, Math.round((progress.coins / progress.target) * 100))}%"></i></div><b>${coins(progress.coins)} من ${coins(progress.target)}</b></div>` : ""}
      ${topSender ? `<div class="gTopS">${avatar(topSender.avatar, "av xs", topSender.photo)}<span>${esc(topSender.name)}</span><small>أكبر مرسل هدايا · ${coins(topSender.total)}</small></div>` : ""}
      <div class="gTabs">
        <button data-tab="gifts" class="${tab === "gifts" ? "on" : ""}">الهدايا</button>
        <button data-tab="bag" class="${tab === "bag" ? "on" : ""}">شنطتي${Object.values(inv).reduce((a, b) => a + b, 0) ? " · " + Object.values(inv).reduce((a, b) => a + b, 0) : ""}</button>
        <button data-tab="packet" class="${tab === "packet" ? "on" : ""}">شنطة كوينز</button>
      </div>
      ${body}
      ${tab === "gifts" ? `<div class="sendBar">
        ${g && g.single
          ? `<span class="singleTag">هدية فردية · مرة واحدة</span>`
          : `<div class="qty"><button data-q="-1">−</button><span id="q">${qty}</span><button data-q="1">+</button></div>`}
        ${invCount ? `<button class="invToggle ${useInv ? "on" : ""}" id="invToggle">من الشنطة (${invCount})</button>` : ""}
        <div style="flex:1"></div>
        <button class="btn sm" id="sendGift" style="padding:11px 18px">${g ? (useInv ? "إرسال من الشنطة" : "إرسال · " + coins(total)) : "اختار هدية"}</button>
      </div>` : ""}
    </div>`;
    wrap.querySelectorAll("[data-cat]").forEach((b) => (b.onclick = () => { state.giftCat = b.dataset.cat; draw(); }));
    wrap.querySelectorAll("[data-gift]").forEach((b) => (b.onclick = () => { state.giftSel = b.dataset.gift; useInv = false; draw(); }));
    wrap.querySelectorAll("[data-bag]").forEach((b) => (b.onclick = () => { state.giftSel = b.dataset.bag; useInv = true; draw(); }));
    wrap.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; draw(); }));
    wrap.querySelectorAll("[data-tgt]").forEach((b) => (b.onclick = () => { state.giftTarget = b.dataset.tgt; giftSheet(roomData); wrap.remove(); }));
    wrap.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => { qty = Math.max(1, Math.min(99, qty + Number(b.dataset.q))); draw(); }));
    wrap.querySelectorAll("[data-pk]").forEach((b) => (b.onclick = () => { state.pkCoins = Number(b.dataset.pk); draw(); }));
    const it = wrap.querySelector("#invToggle");
    if (it) it.onclick = () => { useInv = !useInv; draw(); };
    const sg = wrap.querySelector("#sendGift");
    if (sg) sg.onclick = async () => {
      const g2 = selGift();
      if (!g2) return toast("اختار هدية");
      const n2 = g2.single ? 1 : qty;
      try {
        const r = chat
          ? await api("/gifts/send", { method: "POST", body: { giftId: g2.id, toUserId: tgt.id, count: n2, useInventory: useInv, convId: chat.convId } })
          : await api(`/rooms/${roomId}/gift`, { method: "POST", body: { giftId: g2.id, toUserId: tgt.id, count: n2, useInventory: useInv } });
        if (r.coins !== undefined && state.me) state.me.coins = r.coins;
        const now2 = Date.now();
        if (g2.single) gCombo = { giftId: null, n: 0, at: 0 };
        else if (gCombo.giftId === g2.id && now2 - gCombo.at < 20000) gCombo.n += 1;
        else { gCombo = { giftId: g2.id, n: 1, at: now2 }; }
        gCombo.at = now2;
        giftFx(g2, n2, g2.single ? 0 : gCombo.n, r.price || g2.price * n2);
        if (r.global) { rainFx(g2); }
        if (r.global) watchGlobal();
        bal = r.coins !== undefined ? r.coins : bal;
        const balEl = wrap.querySelector(".gBal");
        if (balEl) balEl.innerHTML = ic.coin + coins(bal);
        if (chat) { wrap.remove(); if (state.chatRepaint) state.chatRepaint(); } else paintRoom();
      } catch (e) { toast(e.message); }
    };
    const gd = wrap.querySelector("#gDraw");
    if (gd) gd.onclick = async () => {
      try {
        const r = await api("/gifts/draw", { method: "POST" });
        inv[r.gift.id] = (inv[r.gift.id] || 0) + 1;
        giftFx(r.gift, 1, 0, r.gift.price);
        toast("كسبت " + r.gift.name + " في شنطتك");
        drawOn = false; draw();
      } catch (e) { toast(e.message); }
    };
    const gb = wrap.querySelector("#gBundle");
    if (gb) gb.onclick = async () => {
      try {
        const r = await api("/gifts/bundle", { method: "POST" });
        r.gifts.forEach((g3) => { inv[g3.id] = (inv[g3.id] || 0) + 1; });
        toast("الباقة في شنطتك: " + r.gifts.map((g3) => g3.name).join("، "));
        if (bundle) bundle.claimed = true;
        if (state.me) state.me.coins = Math.max(0, (state.me.coins || 0) - 199);
        draw();
      } catch (e) { toast(e.message); }
    };
    const pk = wrap.querySelector("#pkSend");
    if (pk) pk.onclick = async () => {
      try {
        await api(`/rooms/${roomId}/packet`, { method: "POST", body: { coins: state.pkCoins || 500, parts: 4 } });
        wrap.remove(); toast("الشنطة نزلت في الغرفة"); paintRoom();
      } catch (e) { toast(e.message); }
    };
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  };
  draw();
  document.body.appendChild(wrap);
}

/* ---------- room tools ---------- */
function roomTools(roomData) {
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  const fx = roomData.effects !== false;
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h3>أدوات الغرفة</h3>
    <div class="item"><span class="rowIcon">${ic.gift}</span><div class="t"><b>مؤثرات الهدايا</b><small>${fx ? "مفتوحة في الغرفة" : "مقفولة"}</small></div>
      <button class="switch ${fx ? "on" : ""}" id="fxSw"><i></i></button></div>
    <a class="item" href="#/gifts"><span class="rowIcon">${ic.gift}</span><div class="t"><b>كروت الهدايا</b><small>اللي وصلك واللي بعته</small></div><span class="chev">‹</span></a>
    <a class="item" href="#/rank"><span class="rowIcon">${ic.trophy}</span><div class="t"><b>ترتيب الغرف</b><small>أكبر المرسلين والمستلمين</small></div><span class="chev">‹</span></a>
    <button class="item" id="shareRoom"><span class="rowIcon">${ic.chat}</span><div class="t"><b>شارك الغرفة</b><small>انسخ اللينك وابعته</small></div><span class="chev">‹</span></button>
    <button class="item" id="leaveRoom"><span class="rowIcon">${ic.back}</span><div class="t"><b>اخرج من الغرفة</b><small>ترجع لقائمة الغرف</small></div><span class="chev">‹</span></button>
  </div>`;
  document.body.appendChild(wrap);
  wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  wrap.querySelector("#fxSw").onclick = async () => {
    try {
      const on = !(roomData.effects !== false);
      await api(`/rooms/${roomId}/effects`, { method: "POST", body: { on } });
      roomData.effects = on;
      toast(on ? "المؤثرات مفتوحة" : "المؤثرات مقفولة");
      wrap.remove();
    } catch (e) { toast(e.message); }
  };
  wrap.querySelector("#shareRoom").onclick = async () => {
    const link = location.origin + "/#/room/" + roomId;
    try { await navigator.clipboard.writeText(link); toast("اتنسخ اللينك"); } catch { toast(link); }
  };
  wrap.querySelector("#leaveRoom").onclick = () => { wrap.remove(); leaveRoom(); go("#/rooms"); };
  wrap.querySelectorAll("a.item").forEach((a) => (a.onclick = () => wrap.remove()));
}

/* ---------- gift cards screen ---------- */
async function viewGiftCards() {
  const d = await api("/gifts/cards");
  const card = (c, dir) => `<div class="gCard">
      ${giftArt(c.giftId)}
      <div class="t"><b>${esc(c.who || "مستخدم")}</b><small>${dir === "in" ? "بعتها لك" : "بعتها له"} · ×${c.count}</small></div>
      <div class="gCAmm">${dir === "in" ? "+" : "-"}${coins(c.coins)}</div>
    </div>`;
  app.innerHTML = `<div class="screen">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>كروت الهدايا</h1></div>
    <div class="pad"><h3 class="secTitle">وصلتلك</h3></div>
    <div class="list">${d.received.length ? d.received.map((c) => card(c, "in")).join("") : `<div class="empty">لسه محدش بعتلك هدية</div>`}</div>
    <div class="pad"><h3 class="secTitle">بعتها</h3></div>
    <div class="list">${d.sent.length ? d.sent.map((c) => card(c, "out")).join("") : `<div class="empty">لسه مبعتش هدايا</div>`}</div>
  </div>`;
}

/* ---------- rank ---------- */
async function viewRank() {
  const d = await api("/rank");
  const row = (u, i, key) => `<div class="item"><span class="rankNo ${i < 3 ? "top" : ""}">${i + 1}</span>
    ${avatar(u.avatar, "av sm")}<div class="t"><b>${esc(u.name)}</b><small>${coins(u[key])} كوين</small></div></div>`;
  app.innerHTML = `<div class="screen">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>ترتيب الغرف</h1></div>
    <div class="pad"><h3 class="secTitle">أكبر المرسلين</h3></div>
    <div class="list">${d.senders.length ? d.senders.map((u, i) => row(u, i, "total")).join("") : `<div class="empty">لسه مفيش هدايا</div>`}</div>
    <div class="pad"><h3 class="secTitle">أكبر المستلمين</h3></div>
    <div class="list">${d.receivers.length ? d.receivers.map((u, i) => row(u, i, "total")).join("") : `<div class="empty">لسه مفيش هدايا</div>`}</div>
  </div>`;
}

/* ---------- wallet purchase (transfer, then owner confirms) ---------- */
function buySheet(pack, payPhone, done, kind) {
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  wrap.innerHTML = `<div class="sheet"><div class="grab"></div>
    <h3>شراء ${pack.coins} ${kind === "diamonds" ? "ألماسة" : "كوين"}</h3>
    <div class="payBox">
      <div class="payRow"><span>المطلوب</span><b>${pack.price}</b></div>
      <div class="payRow"><span>حوّل على</span><b class="payNum" id="payNum">${esc(payPhone || "")}</b></div>
      <div class="payRow"><span>الطريقة</span><b>فودافون كاش</b></div>
    </div>
    <p class="dim" style="margin:10px 2px">حوّل المبلغ على الرقم اللي فوق، وبعدين اكتب رقمك اللي حوّلت منه وابعت الطلب. الكوينز بتتضاف بعد ما يتأكد التحويل.</p>
    <input class="inp" id="sender" placeholder="الرقم أو الاسم اللي حوّلت منه" maxlength="40">
    <div style="height:10px"></div>
    <button class="btn" id="sendReq">ابعت الطلب</button>
  </div>`;
  document.body.appendChild(wrap);
  wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  wrap.querySelector("#payNum").onclick = async () => {
    try { await navigator.clipboard.writeText(payPhone || ""); toast("اتنسخ الرقم"); } catch {}
  };
  wrap.querySelector("#sendReq").onclick = async () => {
    const sender = wrap.querySelector("#sender").value.trim();
    if (!sender) return toast("اكتب رقمك");
    try {
      await api("/purchases", { method: "POST", body: { coins: pack.coins, sender, kind: kind || "coins" } });
      wrap.remove(); toast("الطلب وصل، مستني التأكيد"); done();
    } catch (e) { toast(e.message); }
  };
}

/* ---------- diamonds ---------- */
let dTab = "buy";
async function viewDiamonds() {
  const d = await api("/wallet");
  const rows = (d.diamondPacks || []).map((p, i) => `
    <button class="dRow ${i === 2 ? "best" : ""}" data-dpack="${p.diamonds}">
      ${i === 2 ? '<span class="dBest">أفضل عرض</span>' : ""}
      <span class="dPrice">${p.price}</span>
      <span class="dAmt">${p.diamonds.toLocaleString("en-US")}<i>${ic.gem || ic.coin}</i></span>
    </button>`).join("");
  app.innerHTML = `
  <div class="screen diamV2">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>الألماس</h1></div>
    <div class="balRow">
      <div class="balGem">${ic.gem || ic.coin}</div>
      <div class="balTxt"><div class="balNum">${(d.diamonds || 0).toLocaleString("en-US")}</div><div class="balLbl">رصيد الحساب</div></div>
    </div>
    <div class="dTabs">
      <button data-dtab="buy" class="${dTab === "buy" ? "on" : ""}">تبديل الكوينز</button>
      <button data-dtab="cash" class="${dTab === "cash" ? "on" : ""}">السحب نقدًا</button>
    </div>
    ${dTab === "buy"
      ? `<div class="dLadder">${rows}</div>
         <div class="legal">الأسعار مؤقتة ومش نهائية. التحويل على ${esc(d.payPhone || "")} ثم التأكيد من الإدارة.</div>
         <div class="pad"><h3 class="secTitle">بدّل كوينزك</h3></div>
         <div class="exRow">
           <input class="inp" id="exCoins" inputmode="numeric" placeholder="عدد الكوينز">
           <button class="btn sm" id="exGo">بدّل</button>
         </div>
         <div class="legal">كل ${d.rate} كوين = ١ ألماسة.</div>`
      : `<div class="empty" style="padding:40px 20px;text-align:center">السحب النقدي مش متاح لسه.<br><small class="dim">محتاج شروط السحب من صاحب التطبيق قبل ما يتفتح.</small></div>`}
    ${tabbar("#/me")}
  </div>`;
  app.querySelectorAll("[data-dtab]").forEach((b) => (b.onclick = () => { dTab = b.dataset.dtab; viewDiamonds(); }));
  app.querySelectorAll("[data-dpack]").forEach((b) => (b.onclick = () => {
    const pack = d.diamondPacks.find((p) => p.diamonds === Number(b.dataset.dpack));
    buySheet({ coins: pack.diamonds, price: pack.price }, d.payPhone, () => viewDiamonds(), "diamonds");
  }));
  const ex = app.querySelector("#exGo");
  if (ex) ex.onclick = async () => {
    const n = Number(app.querySelector("#exCoins").value || 0);
    if (!n) return toast("اكتب عدد الكوينز");
    try { const r = await api("/diamonds/exchange", { method: "POST", body: { coins: n } }); toast("بقى عندك " + r.diamonds + " ألماسة"); viewDiamonds(); } catch (e) { toast(e.message); }
  };
}

/* ---------- owner panel: confirm transfers ---------- */
async function viewAdmin() {
  const d = await api("/admin/purchases");
  app.innerHTML = `<div class="screen">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>طلبات الشحن</h1><div class="grow"></div><span class="dim">${d.pending} مستني</span></div>
    <div class="list">${d.purchases.length ? d.purchases.map((p) => `
      <div class="buyRow ${p.status}">
        ${avatar(p.avatar, "av sm", p.photo)}
        <div class="t"><b>${esc(p.name || "مستخدم")}</b>
          <small>${p.coins} ${p.kind === "diamonds" ? "ألماسة" : "كوين"} · ${esc(p.price)} · حوّل من ${esc(p.sender || "")}</small>
          <small class="dim">${p.phone ? esc(p.phone) + " · " : ""}${timeAgo(p.at)}</small></div>
        ${p.status === "pending"
          ? `<div class="buyActs"><button class="okBtn" data-ok="${p.id}">تأكيد</button><button class="noBtn" data-no="${p.id}">رفض</button></div>`
          : `<span class="buyState ${p.status}">${p.status === "confirmed" ? "اتأكد" : "مرفوض"}</span>`}
      </div>`).join("") : `<div class="empty">مفيش طلبات</div>`}</div>
  </div>`;
  app.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = async () => {
    try { await api(`/admin/purchases/${b.dataset.ok}/confirm`, { method: "POST" }); toast("اتأكد واتحولت الكوينز"); viewAdmin(); } catch (e) { toast(e.message); }
  }));
  app.querySelectorAll("[data-no]").forEach((b) => (b.onclick = async () => {
    try { await api(`/admin/purchases/${b.dataset.no}/reject`, { method: "POST" }); viewAdmin(); } catch (e) { toast(e.message); }
  }));
}

/* ---------- moments ---------- */
async function viewMoments() {
  const d = await api("/moments");
  app.innerHTML = `
  <div class="screen">
    <div class="topbar"><h1>اللحظات</h1><div class="grow"></div>
      <button class="icon-btn" id="newPost">${ic.plus}</button></div>
    <div class="stories">
      <button class="story" id="newPost2"><span class="sring add">${ic.plus}</span><span>لحظتك</span></button>
      ${[...new Map(d.posts.map((p) => [p.user.id, p.user])).values()].map((u) => `
        <button class="story" data-open="${u.id}"><span class="sring">${avatarSvg(u.avatar)}</span><span>${esc(u.name.split(" ")[0])}</span></button>`).join("")}
    </div>
    ${d.posts.length ? d.posts.map((p) => `
      <div class="momentCard ${p.liked ? "liked" : ""}">
        <div class="mh">${avatar(p.user.avatar, "av", p.user.photo)}
          <div class="t"><b>${esc(p.user.name)}</b> ${p.user.verified ? ic.verified : ""}<div class="dim">${timeAgo(p.at)}</div></div></div>
        <div class="mb">${esc(p.text)}</div>
        <div class="ma">
          <button class="like" data-like="${p.id}">${ic.heart}${p.likes}</button>
          <button data-open="${p.user.id}">${ic.comment}${p.comments}</button>
        </div>
      </div>`).join("") : `<div class="empty">مفيش لحظات لسه. اكتب أول واحدة.</div>`}
    ${tabbar("#/moments")}
  </div>`;
  app.querySelectorAll("[data-like]").forEach((b) => b.onclick = async () => {
    try { await api(`/moments/${b.dataset.like}/like`, { method: "POST" }); viewMoments(); } catch (e) { toast(e.message); }
  });
  app.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => openUser(b.dataset.open));
  const composer = () => {
    const wrap = document.createElement("div");
    wrap.className = "sheetWrap";
    wrap.innerHTML = `<div class="sheet"><div class="grab"></div><h3>لحظة جديدة</h3>
      <textarea id="ptext" rows="5" style="width:100%;padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid var(--line)" maxlength="500" placeholder="بتفكر في إيه؟"></textarea>
      <div style="height:12px"></div><button class="btn" id="psend">نشر</button></div>`;
    document.body.appendChild(wrap);
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
    wrap.querySelector("#psend").onclick = async () => {
      const text = wrap.querySelector("#ptext").value.trim();
      if (!text) return;
      try { await api("/moments", { method: "POST", body: { text } }); wrap.remove(); viewMoments(); } catch (e) { toast(e.message); }
    };
  };
  app.querySelector("#newPost").onclick = composer;
  const np2 = app.querySelector("#newPost2");
  if (np2) np2.onclick = composer;
}

/* ---------- chats ---------- */
/* ---------- messages screen ---------- */
function notifierStart() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (state.notifier) return;
  state.notifier = setInterval(async () => {
    if (document.visibilityState === "visible") return;
    try {
      const d = await api("/chats");
      const c = d.chats.find((x) => x.unread > 0 && x.at > (state.notifiedAt || 0));
      if (!c) return;
      state.notifiedAt = c.at;
      new Notification(BRAND.nameAr, { body: c.user.name + ": " + (c.text || "رسالة جديدة"), icon: "/icon.svg" });
    } catch {}
  }, 20000);
}

async function viewChats() {
  const [d, h] = await Promise.all([api("/chats"), api("/home").catch(() => ({ rooms: [] }))]);
  const live = (h.rooms || []).filter((r) => r.listeners > 0).slice(0, 10);
  const bannerOff = localStorage.getItem("sawa_notify_off") === "1";
  const canNotify = "Notification" in window && Notification.permission === "default";
  const showBanner = !bannerOff && canNotify;
  const rows = d.chats.slice().sort((a, b) => (a.user.official ? 1 : 0) - (b.user.official ? 1 : 0) || b.at - a.at);
  app.innerHTML = `
  <div class="screen msgsV2">
    <div class="mTop">
      <div class="mTitle"><h1>رسالة</h1><a class="mTab" href="#/contacts">جهات الاتصال</a></div>
      <div class="mIcons"><a class="hIc" href="#/contacts">${ic.search}</a><button class="hIc" id="mFilter">${ic.filter}</button></div>
    </div>
    ${showBanner ? `<div class="mBanner">
      <button class="mBX" id="mClose">×</button>
      <span class="mBIcon">${ic.bell}</span>
      <div class="t"><b>فعّل الإشعارات</b><small>عشان تعرف بالرسائل الجديدة وانت في التطبيق</small></div>
      <button class="mBGo" id="mEnable">تفعيل</button>
    </div>` : ""}
    ${live.length ? `<div class="party">
      <div class="partyHead">انضم إلى الحفلة</div>
      <div class="partyRow">${live.map((r) => `<a class="partyIt" href="#/room/${r.id}">
        <span class="partyAv"><img src="${coverOf(r.cover)}" alt=""><i class="pMic">${ic.mic}</i></span>
        <small>${esc(r.name)}</small></a>`).join("")}</div>
    </div>` : ""}
    <div class="mList">${rows.length ? rows.map((c) => `
      <a class="mRow" href="#/chat/${c.id}">
        <span class="mAvWrap">
          ${c.user.official ? `<span class="av logoAv"><img src="/icon.svg" alt=""></span>` : avatar(c.user.avatar, "av", c.user.photo)}
          ${c.online ? `<i class="onDot"></i>` : ""}
        </span>
        <div class="t">
          <div class="mName"><b>${esc(c.user.name)}</b>${c.user.verified ? ic.verified : ""}${c.isNew ? `<span class="pNew">NEW</span>` : ""}</div>
          <small>${esc(c.text || "ابدأ الكلام")}</small>
        </div>
        <div class="mMeta"><span class="tm">${timeAgo(c.at)}</span>${c.unread > 0 ? `<span class="unreadDot">${c.unread > 99 ? "99+" : c.unread}</span>` : ""}</div>
      </a>`).join("") : `<div class="empty">مفيش رسائل لسه</div>`}
    </div>
    ${tabbar("#/chats")}
  </div>`;
  const en = app.querySelector("#mEnable");
  if (en) en.onclick = async () => {
    try {
      const p = await Notification.requestPermission();
      if (p === "granted") { notifierStart(); toast("الإشعارات اتفعلت"); viewChats(); }
      else toast("الإشعارات مقفولة من إعدادات المتصفح");
    } catch { toast("الإشعارات مش متاحة هنا"); }
  };
  const cl = app.querySelector("#mClose");
  if (cl) cl.onclick = () => { localStorage.setItem("sawa_notify_off", "1"); viewChats(); };
  const mf = app.querySelector("#mFilter");
  if (mf) mf.onclick = () => toast("فلتر الرسائل قريب");
  notifierStart();
}

/* ---------- contacts screen ---------- */
async function viewContacts() {
  const pl = await api("/people");
  app.innerHTML = `
  <div class="screen">
    <div class="mTop"><div class="mTitle"><h1>جهات الاتصال</h1><a class="mTab" href="#/chats">رسالة</a></div>
      <div class="mIcons"><a class="hIc" href="#/chats">${ic.back}</a></div></div>
    <div class="mList">${pl.people.map((u) => `
      <button class="mRow" data-open="${u.id}">
        <span class="mAvWrap">${avatar(u.avatar, "av", u.photo)}</span>
        <div class="t"><div class="mName"><b>${esc(u.name)}</b>${u.verified ? ic.verified : ""}</div><small>${esc(u.status || "لسه مكتبش حاجة")}</small></div>
      </button>`).join("")}</div>
    ${tabbar("#/chats")}
  </div>`;
  app.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openUser(b.dataset.open)));
}

/* ---------- 1:1 chat ---------- */
async function viewChat(convId) {
  clearTimers();
  let other = null;
  const paint = async () => {
    let d;
    try { d = await api(`/chats/${convId}`); } catch { return; }
    other = d.other;
    const box = document.getElementById("cbody");
    const atBottom = box ? box.scrollHeight - box.scrollTop - box.clientHeight < 90 : true;
    const first = !document.getElementById("cbody");
    app.innerHTML = `
      <div class="screen noTabs chatV2" style="padding-bottom:0">
        <div class="cTop">
          <button class="cBack" id="cback">${ic.back}</button>
          <div class="cWho"><b>${esc(d.other?.name || "")}</b>${d.other?.isOfficial ? ic.verified : ""}</div>
          <button class="cMore" id="cmore">⋯</button>
        </div>
        <div class="chatBody" id="cbody">
          ${d.messages.map((m) => {
            if (m.kind === "gift") return `<div class="cGift ${m.mine ? "me" : "them"}">${giftArt(m.text)}<span>${m.mine ? "بعت هدية" : "وصلتك هدية"}</span></div>`;
            if (m.kind === "image") return `<div class="cImgRow ${m.mine ? "me" : "them"}"><img src="${m.text}" alt=""></div>`;
            return `<div class="cRow ${m.mine ? "me" : "them"}">
              ${m.mine ? "" : avatar(m.from.avatar, "av xs", m.from.photo)}
              <div class="bubble ${m.mine ? "me" : "them"}">${esc(m.text)}</div></div>`;
          }).join("") || `<div class="empty">قول أهلاً</div>`}
        </div>
        <div class="cInputBar"><input id="cin" placeholder="ادخل نصا" maxlength="500"><button class="cSend" id="csend">${ic.send}</button></div>
        <div class="cTools">
          <button class="cTool" id="tPlus">${ic.plus}</button>
          <button class="cTool" id="tGift">${ic.gift}</button>
          <button class="cTool" id="tEmoji">${ic.smile}</button>
          <button class="cTool soon" id="tCam">${ic.video}<i>قريب</i></button>
          <button class="cTool" id="tImg">${ic.image}</button>
        </div>
      </div>`;
    const b = document.getElementById("cbody");
    if (atBottom || first) b.scrollTop = b.scrollHeight;
    document.getElementById("cback").onclick = () => { clearTimers(); state.chatRepaint = null; go("#/chats"); };
    document.getElementById("cmore").onclick = () => other && openUser(other.id);
    const send = async () => {
      const inp = document.getElementById("cin");
      const text = inp.value.trim();
      if (!text) return;
      inp.value = "";
      try { await api(`/chats/${convId}`, { method: "POST", body: { text } }); paint(); } catch (e) { toast(e.message); }
    };
    document.getElementById("csend").onclick = send;
    document.getElementById("cin").onkeydown = (e) => { if (e.key === "Enter") send(); };
    document.getElementById("tGift").onclick = () => other && giftSheet(null, { user: other, convId });
    document.getElementById("tEmoji").onclick = () => {
      const inp = document.getElementById("cin");
      inp.value += "🙂"; inp.focus();
    };
    document.getElementById("tPlus").onclick = () => other && openUser(other.id);
    document.getElementById("tCam").onclick = () => toast("مكالمة الفيديو لسه مش شغالة");
    document.getElementById("tImg").onclick = () => pickChatImage(convId, paint);
  };
  state.chatRepaint = paint;
  await paint();
  state.timers.push(setInterval(paint, 30000));
}

function pickChatImage(convId, done) {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*";
  inp.onchange = () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = async () => {
      const max = 900;
      const sc = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * sc);
      cv.height = Math.round(img.height * sc);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      const dataUrl = cv.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      try {
        await api(`/chats/${convId}/image`, { method: "POST", body: { dataUrl } });
        done();
      } catch (e) { toast(e.message); }
    };
    img.src = url;
  };
  inp.click();
}

/* ---------- me / profile ---------- */
async function viewMe() {
  const d = await api(`/users/${state.me.id}`);
  const u = d.user;
  app.innerHTML = `
  <div class="screen">
    <div class="profHead">
      <img src="${u.coverPhoto || "/covers/majlis.webp"}" alt="" class="profBg">
      <div class="topbar" style="background:none"><h1>حسابي</h1><div class="grow"></div>
        <a class="icon-btn" href="#/settings">${ic.me}</a></div>
      <button class="coverBtn" id="chCov">تغيير الغلاف</button>
      <div class="profRow">
        <div class="profAv" id="chAv">${u.photo ? `<img src="${u.photo}" alt="">` : avatarSvg(u.avatar)}<span class="camBtn">${ic.plus}</span></div>
        <div class="profMeta">
          <div class="row" style="gap:6px"><b class="profName">${esc(u.name)}</b>${u.isVerified ? ic.verified : ""}</div>
          <div class="dim">ID ${esc(u.id.replace(/^u_/, ""))}</div>
          <div class="lvlPill">لفل ${u.level}</div>
        </div>
      </div>
    </div>
    <div class="stat statIn">
      <div><b>${u.followers}</b><small>متابع</small></div>
      <div><b>${u.following}</b><small>أتابع</small></div>
      <div><b>${coins(u.diamonds)}</b><small>ألماس</small></div>
      <div><b>${coins(u.coins)}</b><small>كوينز</small></div>
    </div>
    <div class="list">
      <a class="item" href="#/wallet"><span class="rowIcon">${ic.coin}</span><div class="t"><b>المحفظة</b><small>${u.coins === -1 ? "كوينز غير محدودة" : u.coins + " كوينز"}</small></div><span class="chev">‹</span></a>
      <a class="item" href="#/user/official"><span class="rowIcon">${ic.verified}</span><div class="t"><b>${esc(BRAND.officialName)}</b><small>الحساب الرسمي · تتابعه</small></div><span class="chev">‹</span></a>
      <a class="item" href="#/diamonds"><span class="rowIcon">${ic.gem || ic.coin}</span><div class="t"><b>الألماس</b><small>${coins(u.diamonds)} ألماسة · بدّل أو اسحب</small></div><span class="chev">‹</span></a>
      <a class="item" href="#/gifts"><span class="rowIcon">${ic.gift}</span><div class="t"><b>كروت الهدايا</b><small>وصلتلك وبعتها</small></div><span class="chev">‹</span></a>
      <a class="item" href="#/settings"><span class="rowIcon">${ic.me}</span><div class="t"><b>الإعدادات</b><small>الحساب والخصوصية</small></div><span class="chev">‹</span></a>
    </div>
    ${tabbar("#/me")}
  </div>`;
  const upAv = app.querySelector("#chAv");
  if (upAv) upAv.onclick = () => pickPhoto("avatar", () => viewMe());
  const upCov = app.querySelector("#chCov");
  if (upCov) upCov.onclick = () => pickPhoto("cover", () => viewMe());
}

/* ---------- photo picker + cropper ---------- */
function pickPhoto(kind, done) {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*";
  inp.onchange = () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => cropSheet(img, kind, done);
    img.onerror = () => toast("مش عارف أقرا الصورة دي");
    img.src = URL.createObjectURL(f);
  };
  inp.click();
}

function cropSheet(img, kind, done) {
  const outW = kind === "avatar" ? 512 : 1280;
  const outH = kind === "avatar" ? 512 : 720;
  const stageW = Math.min(300, window.innerWidth - 72);
  const stageH = Math.round(stageW * outH / outW);
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  wrap.innerHTML = `<div class="sheet">
    <div class="grab"></div>
    <h3>${kind === "avatar" ? "صورتك" : "غلافك"}</h3>
    <div class="cropStage" id="stage" style="width:${stageW}px;height:${stageH}px"><img id="cimg" src="${img.src}" alt=""></div>
    <input type="range" id="zoom" min="100" max="320" value="100" style="width:100%;margin:14px 0 6px">
    <div class="row" style="gap:8px">
      <button class="btn ghost" id="ccancel">إلغاء</button>
      <button class="btn" id="csave">حفظ</button>
    </div>
  </div>`;
  document.body.appendChild(wrap);
  const stage = wrap.querySelector("#stage");
  const im = wrap.querySelector("#cimg");
  const zoom = wrap.querySelector("#zoom");
  const base = Math.max(stageW / img.width, stageH / img.height);
  let scale = base, ox = (stageW - img.width * base) / 2, oy = (stageH - img.height * base) / 2;
  const clamp = () => {
    const w = img.width * scale, h = img.height * scale;
    ox = w <= stageW ? (stageW - w) / 2 : Math.min(0, Math.max(stageW - w, ox));
    oy = h <= stageH ? (stageH - h) / 2 : Math.min(0, Math.max(stageH - h, oy));
  };
  const draw = () => { im.style.transform = `translate(${ox}px,${oy}px) scale(${scale})`; };
  im.style.transformOrigin = "0 0";
  im.style.position = "absolute";
  clamp(); draw();
  let drag = null;
  const start = (e) => { const p = e.touches ? e.touches[0] : e; drag = { x: p.clientX, y: p.clientY, ox, oy }; };
  const move = (e) => {
    if (!drag) return;
    const p = e.touches ? e.touches[0] : e;
    ox = drag.ox + (p.clientX - drag.x); oy = drag.oy + (p.clientY - drag.y);
    clamp(); draw(); if (e.cancelable) e.preventDefault();
  };
  const end = () => { drag = null; };
  stage.addEventListener("mousedown", start); stage.addEventListener("touchstart", start, { passive: true });
  window.addEventListener("mousemove", move); stage.addEventListener("touchmove", move, { passive: false });
  window.addEventListener("mouseup", end); window.addEventListener("touchend", end);
  zoom.oninput = () => {
    const c = { x: stageW / 2, y: stageH / 2 };
    const ix = (c.x - ox) / scale, iy = (c.y - oy) / scale;
    scale = base * (Number(zoom.value) / 100);
    ox = c.x - ix * scale; oy = c.y - iy * scale;
    clamp(); draw();
  };
  wrap.querySelector("#ccancel").onclick = () => wrap.remove();
  wrap.querySelector("#csave").onclick = async () => {
    const c = document.createElement("canvas");
    c.width = outW; c.height = outH;
    const ctx = c.getContext("2d");
    const k = outW / stageW;
    ctx.fillStyle = "#0d0820"; ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, ox * k, oy * k, img.width * scale * k, img.height * scale * k);
    const dataUrl = c.toDataURL("image/jpeg", kind === "avatar" ? 0.86 : 0.82);
    try {
      await api("/me/photo", { method: "POST", body: { kind, dataUrl } });
      wrap.remove();
      toast("تم الحفظ");
      if (done) done();
    } catch (e) { toast(e.message); }
  };
}

async function openUser(userId) {
  const d = await api(`/users/${userId}`);
  const u = d.user;
  const wrap = document.createElement("div");
  wrap.className = "sheetWrap";
  wrap.innerHTML = `<div class="sheet">
    <div class="grab"></div>
    <div class="center" style="gap:8px;padding:6px 0 14px">
      ${avatar(u.avatar, "av lg", u.photo)}
      <div class="row" style="gap:6px;justify-content:center"><b style="font-size:18px">${esc(u.name)}</b>${u.isVerified ? ic.verified : ""}</div>
      <div class="dim">${u.isOfficial ? "الحساب الرسمي" : "لفل " + u.level}</div>
      <div class="dim">${u.bio ? esc(u.bio) : ""}</div>
    </div>
    <div class="stat" style="padding:0 0 14px">
      <div><b>${u.followers}</b><small>متابع</small></div>
      <div><b>${u.following}</b><small>يتابع</small></div>
      <div><b>${coins(u.received)}</b><small>استلم</small></div>
    </div>
    <div class="row" style="gap:8px">
      ${u.id === state.me.id ? "" : `<button class="btn ${u.isFollowing ? "ghost" : ""}" id="follow">${u.isFollowing ? "إلغاء المتابعة" : "متابعة"}</button>
      <button class="btn ghost" id="msg">رسالة</button>`}
    </div>
    <div class="wallHead"><b>حيطة الهدايا</b><small>${coins(u.received)} كوين وصلوه</small></div>
    <div class="gWall" id="gWall"><div class="empty">بتحميل…</div></div>
    ${d.posts.length ? `<div style="height:12px"></div>` + d.posts.map((p) => `<div class="post" style="margin:0 0 8px"><div class="body">${esc(p.text)}</div><div class="dim">${timeAgo(p.at)}</div></div>`).join("") : ""}
  </div>`;
  document.body.appendChild(wrap);
  wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
  api(`/users/${u.id}/gift-wall`).then((w) => {
    const el = wrap.querySelector("#gWall");
    if (!el) return;
    const got = w.wall.filter((g) => g.count > 0);
    const locked = w.wall.filter((g) => !g.count).slice(0, 8);
    el.innerHTML = (got.length
      ? got.map((g) => `<div class="wCell got">${giftArt(g.giftId)}<b>${g.count}</b><small>${esc(g.name)}</small></div>`).join("")
      : `<div class="empty">لسه محدش بعتله هدية</div>`) +
      locked.map((g) => `<div class="wCell locked"><span class="lock"><svg viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm2 0h6V8a3 3 0 0 0-6 0z"/></svg></span><small>${esc(g.name)}</small></div>`).join("");
  }).catch(() => {});
  const f = wrap.querySelector("#follow");
  if (f) f.onclick = async () => {
    try {
      await api(u.isFollowing ? "/unfollow" : "/follow", { method: "POST", body: { userId: u.id } });
      wrap.remove(); openUser(u.id);
    } catch (e) { toast(e.message); }
  };
  const m = wrap.querySelector("#msg");
  if (m) m.onclick = async () => {
    try {
      const r = await api("/chats/open", { method: "POST", body: { userId: u.id } });
      wrap.remove(); go("#/chat/" + r.convId);
    } catch (e) { toast(e.message); }
  };
}

/* ---------- wallet ---------- */
async function viewWallet() {
  const d = await api("/wallet");
  app.innerHTML = `
  <div class="screen walletV2">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>شراء الكوينز</h1><div class="grow"></div></div>
    <div class="balRow">
      <div class="balTxt">
        <div class="balNum">${d.coins === -1 ? "∞" : d.coins}</div>
        <div class="balLbl">الرصيد</div>
      </div>
      <div class="balCoin">${ic.coinBig || ic.coin}</div>
    </div>
    <div class="vipBar">
      <button class="vipBtn" id="checkin">استلم</button>
      <div class="vipTxt"><b>مكافأة الحضور</b><small>خد ٢٠٠ كوين كل يوم بتدخل فيه</small></div>
      <div class="vipBadge">${ic.crown}</div>
    </div>
    <div class="storePanel">
      <div class="storeHead"><span class="storeLogo">${ic.coin}</span><b>باقات الكوينز</b></div>
      <div class="packGrid">
        ${d.packs.map((p, i) => `
          <button class="packCell ${i === 2 ? "best" : ""}" data-pack="${p.coins}">
            ${i === 2 ? '<span class="bestTag">أفضل عرض</span>' : ""}
            <span class="pcNum">${p.coins}<i>${ic.coin}</i></span>
            <span class="pcPrice">${p.price}</span>
          </button>`).join("")}
      </div>
    </div>
    ${d.purchases && d.purchases.length ? `<div class="pad"><h3 class="secTitle">طلباتي</h3></div>
      <div class="list">${d.purchases.map((p) => `<div class="buyRow ${p.status}"><span class="rowIcon">${ic.coin}</span>
        <div class="t"><b>${p.coins} كوين · ${esc(p.price)}</b><small>${timeAgo(p.at)}</small></div>
        <span class="buyState ${p.status}">${p.status === "pending" ? "قيد المراجعة" : p.status === "confirmed" ? "اتأكد" : "مرفوض"}</span></div>`).join("")}</div>` : ""}
    ${d.official ? `<a class="item" href="#/admin"><span class="rowIcon">${ic.trophy}</span><div class="t"><b>طلبات الشحن</b><small>أكد التحويلات واشحن الكوينز</small></div><span class="chev">‹</span></a>` : ""}
    <div class="walletMeta">ألماس ${coins(d.diamonds)} · أرسلت ${coins(d.sent)} · استلمت ${coins(d.received)}</div>
    <div class="pad"><h3 class="secTitle">آخر الحركات</h3></div>
    <div class="list">${d.history.length ? d.history.map((h) => `
      <div class="item"><span class="txIcon ${h.delta > 0 ? "in" : "out"}">${ic.coin}</span>
        <div class="t"><b>${esc(h.reason)}</b><small>${timeAgo(h.at)}</small></div>
        <div class="txAmt ${h.delta > 0 ? "in" : "out"}">${h.delta > 0 ? "+" : ""}${h.delta}</div></div>`).join("") : `<div class="empty">مفيش حركات</div>`}</div>
    <div class="legal">الشراء نهائي وغير قابل للاسترداد. الكوينز رصيد داخل التطبيق ومش بيتحول لفلوس.</div>
    ${tabbar("#/me")}
  </div>`;
  app.querySelectorAll("[data-pack]").forEach((b) => (b.onclick = () => {
    const pack = d.packs.find((p) => p.coins === Number(b.dataset.pack));
    buySheet(pack, d.payPhone, () => viewWallet());
  }));
  app.querySelector("#checkin").onclick = async () => {
    try { await api("/wallet/checkin", { method: "POST" }); toast("خدت ٢٠٠ كوين"); viewWallet(); } catch (e) { toast(e.message); }
  };
}

/* ---------- set password ---------- */
function viewSetPass() {
  app.innerHTML = `<div class="screen noTabs">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>كلمة السر</h1></div>
    <div class="pad">
      ${state.me && !state.me.isOfficial ? `<label class="field"><span>كلمة السر القديمة</span><input id="pold" type="password"></label>` : ""}
      <label class="field"><span>كلمة السر الجديدة</span><input id="pnew" type="password"></label>
      <div style="height:12px"></div>
      <button class="btn" id="pgo">حفظ</button>
    </div>
  </div>`;
  app.querySelector("#pgo").onclick = async () => {
    try {
      await api("/me/password", { method: "POST", body: {
        password: app.querySelector("#pnew").value,
        old: app.querySelector("#pold") ? app.querySelector("#pold").value : ""
      } });
      toast("اتحفظت");
    } catch (e) { toast(e.message); }
  };
}

/* ---------- settings ---------- */
async function viewSettings() {
  app.innerHTML = `
  <div class="screen settings">
    <div class="topbar"><button class="icon-btn" onclick="history.back()">${ic.back}</button><h1>الإعدادات</h1></div>
    <div class="item"><div class="t"><b>الحساب</b><small>${esc(state.me?.name || "")}</small></div></div>
    <div class="item"><div class="t"><b>الخصوصية</b><small>الرسائل والملف الشخصي</small></div></div>
    <div class="item"><div class="t"><b>الإشعارات</b><small>مفعّلة</small></div></div>
    <div class="item"><div class="t"><b>اللغة</b><small>العربية</small></div></div>
    <div class="item"><div class="t"><b>عن التطبيق</b><small>${esc(BRAND.nameAr)} · ${esc(BRAND.version)}</small></div></div>
    <div style="height:10px"></div>
    <button class="btn ghost" style="margin:0 14px;width:calc(100% - 28px)" id="logout">تسجيل الخروج</button>
    ${tabbar("#/me")}
  </div>`;
  app.querySelector("#logout").onclick = async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch {}
    state.token = ""; state.me = null; localStorage.removeItem(LS);
    go("#/auth");
  };
}

/* ---------- claim ---------- */
function viewClaim() {
  app.innerHTML = `
  <div class="screen noTabs auth">
    <div class="hero"><img src="/icon.svg" width="70" height="70" alt=""><h1>تفعيل</h1></div>
    <div class="card" style="width:100%;max-width:420px">
      <label class="field"><span>كود التفعيل</span><input id="code" placeholder="الكود"></label>
      <label class="field"><span>كلمة السر الجديدة</span><input id="pw" type="password" placeholder="••••••"></label>
      <button class="btn" id="claimBtn">تفعيل</button>
    </div>
  </div>`;
  app.querySelector("#claimBtn").onclick = async () => {
    try {
      await api("/claim", { method: "POST", body: { code: app.querySelector("#code").value.trim(), password: app.querySelector("#pw").value } });
      toast("تم التفعيل، تقدر تدخل بكلمة السر");
      go("#/auth");
    } catch (e) { toast(e.message); }
  };
}


/* ---------- voice (WebRTC mesh) ---------- */
const RTC_CONFIG = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };
const voice = { ws: null, local: null, pcs: {}, micOn: false, remoteMic: {}, room: null };

function voiceClose() {
  try { if (voice.ws) voice.ws.close(); } catch {}
  Object.values(voice.pcs).forEach((pc) => { try { pc.close(); } catch {} });
  voice.pcs = {};
  if (voice.local) { voice.local.getTracks().forEach((t) => t.stop()); voice.local = null; }
  voice.micOn = false;
  voice.remoteMic = {};
  voice.room = null;
}

function voiceSocket(roomId) {
  if (voice.ws && voice.room === roomId && voice.ws.readyState <= 1) return voice.ws;
  voiceClose();
  voice.room = roomId;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const url = `${proto}://${location.host}/api/rooms/${roomId}/ws?t=${encodeURIComponent(state.token)}`;
  const ws = new WebSocket(url);
  voice.ws = ws;
  ws.onmessage = async (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.t === "peers") { (m.peers || []).forEach((p) => { voice.remoteMic[p.id] = voice.remoteMic[p.id] || false; }); }
    else if (m.t === "peer-joined") { voice.remoteMic[m.peer.id] = false; }
    else if (m.t === "peer-left") { dropPeer(m.from); }
    else if (m.t === "mic") {
      voice.remoteMic[m.from] = !!m.on;
      if (m.on) { if (voice.micOn) maybeOffer(m.from); }
      else dropPeer(m.from);
    }
    else if (m.t === "offer") await onOffer(m.from, m.sdp);
    else if (m.t === "answer") { const pc = voice.pcs[m.from]; if (pc) await pc.setRemoteDescription({ type: "answer", sdp: m.sdp }); }
    else if (m.t === "ice") { const pc = voice.pcs[m.from]; if (pc && m.c) { try { await pc.addIceCandidate(m.c); } catch {} } }
  };
  return ws;
}

function dropPeer(id) {
  const pc = voice.pcs[id];
  if (pc) { try { pc.close(); } catch {} delete voice.pcs[id]; }
  const el = document.getElementById("aud-" + id);
  if (el) el.remove();
}

function newPeer(id) {
  if (voice.pcs[id]) return voice.pcs[id];
  const pc = new RTCPeerConnection(RTC_CONFIG);
  voice.pcs[id] = pc;
  if (voice.local) voice.local.getTracks().forEach((t) => pc.addTrack(t, voice.local));
  pc.onicecandidate = (e) => {
    if (e.candidate) voice.ws && voice.ws.send(JSON.stringify({ t: "ice", to: id, c: e.candidate }));
  };
  pc.ontrack = (e) => {
    let el = document.getElementById("aud-" + id);
    if (!el) {
      el = document.createElement("audio");
      el.id = "aud-" + id;
      el.autoplay = true;
      el.playsInline = true;
      document.body.appendChild(el);
    }
    el.srcObject = e.streams[0];
    el.play().catch(() => {});
  };
  return pc;
}

async function maybeOffer(id) {
  if (!voice.micOn) return;
  if (voice.pcs[id]) return;
  if (state.me && String(state.me.id) > String(id)) return;
  const pc = newPeer(id);
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  voice.ws && voice.ws.send(JSON.stringify({ t: "offer", to: id, sdp: offer.sdp }));
}

async function onOffer(from, sdp) {
  if (!voice.micOn) return;
  const pc = newPeer(from);
  await pc.setRemoteDescription({ type: "offer", sdp });
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  voice.ws && voice.ws.send(JSON.stringify({ t: "answer", to: from, sdp: answer.sdp }));
}

async function setMic(on) {
  if (on) {
    try {
      voice.local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (e) {
      toast("محتاج إذن المايك");
      return false;
    }
    voice.micOn = true;
    voiceSocket(roomId);
    await new Promise((r) => setTimeout(r, 250));
    Object.keys(voice.remoteMic).forEach((id) => { if (voice.remoteMic[id]) maybeOffer(id); });
    if (voice.ws) voice.ws.send(JSON.stringify({ t: "mic", on: true }));
  } else {
    voice.micOn = false;
    Object.keys(voice.pcs).forEach(dropPeer);
    if (voice.local) { voice.local.getTracks().forEach((t) => t.stop()); voice.local = null; }
    if (voice.ws) voice.ws.send(JSON.stringify({ t: "mic", on: false }));
  }
  return true;
}

/* ---------- utils ---------- */
function timeAgo(ts) {
  if (!ts) return "";
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return "الآن";
  if (s < 3600) return Math.floor(s / 60) + " د";
  if (s < 86400) return Math.floor(s / 3600) + " س";
  return Math.floor(s / 86400) + " ي";
}

window.sawaBack = function () {
  const h = location.hash || "";
  if (h.startsWith("#/chat/")) { go("#/chats"); return "handled"; }
  if (h.startsWith("#/room/")) { leaveRoom(); go("#/rooms"); return "handled"; }
  if (h === "#/diamonds") { go("#/me"); return "handled"; }
  if (h.startsWith("#/user/") || h === "#/wallet" || h === "#/settings" || h === "#/gifts" || h === "#/rank" || h === "#/admin" || h === "#/setpass" || h === "#/contacts") { go("#/me"); return "handled"; }
  if (h === "#/chats" || h === "#/moments" || h === "#/me" || h === "#/home" || h === "") { go("#/rooms"); return "handled"; }
  return "exit";
};

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

async function route() {
  clearTimers();
  if (roomId) { try { await api(`/rooms/${roomId}/leave`, { method: "POST" }); } catch {} roomId = null; }
  const h = location.hash || "#/home";
  if (!state.boot) state.boot = await api("/bootstrap");
  document.title = BRAND.nameAr;
  if (h === "#/claim") return viewClaim();
  if (!state.token) return viewAuth();
  if (!state.me) {
    try { const d = await api("/auth/me"); state.me = d.user; }
    catch { state.token = ""; localStorage.removeItem(LS); return viewAuth(); }
  }
  userSocket();
  if (h.startsWith("#/room/")) return viewRoom(h.split("/")[2]);
  if (h.startsWith("#/chat/")) return viewChat(h.split("/")[2]);
  if (h.startsWith("#/user/")) { await viewPeople().catch(() => {}); return openUser(h.split("/")[2]); }
  if (h === "#/rooms") return viewRooms();
  if (h === "#/moments") return viewMoments();
  if (h === "#/chats") return viewChats();
  if (h === "#/contacts") return viewContacts();
  if (h === "#/me") return viewMe();
  if (h === "#/wallet") return viewWallet();
  if (h === "#/gifts") return viewGiftCards();
  if (h === "#/rank") return viewRank();
  if (h === "#/admin") return viewAdmin();
  if (h === "#/diamonds") return viewDiamonds();
  if (h === "#/settings") return viewSettings();
  if (h === "#/setpass") return viewSetPass();
  return viewPeople();
}

window.addEventListener("hashchange", route);
window.addEventListener("beforeunload", () => { if (roomId) navigator.sendBeacon && navigator.sendBeacon(`/api/rooms/${roomId}/leave`); });
route().catch((e) => { app.innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
