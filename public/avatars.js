// صور رمزية مرسومة — 12 شكل، كله SVG خفيف.
const PAL = [
  ["#8b5cf6", "#ec4899"], ["#0ea5e9", "#6366f1"], ["#f59e0b", "#ef4444"], ["#10b981", "#0ea5e9"],
  ["#f472b6", "#7c3aed"], ["#22d3ee", "#3b82f6"], ["#fbbf24", "#f97316"], ["#a78bfa", "#22d3ee"],
  ["#fb7185", "#f59e0b"], ["#34d399", "#84cc16"], ["#60a5fa", "#a855f7"], ["#f97316", "#db2777"]
];
const FACES = [
  (c) => `<circle cx="32" cy="34" r="15" fill="${c}"/><circle cx="32" cy="70" r="20" fill="${c}"/>`,
  (c) => `<circle cx="32" cy="34" r="15" fill="${c}"/><rect x="16" y="52" width="32" height="34" rx="14" fill="${c}"/>`,
  (c) => `<circle cx="32" cy="32" r="14" fill="${c}"/><path d="M12 88c0-16 9-26 20-26s20 10 20 26z" fill="${c}"/>`,
  (c) => `<rect x="18" y="18" width="28" height="28" rx="10" fill="${c}"/><path d="M14 88c2-18 9-26 18-26s16 8 18 26z" fill="${c}"/>`,
  (c) => `<circle cx="32" cy="34" r="16" fill="${c}"/><path d="M10 90c0-18 10-28 22-28s22 10 22 28z" fill="${c}"/>`,
  (c) => `<path d="M32 16l16 18-16 18-16-18z" fill="${c}"/><path d="M12 90c0-16 9-26 20-26s20 10 20 26z" fill="${c}"/>`
];
export function avatarSvg(id) {
  const n = parseInt(String(id || "a1").replace(/\D/g, ""), 10) || 1;
  const [a, b] = PAL[(n - 1) % PAL.length];
  const face = FACES[(n - 1) % FACES.length]("#ffffff");
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" rx="32" fill="url(#g${n})"/><g opacity=".92">${face}</g></svg>`;
}
