// كتالوج الهدايا: الأسعار بالكوينز، والرسم في public/gift-art.js بنفس المعرف.
export const GIFT_CATEGORIES = [
  { id: "love", name: "الحب" },
  { id: "music", name: "موسيقى" },
  { id: "friends", name: "صداقات" },
  { id: "llama", name: "لاما" },
  { id: "party", name: "الحفلات" },
  { id: "blessing", name: "النعيمة" },
  { id: "premium", name: "مميزة" }
];

// single: true = هدية فردية، مرة واحدة وبدون كمية أو كومبو
export const GIFTS = [
  { id: "rose",      name: "وردة",        price: 10,    category: "love",     sort: 1 },
  { id: "heart",     name: "قلب",          price: 99,    category: "love",     sort: 2 },
  { id: "teddy",     name: "دبدوب",        price: 199,   category: "love",     sort: 3 },
  { id: "ring", single: true,      name: "خاتم",         price: 999,   category: "love",     sort: 4 },
  { id: "crown", single: true,     name: "تاج",          price: 3999,  category: "love",     sort: 5 },
  { id: "guitar",    name: "جيتار",        price: 20,    category: "music",    sort: 1 },
  { id: "headphone", name: "هيدفون",       price: 99,    category: "music",    sort: 2 },
  { id: "mic",       name: "مايك",         price: 199,   category: "music",    sort: 3 },
  { id: "piano", single: true,     name: "بيانو",        price: 299,   category: "music",    sort: 4 },
  { id: "vinyl", single: true,     name: "أسطوانة",      price: 999,   category: "music",    sort: 5 },
  { id: "hand",      name: "كف",           price: 5,     category: "friends",  sort: 1 },
  { id: "coffee",    name: "قهوة",         price: 20,    category: "friends",  sort: 2 },
  { id: "pizza",     name: "بيتزا",        price: 50,    category: "friends",  sort: 3 },
  { id: "cloud",     name: "غيمة",         price: 99,    category: "friends",  sort: 4 },
  { id: "rocket",    name: "صاروخ",        price: 1999,  category: "friends",  sort: 5 },
  { id: "llama",     name: "لاما",         price: 199,   category: "llama",    sort: 1 },
  { id: "llama_royal", single: true, name: "لاما ملكي",  price: 1999,  category: "llama",    sort: 2 },
  { id: "llama_gold", single: true,  name: "لاما ذهبي",  price: 9999,  category: "llama",    sort: 3 },
  { id: "balloon",   name: "بالون",        price: 10,    category: "party",    sort: 1 },
  { id: "cake",      name: "تورتة",        price: 99,    category: "party",    sort: 2 },
  { id: "bubbles",   name: "فقاعات",       price: 199,   category: "party",    sort: 3 },
  { id: "fireworks", single: true, name: "ألعاب نارية",  price: 999,   category: "party",    sort: 4 },
  { id: "disco", single: true,     name: "ديسكو",        price: 2999,  category: "party",    sort: 5 },
  { id: "baraka",    name: "بركة",         price: 5,     category: "blessing", sort: 1 },
  { id: "lamp",      name: "فانوس",        price: 99,    category: "blessing", sort: 2 },
  { id: "star",      name: "نجمة",         price: 199,   category: "blessing", sort: 3 },
  { id: "moon", single: true,      name: "هلال",         price: 999,   category: "blessing", sort: 4 },
  { id: "jet", single: true,       name: "طائرة",        price: 9999,  category: "premium",  sort: 1 },
  { id: "yacht",     name: "يخت",          price: 19999, category: "premium",  sort: 2 },
  { id: "castle",    name: "قلعة",         price: 29999, category: "premium",  sort: 3 },
  { id: "car",       name: "عربية",        price: 30000, category: "premium",  sort: 4 }
];

export const COIN_PACKS = [
  { coins: 1200,  price: "١٩ ج.م" },
  { coins: 1500,  price: "٢٩ ج.م" },
  { coins: 5700,  price: "٩٩ ج.م" },
  { coins: 17000, price: "٢٤٩ ج.م" },
  { coins: 30000, price: "٤٤٩ ج.م" },
  { coins: 60000, price: "٨٤٩ ج.م" }
];

// أقل سعر يعتبر هدية عامة: بتتنشر في كل الغرف وبتنزل شنطة كوينز للحاضرين
export const BROADCAST_MIN = 5000;
export const BROADCAST_DAILY_LIMIT = 3;

// باقات الألماس: أسعار مؤقتة بالجنيه، مش نهائية
export const DIAMOND_PACKS = [
  { diamonds: 20000, price: "٢٤٠ ج.م", egp: 240 },
  { diamonds: 40000, price: "٤٨٠ ج.م", egp: 480 },
  { diamonds: 80000, price: "٩٦٠ ج.م", egp: 960 },
  { diamonds: 200000, price: "٢٤٠٠ ج.م", egp: 2400 },
  { diamonds: 400000, price: "٤٨٠٠ ج.م", egp: 4800 },
  { diamonds: 1200000, price: "١٤٤٠٠ ج.م", egp: 14400 },
  { diamonds: 2000000, price: "٢٤٠٠٠ ج.م", egp: 24000 },
  { diamonds: 4000000, price: "٤٨٠٠٠ ج.م", egp: 48000 }
];
export const DIAMOND_RATE = 100; // كل ١٠٠ كوين = ١ ألماسة
