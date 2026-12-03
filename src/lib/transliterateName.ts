// Lightweight, 100% offline English-to-Arabic name transliterator (PDPL-safe, zero external calls).

const EXACT_NAMES: Record<string, string> = {
  // Common Arab & Saudi first names
  mohammed: "محمد",
  mohammad: "محمد",
  muhammad: "محمد",
  mohamed: "محمد",
  mohamad: "محمد",
  ahmad: "أحمد",
  ahmed: "أحمد",
  ali: "علي",
  omar: "عمر",
  umar: "عمر",
  usman: "عثمان",
  othman: "عثمان",
  khalid: "خالد",
  khaled: "خالد",
  abdullah: "عبدالله",
  abdallah: "عبدالله",
  abdulrahman: "عبدالرحمن",
  abdulaziz: "عبدالعزيز",
  abdulkarim: "عبدالكريم",
  abdulkareem: "عبدالكريم",
  abdulmalik: "عبدالملك",
  abdulmajid: "عبدالمجيد",
  abdullatif: "عبداللطيف",
  abdulsalam: "عبدالسلام",
  abdulwahab: "عبدالوهاب",
  abdulhameed: "عبدالحميد",
  abdulhamid: "عبدالحميد",
  abdulqadir: "عبدالقادر",
  abdulrasheed: "عبدالرشيد",
  abdulraheem: "عبدالرحيم",
  abdulrahim: "عبدالرحيم",
  fahad: "فهد",
  fahd: "فهد",
  faisal: "فيصل",
  faysal: "فيصل",
  salman: "سلمان",
  sultan: "سلطان",
  saud: "سعود",
  nasser: "ناصر",
  nasir: "ناصر",
  turki: "تركي",
  bandar: "بندر",
  badr: "بدر",
  bader: "بدر",
  majed: "ماجد",
  majid: "ماجد",
  mansour: "منصور",
  mansoor: "منصور",
  tariq: "طارق",
  tarek: "طارق",
  saad: "سعد",
  saeed: "سعيد",
  said: "سعيد",
  saleh: "صالح",
  salih: "صالح",
  ibrahim: "إبراهيم",
  ebrahim: "إبراهيم",
  ismail: "إسماعيل",
  ismael: "إسماعيل",
  yousef: "يوسف",
  yusuf: "يوسف",
  yousuf: "يوسف",
  hassan: "حسن",
  hasan: "حسن",
  hussein: "حسين",
  hussain: "حسين",
  hamza: "حمزة",
  hamzah: "حمزة",
  hameed: "حميد",
  hamid: "حميد",
  rashid: "راشد",
  rashed: "راشد",
  rasheed: "رشيد",
  adel: "عادل",
  adil: "عادل",
  sami: "سامي",
  samir: "سمير",
  sameer: "سمير",
  waleed: "وليد",
  walid: "وليد",
  yasser: "ياسر",
  yasir: "ياسر",
  ziad: "زياد",
  ziyad: "زياد",
  zaid: "زيد",
  zayd: "زيد",
  bilal: "بلال",
  mustafa: "مصطفى",
  mostafa: "مصطفى",
  mahmoud: "محمود",
  mahmood: "محمود",
  karim: "كريم",
  kareem: "كريم",
  jamal: "جمال",
  kamal: "كمال",
  nabil: "نبيل",
  nabeel: "نبيل",
  imran: "عمران",
  irfan: "عرفان",
  adnan: "عدنان",
  farhan: "فرحان",
  farooq: "فاروق",
  farouk: "فاروق",
  salim: "سالم",
  saleem: "سليم",
  anwar: "أنور",
  ashraf: "أشرف",
  ayman: "أيمن",
  amjad: "أمجد",
  amer: "عامر",
  amir: "أمير",
  ameer: "أمير",
  anas: "أنس",
  asad: "أسد",
  asif: "آصف",
  atif: "عاطف",
  azhar: "أزهر",
  aziz: "عزيز",
  basim: "باسم",
  bassem: "باسم",
  dawood: "داود",
  daoud: "داود",
  ehab: "إيهاب",
  emad: "عماد",
  imad: "عماد",
  essam: "عصام",
  issam: "عصام",
  fadi: "فادي",
  firas: "فراس",
  fouad: "فؤاد",
  fuad: "فؤاد",
  ghassan: "غسان",
  habib: "حبيب",
  hadi: "هادي",
  haitham: "هيثم",
  hakim: "حكيم",
  hakeem: "حكيم",
  hani: "هاني",
  haroon: "هارون",
  harun: "هارون",
  hatem: "حاتم",
  hazem: "حازم",
  hisham: "هشام",
  hossam: "حسام",
  hussam: "حسام",
  iqbal: "إقبال",
  jaber: "جابر",
  jabir: "جابر",
  jafar: "جعفر",
  jameel: "جميل",
  jamil: "جميل",
  jawad: "جواد",
  jihad: "جهاد",
  kamil: "كامل",
  kashif: "كاشف",
  khurram: "خرم",
  latif: "لطيف",
  luqman: "لقمان",
  maher: "ماهر",
  malik: "مالك",
  marwan: "مروان",
  mazen: "مازن",
  mishal: "مشعل",
  mishaal: "مشعل",
  mohsin: "محسن",
  mubarak: "مبارك",
  munir: "منير",
  muneer: "منير",
  murad: "مراد",
  musa: "موسى",
  mousa: "موسى",
  nadeem: "نديم",
  nadim: "نديم",
  naeem: "نعيم",
  naif: "نايف",
  nayef: "نايف",
  nawaf: "نواف",
  nizar: "نزار",
  noor: "نور",
  nur: "نور",
  osama: "أسامة",
  usama: "أسامة",
  qasim: "قاسم",
  qasem: "قاسم",
  rafiq: "رفيق",
  rahim: "رحيم",
  raheem: "رحيم",
  raja: "رجا",
  ramadan: "رمضان",
  rami: "رامي",
  ramy: "رامي",
  rayan: "ريان",
  rayyan: "ريان",
  raza: "رضا",
  reda: "رضا",
  ridha: "رضا",
  riad: "رياض",
  riyad: "رياض",
  riyadh: "الرياض",
  rizwan: "رضوان",
  saif: "سيف",
  sayf: "سيف",
  sajid: "ساجد",
  salah: "صلاح",
  salam: "سلام",
  shafiq: "شفيق",
  shahid: "شاهد",
  shakir: "شاكر",
  shaker: "شاكر",
  shams: "شمس",
  sharif: "شريف",
  sherif: "شريف",
  sohail: "سهيل",
  suhail: "سهيل",
  suleiman: "سليمان",
  sulaiman: "سليمان",
  taha: "طه",
  tahir: "طاهر",
  taher: "طاهر",
  talal: "طلال",
  talha: "طلحة",
  tamer: "تامر",
  tawfiq: "توفيق",
  toufiq: "توفيق",
  wael: "وائل",
  wasim: "وسيم",
  waseem: "وسيم",
  yahya: "يحيى",
  yasin: "ياسين",
  yaseen: "ياسين",
  yassin: "ياسين",
  younis: "يونس",
  yunus: "يونس",
  zafar: "ظفر",
  zahid: "زاهد",
  zain: "زين",
  zayn: "زين",
  zakaria: "زكريا",
  zakariya: "زكريا",
  zaki: "زكي",
  zubair: "زبير",
  // Common female names
  aisha: "عائشة",
  ayesha: "عائشة",
  fatima: "فاطمة",
  fatimah: "فاطمة",
  khadija: "خديجة",
  mariam: "مريم",
  maryam: "مريم",
  noura: "نورة",
  nora: "نورة",
  sara: "سارة",
  sarah: "سارة",
  reem: "ريم",
  lama: "لمى",
  huda: "هدى",
  mona: "منى",
  muna: "منى",
  amal: "أمل",
  layla: "ليلى",
  leila: "ليلى",
  salma: "سلمى",
  yasmin: "ياسمين",
  yasmine: "ياسمين",
  // Common Saudi & Gulf family names
  otaibi: "العتيبي",
  qahtani: "القحطاني",
  ghamdi: "الغامدي",
  zahrani: "الزهراني",
  harbi: "الحربي",
  dosari: "الدوسري",
  dossary: "الدوسري",
  mutairi: "المطيري",
  shammari: "الشمري",
  anazi: "العنزي",
  enazi: "العنزي",
  shehri: "الشهري",
  asiri: "عسيري",
  juhani: "الجهني",
  subai: "السبيعي",
  subaie: "السبيعي",
  tamimi: "التميمي",
  rashidi: "الرشيدي",
  khalidi: "الخالدي",
  amri: "العمري",
  maliki: "المالكي",
  sulaimani: "السليماني",
  mansouri: "المنصوري",
  // Common South Asian & international workforce names in KSA
  khan: "خان",
  shaikh: "شيخ",
  sheikh: "شيخ",
  syed: "سيد",
  sayed: "سيد",
  siddiqui: "صديقي",
  qureshi: "قريشي",
  ansari: "أنصاري",
  patel: "باتيل",
  kumar: "كومار",
  singh: "سينغ",
  sharma: "شارما",
  ramesh: "راميش",
  rajesh: "راجيش",
  suresh: "سوريش",
  arjun: "أرجون",
  deepak: "ديباك",
  manoj: "مانوج",
  vijay: "فيجاي",
  anil: "أنيل",
  sunil: "سونيل",
  ravi: "رافي",
  raju: "راجو",
  babu: "بابو",
  nair: "ناير",
  menon: "مينون",
  pillai: "بيلاي",
  joseph: "جوزيف",
  john: "جون",
  michael: "مايكل",
  david: "ديفيد",
  mark: "مارك",
  paul: "بول",
  peter: "بيتر",
  james: "جيمس",
  robert: "روبرت",
  daniel: "دانيال",
  santos: "سانتوس",
  reyes: "رييس",
  cruz: "كروز",
  garcia: "غارسيا",
  mendoza: "ميندوزا",
  bin: "بن",
  ibn: "بن",
  bint: "بنت",
  abu: "أبو",
  abdul: "عبدال",
  abdel: "عبدال",
};

const DIGRAPHS: Array<[string, string]> = [
  ["sh", "ش"],
  ["kh", "خ"],
  ["th", "ث"],
  ["gh", "غ"],
  ["dh", "ذ"],
  ["ch", "تش"],
  ["ph", "ف"],
  ["oo", "و"],
  ["ou", "و"],
  ["ee", "ي"],
  ["ea", "ي"],
  ["aa", "ا"],
  ["ai", "اي"],
  ["ay", "اي"],
  ["ei", "ي"],
  ["ey", "ي"],
];

const SINGLE_LETTERS: Record<string, string> = {
  a: "ا",
  b: "ب",
  c: "ك",
  d: "د",
  e: "ي",
  f: "ف",
  g: "ج",
  h: "ه",
  i: "ي",
  j: "ج",
  k: "ك",
  l: "ل",
  m: "م",
  n: "ن",
  o: "و",
  p: "ب",
  q: "ق",
  r: "ر",
  s: "س",
  t: "ت",
  u: "و",
  v: "ف",
  w: "و",
  x: "كس",
  y: "ي",
  z: "ز",
};

function isArabic(word: string): boolean {
  return /[\u0600-\u06FF]/.test(word);
}

function transliteratePhonetic(raw: string): string {
  const lower = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (!lower) return raw;

  let i = 0;
  let out = "";

  // Initial vowel mapping
  if (lower.startsWith("a")) {
    out += "أ";
    i = 1;
  } else if (lower.startsWith("i") || lower.startsWith("e")) {
    out += "إ";
    i = 1;
  } else if (lower.startsWith("o") || lower.startsWith("u")) {
    out += "أو";
    i = 1;
  }

  while (i < lower.length) {
    const rest = lower.slice(i);
    let matched = false;

    for (const [pair, ar] of DIGRAPHS) {
      if (rest.startsWith(pair)) {
        out += ar;
        i += pair.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const ch = lower[i];
    const next = lower[i + 1];

    // Skip consecutive duplicate consonants (e.g. "tt" -> "ت")
    if (ch === next && !"aeiou".includes(ch)) {
      i += 1;
      continue;
    }

    // Soft 'c' before e/i/y
    if (ch === "c" && next && "eiy".includes(next)) {
      out += "س";
      i += 1;
      continue;
    }

    // Skip short middle 'e' before a consonant when not at end
    if (ch === "e" && i > 0 && i < lower.length - 1) {
      i += 1;
      continue;
    }

    // Final 'e' is usually silent in English names
    if (ch === "e" && i === lower.length - 1 && lower.length > 2) {
      i += 1;
      continue;
    }

    out += SINGLE_LETTERS[ch] ?? "";
    i += 1;
  }

  return out;
}

function transliterateToken(token: string): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  if (isArabic(trimmed)) return trimmed;

  const clean = trimmed.toLowerCase().replace(/[^a-z'-]/g, "");
  if (!clean) return trimmed;

  // Direct exact match
  const compact = clean.replace(/[-']/g, "");
  if (EXACT_NAMES[clean]) return EXACT_NAMES[clean];
  if (EXACT_NAMES[compact]) return EXACT_NAMES[compact];

  // Handle "Al-" / "El-" prefix (e.g., "Al-Otaibi", "Al-Mansoor")
  const alMatch = clean.match(/^(?:al|el)-(.+)$/);
  if (alMatch) {
    const base = alMatch[1];
    const mapped = EXACT_NAMES[base] ?? transliteratePhonetic(base);
    return mapped.startsWith("ال") ? mapped : `ال${mapped}`;
  }

  // Handle hyphenated names
  if (clean.includes("-")) {
    return clean
      .split("-")
      .filter(Boolean)
      .map((part) => EXACT_NAMES[part] ?? transliteratePhonetic(part))
      .join(" ");
  }

  return transliteratePhonetic(clean);
}

/**
 * Converts an English employee name into a suggested Arabic transliteration.
 * Runs 100% locally in the browser with zero network calls (PDPL-safe).
 */
export function transliterateNameToArabic(englishName: string): string {
  const tokens = englishName.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "";

  const result: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const lower = tokens[i].toLowerCase();
    const next = tokens[i + 1];

    // Merge "Al <Word>" or "El <Word>" into "ال<Word>"
    if ((lower === "al" || lower === "el") && next) {
      const nextAr = transliterateToken(next);
      result.push(nextAr.startsWith("ال") ? nextAr : `ال${nextAr}`);
      i += 1;
      continue;
    }

    // Merge "Abdul <Word>" or "Abdel <Word>" into "عبدال<Word>"
    if ((lower === "abdul" || lower === "abdel") && next) {
      const combined = `abdul${next.toLowerCase().replace(/[^a-z]/g, "")}`;
      if (EXACT_NAMES[combined]) {
        result.push(EXACT_NAMES[combined]);
      } else {
        const nextAr = transliterateToken(next);
        result.push(`عبدال${nextAr.replace(/^ال/, "")}`);
      }
      i += 1;
      continue;
    }

    result.push(transliterateToken(tokens[i]));
  }

  return result.filter(Boolean).join(" ");
}
