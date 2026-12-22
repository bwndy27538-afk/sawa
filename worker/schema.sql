CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE,
  password_hash TEXT,
  google_id TEXT UNIQUE,
  name TEXT,
  avatar TEXT,
  bio TEXT DEFAULT '',
  gender TEXT,
  birthday TEXT,
  country TEXT DEFAULT 'EG',
  coins INTEGER DEFAULT 0,
  diamonds INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  is_official INTEGER DEFAULT 0,
  is_verified INTEGER DEFAULT 0,
  claim_code TEXT,
  created_at INTEGER,
  last_seen INTEGER
);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS follows (follower_id TEXT, followee_id TEXT, created_at INTEGER, PRIMARY KEY (follower_id, followee_id));
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY, no INTEGER, name TEXT, topic TEXT DEFAULT '', cover TEXT DEFAULT 'g1',
  category TEXT DEFAULT 'chat', owner_id TEXT, created_at INTEGER, is_active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS room_members (
  room_id TEXT, user_id TEXT, seat INTEGER, mic_on INTEGER DEFAULT 0, joined_at INTEGER, last_seen INTEGER,
  PRIMARY KEY (room_id, user_id)
);
CREATE TABLE IF NOT EXISTS room_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT, user_id TEXT, kind TEXT DEFAULT 'text',
  text TEXT, gift_id TEXT, gift_count INTEGER DEFAULT 1, created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_rm_room ON room_messages(room_id, id);
CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, name TEXT, price INTEGER, category TEXT, sort INTEGER);
CREATE TABLE IF NOT EXISTS gift_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, from_id TEXT, to_id TEXT, room_id TEXT, gift_id TEXT,
  count INTEGER, coins INTEGER, created_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_gl_to ON gift_logs(to_id);
CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, a TEXT, b TEXT, last_at INTEGER, last_text TEXT);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, conv_id TEXT, from_id TEXT, text TEXT, kind TEXT DEFAULT 'text', created_at INTEGER);
CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages(conv_id, id);
CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, text TEXT, color TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS post_likes (post_id INTEGER, user_id TEXT, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS post_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER, user_id TEXT, text TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS coin_tx (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, delta INTEGER, reason TEXT, created_at INTEGER);

CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, owner TEXT, kind TEXT, mime TEXT, b64 TEXT, created_at INTEGER);
CREATE TABLE IF NOT EXISTS ai_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, conv_id TEXT, user_id TEXT, text TEXT, status TEXT DEFAULT 'queued', attempts INTEGER DEFAULT 0, created_at INTEGER);
CREATE TABLE IF NOT EXISTS ai_health (provider TEXT PRIMARY KEY, fails INTEGER DEFAULT 0, cooldown_until INTEGER DEFAULT 0, last_used INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS conv_read (conv_id TEXT, user_id TEXT, last_id INTEGER DEFAULT 0, PRIMARY KEY (conv_id, user_id));

CREATE TABLE IF NOT EXISTS purchases (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, pack_coins INTEGER, price TEXT, sender TEXT, status TEXT DEFAULT 'pending', created_at INTEGER, confirmed_at INTEGER);
CREATE TABLE IF NOT EXISTS gift_inventory (user_id TEXT, gift_id TEXT, count INTEGER DEFAULT 0, PRIMARY KEY(user_id,gift_id));
CREATE TABLE IF NOT EXISTS gift_wall (user_id TEXT, gift_id TEXT, count INTEGER DEFAULT 0, coins INTEGER DEFAULT 0, first_at INTEGER, PRIMARY KEY(user_id,gift_id));
CREATE TABLE IF NOT EXISTS global_events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, gift_id TEXT, from_id TEXT, from_name TEXT, to_name TEXT, room_id TEXT, room_name TEXT, count INTEGER, coins INTEGER, created_at INTEGER);
CREATE TABLE IF NOT EXISTS room_week (room_id TEXT, week INTEGER, coins INTEGER DEFAULT 0, PRIMARY KEY(room_id,week));
CREATE TABLE IF NOT EXISTS packets (id TEXT PRIMARY KEY, room_id TEXT, from_id TEXT, coins INTEGER, parts INTEGER, left INTEGER, created_at INTEGER);
CREATE TABLE IF NOT EXISTS packet_claims (packet_id TEXT, user_id TEXT, coins INTEGER, created_at INTEGER, PRIMARY KEY(packet_id,user_id));
CREATE TABLE IF NOT EXISTS gift_daily (user_id TEXT, day TEXT, draw INTEGER DEFAULT 0, bundle INTEGER DEFAULT 0, PRIMARY KEY(user_id,day));
CREATE TABLE IF NOT EXISTS room_effects (room_id TEXT PRIMARY KEY, effects_on INTEGER DEFAULT 1);
