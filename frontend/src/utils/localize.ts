import type { SupportedLanguage } from "@/i18n/translations";

// Curated common dairy cow names across all 6 supported languages
const COW_NAME_DICT: Record<string, Record<SupportedLanguage, string>> = {
  gauri: { en: "Gauri", hi: "गौरी", mr: "गौरी", pa: "ਗੌਰੀ", gu: "ગૌરી", kn: "ಗೌರಿ" },
  lakshmi: { en: "Lakshmi", hi: "लक्ष्मी", mr: "लक्ष्मी", pa: "ਲਕਸ਼ਮੀ", gu: "લક્ષ્મી", kn: "ಲಕ್ಷ್ಮಿ" },
  laxmi: { en: "Laxmi", hi: "लक्ष्मी", mr: "लक्ष्मी", pa: "ਲਕਸ਼ਮੀ", gu: "લક્ષ્મી", kn: "ಲಕ್ಷ್ಮಿ" },
  nandini: { en: "Nandini", hi: "नंदिनी", mr: "नंदिनी", pa: "ਨੰਦਿਨੀ", gu: "નંદિની", kn: "ನಂದಿನಿ" },
  kamadhenu: { en: "Kamadhenu", hi: "कामधेनु", mr: "कामधेनू", pa: "ਕਾਮਧੇਨੂ", gu: "કામધેનુ", kn: "ಕಾಮಧೇನು" },
  kamdhenu: { en: "Kamdhenu", hi: "कामधेनु", mr: "कामधेनू", pa: "ਕਾਮਧੇਨੂ", gu: "કામધેનુ", kn: "ಕಾಮಧೇನು" },
  ganga: { en: "Ganga", hi: "गंगा", mr: "गंगा", pa: "ਗੰਗਾ", gu: "ગંગਾ", kn: "ಗಂಗಾ" },
  tamarind: { en: "Tamarind", hi: "टैमरिंड", mr: "टॅमरिंड", pa: "ਟੈਮਰਿੰਡ", gu: "ટેમરિન્ડ", kn: "ಟ್ಯಾಮರಿಂಡ್" },
  saraswati: { en: "Saraswati", hi: "सरस्वती", mr: "सरस्वती", pa: "ਸਰਸਵਤੀ", gu: "સરસ્વતી", kn: "ಸರಸ್ವತಿ" },
  kaveri: { en: "Kaveri", hi: "कावेरी", mr: "कावेरी", pa: "ਕਾਵੇਰੀ", gu: "કાવેરી", kn: "ಕಾವೇರಿ" },
  radha: { en: "Radha", hi: "राधा", mr: "राधा", pa: "ਰਾਧਾ", gu: "રાધા", kn: "ರಾಧಾ" },
  krishna: { en: "Krishna", hi: "कृष्णा", mr: "कृष्णा", pa: "ਕ੍ਰਿਸ਼ਨਾ", gu: "કૃષ્ણા", kn: "ಕೃಷ್ಣಾ" },
  yamuna: { en: "Yamuna", hi: "यमुना", mr: "यमुना", pa: "ਯਮੁਨਾ", gu: "યમુના", kn: "ಯಮುನಾ" },
  tulsi: { en: "Tulsi", hi: "तुलसी", mr: "तुळशी", pa: "ਤੁਲਸੀ", gu: "તુલસી", kn: "ತುಳಸಿ" },
  sita: { en: "Sita", hi: "सीता", mr: "सीता", pa: "ਸੀਤਾ", gu: "સીતા", kn: "ಸೀತಾ" },
  tara: { en: "Tara", hi: "तारा", mr: "तारा", pa: "ਤਾਰਾ", gu: "તારા", kn: "ತಾರಾ" },
  moti: { en: "Moti", hi: "मोती", mr: "मोती", pa: "ਮੋਤੀ", gu: "મોતી", kn: "ಮೋತಿ" },
  kali: { en: "Kali", hi: "काली", mr: "काळी", pa: "ਕਾਲੀ", gu: "કાળી", kn: "ಕಾಳಿ" },
  gori: { en: "Gori", hi: "गोरी", mr: "गोरी", pa: "ਗੋਰੀ", gu: "ગોરી", kn: "ಗೋರಿ" },
  sundari: { en: "Sundari", hi: "सुंदरी", mr: "सुंदरी", pa: "ਸੁੰਦਰੀ", gu: "સુંદરી", kn: "ಸುಂದರಿ" },
  rani: { en: "Rani", hi: "रानी", mr: "राणी", pa: "ਰਾਣੀ", gu: "રાણી", kn: "ರಾಣಿ" },
  hira: { en: "Hira", hi: "हीरा", mr: "हीरा", pa: "ਹੀਰਾ", gu: "હીરા", kn: "ಹೀರಾ" },
  heera: { en: "Heera", hi: "हीरा", mr: "हीरा", pa: "ਹੀਰਾ", gu: "હીરા", kn: "ಹೀರಾ" },
  luna: { en: "Luna", hi: "लूना", mr: "लुना", pa: "ਲੂਨਾ", gu: "લુના", kn: "ಲೂನಾ" },
  bella: { en: "Bella", hi: "बेला", mr: "बेला", pa: "ਬੇਲਾ", gu: "બેલા", kn: "ಬೆಲ್ಲಾ" },
  daisy: { en: "Daisy", hi: "डेज़ी", mr: "डेझी", pa: "ਡੇਜ਼ੀ", gu: "ડેઝી", kn: "ಡೈಸಿ" },
  narmada: { en: "Narmada", hi: "नर्मदा", mr: "नर्मदा", pa: "ਨਰਮਦਾ", gu: "નર્મદા", kn: "ನರ್ಮದಾ" },
  godavari: { en: "Godavari", hi: "गोदावरी", mr: "गोदावरी", pa: "ਗੋਦਾਵਰੀ", gu: "ગોદાવરી", kn: "ಗೋದಾವರಿ" },
  kalyani: { en: "Kalyani", hi: "कल्याणी", mr: "कल्याणी", pa: "ਕਲਿਆਣੀ", gu: "કલ્યાણી", kn: "ಕಲ್ಯಾಣಿ" },
  amrita: { en: "Amrita", hi: "अमृता", mr: "अमृता", pa: "ਅੰਮ੍ਰਿਤਾ", gu: "અમૃતા", kn: "ಅಮೃತಾ" },
  surabhi: { en: "Surabhi", hi: "सुरभि", mr: "सुरभी", pa: "ਸੁਰਭੀ", gu: "સુરભિ", kn: "ಸುರಭಿ" },
  kapila: { en: "Kapila", hi: "कपिला", mr: "कपिला", pa: "ਕਪਿਲਾ", gu: "કપિલા", kn: "ಕಪಿಲಾ" },
  champa: { en: "Champa", hi: "चंपा", mr: "चंपा", pa: "ਚੰਪਾ", gu: "ચંપા", kn: "ಚಂಪಾ" },
  durga: { en: "Durga", hi: "दुर्गा", mr: "दुर्गा", pa: "ਦੁਰਗਾ", gu: "દુર્ગા", kn: "ದುರ್ಗಾ" },
  parvati: { en: "Parvati", hi: "पार्वती", mr: "पार्वती", pa: "ਪਾਰਵਤੀ", gu: "પાર્વતી", kn: "ಪಾರ್ವತಿ" },
  gayatri: { en: "Gayatri", hi: "गायत्री", mr: "गायत्री", pa: "ਗਾਇਤਰੀ", gu: "ગાયત્રી", kn: "ಗಾಯತ್ರಿ" },
  annapurna: { en: "Annapurna", hi: "अन्नपूर्णा", mr: "अन्नपूर्णा", pa: "ਅੰਨਪੂਰਨਾ", gu: "અન્નપૂર્ણા", kn: "ಅನ್ನಪೂರ್ಣಾ" },
  cow: { en: "Cow", hi: "गाय", mr: "गाय", pa: "ਗਾਂ", gu: "ગાય", kn: "ಹಸು" },
};

// Unicode base offsets for Indic phonetic transliteration fallback:
// Devanagari (hi, mr): 0x0900, Gurmukhi (pa): 0x0A00, Gujarati (gu): 0x0A80, Kannada (kn): 0x0C80
// Using IAST-like phonetic syllable mapping over canonical Devanagari then offset-shifting for simple Indic scripts
const CONS_MAP: Array<[string, string]> = [
  ["ksh", "क्ष"],
  ["gya", "ज्ञ"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["chh", "छ"],
  ["ch", "च"],
  ["jh", "झ"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ"],
  ["bh", "भ"],
  ["sh", "श"],
  ["k", "क"],
  ["g", "ग"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["f", "फ"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["v", "व"],
  ["w", "व"],
  ["s", "स"],
  ["h", "ह"],
  ["c", "क"],
  ["q", "क"],
  ["z", "ज़"],
  ["x", "क्स"],
];

const VOWEL_INDEP: Array<[string, string]> = [
  ["aa", "आ"],
  ["ee", "ई"],
  ["oo", "ऊ"],
  ["ai", "ऐ"],
  ["au", "औ"],
  ["a", "अ"],
  ["i", "इ"],
  ["u", "उ"],
  ["e", "ए"],
  ["o", "ओ"],
];

const VOWEL_MATRA: Array<[string, string]> = [
  ["aa", "ा"],
  ["ee", "ी"],
  ["oo", "ू"],
  ["ai", "ै"],
  ["au", "ौ"],
  ["a", ""],
  ["i", "ि"],
  ["u", "ु"],
  ["e", "े"],
  ["o", "ो"],
];

function transliterateWordToDevanagari(word: string): string {
  const s = word.toLowerCase();
  let out = "";
  let i = 0;
  while (i < s.length) {
    let matchedCons: [string, string] | undefined;
    for (const pair of CONS_MAP) {
      if (s.startsWith(pair[0], i)) {
        matchedCons = pair;
        break;
      }
    }
    if (matchedCons) {
      out += matchedCons[1];
      i += matchedCons[0].length;
      let matchedMatra: [string, string] | undefined;
      for (const mv of VOWEL_MATRA) {
        if (s.startsWith(mv[0], i)) {
          matchedMatra = mv;
          break;
        }
      }
      if (matchedMatra) {
        // Double 'a' at word end -> 'ा'
        if (matchedMatra[0] === "a" && i + 1 === s.length) {
          out += "ा";
        } else {
          out += matchedMatra[1];
        }
        i += matchedMatra[0].length;
      } else if (i < s.length && /[a-z]/.test(s[i])) {
        // Consonant cluster -> virama (unless nasal 'n'/'m' before consonant -> anusvara works nicely)
        if ((matchedCons[0] === "n" || matchedCons[0] === "m") && out.length > 1) {
          out = out.slice(0, -1) + "ं";
        } else {
          out += "्";
        }
      }
      continue;
    }

    let matchedIndep: [string, string] | undefined;
    for (const iv of VOWEL_INDEP) {
      if (s.startsWith(iv[0], i)) {
        matchedIndep = iv;
        break;
      }
    }
    if (matchedIndep) {
      out += matchedIndep[1];
      i += matchedIndep[0].length;
      continue;
    }

    out += word[i];
    i += 1;
  }
  return out;
}

function shiftDevanagariToScript(devText: string, lang: SupportedLanguage): string {
  if (lang === "hi" || lang === "mr") return devText;
  const offsetMap: Record<string, number> = {
    pa: 0x0100, // Gurmukhi block 0x0A00 - 0x0900
    gu: 0x0180, // Gujarati block 0x0A80 - 0x0900
    kn: 0x0380, // Kannada block 0x0C80 - 0x0900
  };
  const offset = offsetMap[lang];
  if (!offset) return devText;

  let res = "";
  for (const ch of devText) {
    const code = ch.charCodeAt(0);
    if (code >= 0x0900 && code <= 0x097f) {
      // Handle nukta & Gurmukhi addak/tippi specifics cleanly
      if (lang === "pa" && code === 0x0902) {
        res += "\u0A70"; // Tippi
      } else {
        const shifted = code + offset;
        res += String.fromCharCode(shifted);
      }
    } else {
      res += ch;
    }
  }
  return res;
}

export function translateCowName(name: string | null | undefined, lang: SupportedLanguage): string {
  if (!name) return "";
  if (lang === "en") return name;

  // Replace Latin words token-by-token while keeping numbers, spaces, punctuation intact
  return name.replace(/[A-Za-z]+/g, (word) => {
    const lower = word.toLowerCase();
    const dictHit = COW_NAME_DICT[lower];
    if (dictHit) {
      return dictHit[lang] || word;
    }
    // Keep tag-like uppercase prefixes like "TAG" or "ID" or single letters unchanged
    if (word === "TAG" || word === "ID" || word.length === 1) {
      return word;
    }
    const dev = transliterateWordToDevanagari(word);
    return shiftDevanagariToScript(dev, lang);
  });
}

const BREEDS_DICT: Record<string, Record<SupportedLanguage, string>> = {
  "holstein friesian": {
    en: "Holstein Friesian",
    hi: "होल्स्टीन फ्रीजियन",
    mr: "होल्स्टीन फ्रिजियन",
    pa: "ਹੋਲਸਟੀਨ ਫਰੀਜ਼ੀਅਨ",
    gu: "હોલ્સ્ટીન ફ્રીઝિયન",
    kn: "ಹೋಲ್‌ಸ್ಟೈನ್ ಫ್ರೈಸಿಯನ್",
  },
  holstein: {
    en: "Holstein",
    hi: "होल्स्टीन",
    mr: "होल्स्टीन",
    pa: "ਹੋਲਸਟੀਨ",
    gu: "હોલ્સ્ટીન",
    kn: "ಹೋಲ್‌ಸ್ಟೈನ್",
  },
  jersey: {
    en: "Jersey",
    hi: "जर्सी",
    mr: "जर्सी",
    pa: "ਜਰਸੀ",
    gu: "જર્સી",
    kn: "ಜರ್ಸಿ",
  },
  "jersey cross": {
    en: "Jersey Cross",
    hi: "जर्सी क्रॉस",
    mr: "जर्सी संकरित",
    pa: "ਜਰਸੀ ਕਰਾਸ",
    gu: "જર્સી ક્રોસ",
    kn: "ಜರ್ಸಿ ಕ್ರಾಸ್",
  },
  "holstein cross": {
    en: "Holstein Cross",
    hi: "होल्स्टीन क्रॉस",
    mr: "होल्स्टीन संकरित",
    pa: "ਹੋਲਸਟੀਨ ਕਰਾਸ",
    gu: "હોલ્સ્ટીન ક્રોસ",
    kn: "ಹೋಲ್‌ಸ್ಟೈನ್ ಕ್ರಾಸ್",
  },
  crossbred: {
    en: "Crossbred",
    hi: "संकर नस्ल",
    mr: "संकरित",
    pa: "ਦੋਗਲੀ ਨਸਲ",
    gu: "સંકર ઓલાદ",
    kn: "ಮಿಶ್ರತಳಿ",
  },
  crossbreed: {
    en: "Crossbreed",
    hi: "संकर नस्ल",
    mr: "संकरित",
    pa: "ਦੋਗਲੀ ਨਸਲ",
    gu: "સંકર ઓલાદ",
    kn: "ಮಿಶ್ರತಳಿ",
  },
  gir: { en: "Gir", hi: "गिर", mr: "गीर", pa: "ਗਿਰ", gu: "ગીર", kn: "ಗಿರ್" },
  sahiwal: { en: "Sahiwal", hi: "साहीवाल", mr: "साहिवाल", pa: "ਸਾਹੀਵਾਲ", gu: "સાહીવાલ", kn: "ಸಾಹಿವಾಲ್" },
  "red sindhi": { en: "Red Sindhi", hi: "लाल सिंधी", mr: "लाल सिंधी", pa: "ਲਾਲ ਸਿੰਧੀ", gu: "લાલ સિંધી", kn: "ಕೆಂಪು ಸಿಂಧಿ" },
  tharparkar: { en: "Tharparkar", hi: "थारपारकर", mr: "थारपारकर", pa: "ਥਾਰਪਾਰਕਰ", gu: "થારપારકર", kn: "ಥಾರ್‌ಪಾರ್ಕರ್" },
  rathi: { en: "Rathi", hi: "राठी", mr: "राठी", pa: "ਰਾਠੀ", gu: "રાઠી", kn: "ರಾಠಿ" },
  kankrej: { en: "Kankrej", hi: "कांकरेज", mr: "कांकरेज", pa: "ਕਾਂਕਰੇਜ", gu: "કાંકરેજ", kn: "ಕಾಂಕ್ರೇಜ್" },
  ongole: { en: "Ongole", hi: "ओंगोल", mr: "ओंगोल", pa: "ਓਂਗੋਲ", gu: "ઓંગોલ", kn: "ಒಂಗೋಲ್" },
  murrah: { en: "Murrah", hi: "मुर्रा", mr: "मुऱ्हा", pa: "ਮੁਰ੍ਹਾ", gu: "મુર્રા", kn: "ಮುರ್ರಾ" },
  hariana: { en: "Hariana", hi: "हरियाणा", mr: "हरियाना", pa: "ਹਰਿਆਣਾ", gu: "હરિયાણા", kn: "ಹರಿಯಾಣ" },
  khillari: { en: "Khillari", hi: "खिल्लारी", mr: "खिल्लारी", pa: "ਖਿੱਲਾਰੀ", gu: "ખિલ્લારી", kn: "ಖಿಲ್ಲಾರಿ" },
  "hf cross": { en: "HF Cross", hi: "एचएफ क्रॉस", mr: "एचएफ संकरित", pa: "ਐੱਚਐੱਫ ਕਰਾਸ", gu: "એચએફ ક્રોસ", kn: "ಎಚ್‌ಎಫ್ ಕ್ರಾಸ್" },
  hf: { en: "HF", hi: "एचएफ", mr: "एचएफ", pa: "ਐੱਚਐੱਫ", gu: "એચએફ", kn: "ಎಚ್‌ಎಫ್" },
  indigenous: { en: "Indigenous", hi: "देसी", mr: "देशी", pa: "ਦੇਸੀ", gu: "દેશી", kn: "ದೇಶೀಯ" },
};

export function translateBreed(breed: string | null | undefined, lang: SupportedLanguage): string {
  if (!breed) return "";
  if (lang === "en") return breed;
  const hit = BREEDS_DICT[breed.trim().toLowerCase()];
  if (hit) return hit[lang];
  // Check substring compound like "<Breed> Cross"
  const crossMatch = breed.trim().match(/^(.+?)\s+cross$/i);
  if (crossMatch) {
    const base = BREEDS_DICT[crossMatch[1].toLowerCase()]?.[lang] || translateCowName(crossMatch[1], lang);
    const crossSuffix: Record<SupportedLanguage, string> = {
      en: "Cross",
      hi: "क्रॉस",
      mr: "संकरित",
      pa: "ਕਰਾਸ",
      gu: "ક્રોસ",
      kn: "ಕ್ರಾಸ್",
    };
    return `${base} ${crossSuffix[lang]}`;
  }
  return translateCowName(breed, lang);
}

const HEALTH_CONDITIONS: Record<string, Record<SupportedLanguage, string>> = {
  normal: { en: "Normal", hi: "सामान्य", mr: "सामान्य", pa: "ਆਮ", gu: "સામાન્ય", kn: "ಸಾಮಾನ್ಯ" },
  healthy: { en: "Healthy", hi: "स्वस्थ", mr: "निरोगी", pa: "ਸਿਹਤਮੰਦ", gu: "તંદુરસ્ત", kn: "ಆರೋಗ್ಯಕರ" },
  fever: { en: "Fever", hi: "बुख़ार", mr: "ताप", pa: "ਬੁਖ਼ਾਰ", gu: "તાવ", kn: "ಜ್ವರ" },
  mastitis: { en: "Mastitis", hi: "थनैला रोग", mr: "स्तनदाह", pa: "ਥਣਾਂ ਦੀ ਸੋਜ", gu: "આંચળનો સોજો", kn: "ಕೆಚ್ಚಲು ಬಾವು" },
  lameness: { en: "Lameness", hi: "लंगड़ापन", mr: "लंगडेपणा", pa: "ਲੰਗੜਾਪਨ", gu: "લંગડાપણું", kn: "ಕುಂಟುವುದು" },
  respiratory: { en: "Respiratory", hi: "श्वसन समस्या", mr: "श्वसन त्रास", pa: "ਸਾਹ ਦੀ ਸਮੱਸਿਆ", gu: "શ્વાસની તકલીફ", kn: "ಉಸಿರಾಟದ ಸಮಸ್ಯೆ" },
  digestive: { en: "Digestive", hi: "पाचन समस्या", mr: "पचन समस्या", pa: "ਪਾਚਨ ਸਮੱਸਿਆ", gu: "પાચન તકલીફ", kn: "ಜೀರ್ಣಕ್ರಿಯೆ ಸಮಸ್ಯೆ" },
  other: { en: "Other", hi: "अन्य", mr: "इतर", pa: "ਹੋਰ", gu: "અન્ય", kn: "ಇತರೆ" },
  critical: { en: "Critical", hi: "गंभीर", mr: "गंभीर", pa: "ਗੰਭੀਰ", gu: "ગંભੀਰ", kn: "ಗಂಭೀರ" },
  warning: { en: "Warning", hi: "चेतावनी", mr: "इशारा", pa: "ਚੇਤਾਵਨੀ", gu: "ચેતવણી", kn: "ಎಚ್ಚರಿಕೆ" },
  mild: { en: "Mild", hi: "हल्का", mr: "सौम्य", pa: "ਹਲਕਾ", gu: "હળવું", kn: "ಸೌಮ್ಯ" },
};

export function translateHealthCondition(cond: string | null | undefined, lang: SupportedLanguage): string {
  if (!cond) return HEALTH_CONDITIONS.normal[lang];
  const hit = HEALTH_CONDITIONS[cond.trim().toLowerCase()];
  return hit ? hit[lang] : cond;
}

const HEAT_STRESS_LEVELS: Record<string, Record<SupportedLanguage, string>> = {
  comfort: { en: "Comfort", hi: "आरामदायक", mr: "आरामदायी", pa: "ਆਰਾਮਦਾਇਕ", gu: "આરામદાયક", kn: "ಆರಾಮದಾಯಕ" },
  mild: { en: "Mild", hi: "हल्का", mr: "सौम्य", pa: "ਹਲਕਾ", gu: "હળવું", kn: "ಸೌಮ್ಯ" },
  moderate: { en: "Moderate", hi: "मध्यम", mr: "मध्यम", pa: "ਮੱਧਮ", gu: "મધ્યમ", kn: "ಮಧ್ಯಮ" },
  high: { en: "High", hi: "उच्च", mr: "उच्च", pa: "ਉੱਚ", gu: "ઉચ્ચ", kn: "ಹೆಚ್ಚು" },
  low: { en: "Low", hi: "कम", mr: "कमी", pa: "ਘੱਟ", gu: "ઓછું", kn: "ಕಡಿಮೆ" },
};

export function translateHeatStress(level: string | null | undefined, lang: SupportedLanguage): string {
  if (!level) return HEAT_STRESS_LEVELS.comfort[lang];
  const hit = HEAT_STRESS_LEVELS[level.trim().toLowerCase()];
  return hit ? hit[lang] : level;
}

const REC_CATEGORIES: Record<string, Record<SupportedLanguage, string>> = {
  "all": { en: "All", hi: "सभी", mr: "सर्व", pa: "ਸਾਰੇ", gu: "બધા", kn: "ಎಲ್ಲಾ" },
  "water management": { en: "Water Management", hi: "जल प्रबंधन", mr: "पाणी व्यवस्थापन", pa: "ਪਾਣੀ ਪ੍ਰਬੰਧਨ", gu: "પાણી વ્યવસ્થાપન", kn: "ನೀರು ನಿರ್ವಹಣೆ" },
  "feeding strategy": { en: "Feeding Strategy", hi: "आहार योजना", mr: "चारा नियोजन", pa: "ਖੁਰਾਕ ਰਣਨੀਤੀ", gu: "ખોરાક વ્યવસ્થાપન", kn: "ಮೇವು ತಂತ್ರ" },
  "heat stress management": { en: "Heat Stress Management", hi: "गर्मी तनाव प्रबंधन", mr: "उष्णता ताण व्यवस्थापन", pa: "ਗਰਮੀ ਤਣਾਅ ਪ੍ਰਬੰਧਨ", gu: "ગરમી તાણ વ્યવસ્થાપન", kn: "ಬಿಸಿಲು ಒತ್ತಡ ನಿರ್ವಹಣೆ" },
  "observation frequency": { en: "Observation Frequency", hi: "निगरानी आवृत्ति", mr: "निरीक्षण वारंवारता", pa: "ਨਿਗਰਾਨੀ ਬਾਰੰਬਾਰਤਾ", gu: "દેખરેખ આવૃત્તિ", kn: "ಪರಿಶೀಲನೆ ಆವರ್ತನ" },
  "veterinary attention": { en: "Veterinary Attention", hi: "पशु चिकित्सा देखभाल", mr: "पशुवैद्यकीय सेवा", pa: "ਪਸ਼ੂ ਡਾਕਟਰੀ ਸੇਵਾ", gu: "પશુચિકિત્સા સેવા", kn: "ಪಶುವೈದ್ಯಕೀಯ ಆರೈಕೆ" },
  "general farm management": { en: "General Farm Management", hi: "सामान्य फ़ार्म प्रबंधन", mr: "सामान्य फार्म व्यवस्थापन", pa: "ਆਮ ਫਾਰਮ ਪ੍ਰਬੰਧਨ", gu: "સામાન્ય ફાર્મ સંચાલન", kn: "ಸಾಮಾನ್ಯ ಫಾರ್ಮ್ ನಿರ್ವಹಣೆ" },
  "production optimization": { en: "Production Optimization", hi: "उत्पादन सुधार", mr: "उत्पादन सुधारणा", pa: "ਉਤਪਾਦਨ ਸੁਧਾਰ", gu: "ઉત્પાદન સુધારણા", kn: "ಉತ್ಪಾದನೆ ಸುಧಾರಣೆ" },
  "heat stress mitigation": { en: "Heat Stress Mitigation", hi: "गर्मी तनाव न्यूनीकरण", mr: "उष्णता ताण कमी करणे", pa: "ਗਰਮੀ ਤਣਾਅ ਘਟਾਓ", gu: "ગરમી તાણ ઘટાડો", kn: "ಬಿಸಿಲು ಒತ್ತಡ ತಡೆಗಟ್ಟುವಿಕೆ" },
};

export function translateCategory(cat: string | null | undefined, lang: SupportedLanguage): string {
  if (!cat) return REC_CATEGORIES["general farm management"][lang];
  const hit = REC_CATEGORIES[cat.trim().toLowerCase()];
  return hit ? hit[lang] : cat;
}

const REC_PRIORITIES: Record<string, Record<SupportedLanguage, string>> = {
  all: { en: "All", hi: "सभी", mr: "सर्व", pa: "ਸਾਰੇ", gu: "બધા", kn: "ಎಲ್ಲಾ" },
  low: { en: "Low", hi: "कम", mr: "कमी", pa: "ਘੱਟ", gu: "ઓછું", kn: "ಕಡಿಮೆ" },
  medium: { en: "Medium", hi: "मध्यम", mr: "मध्यम", pa: "ਮੱਧਮ", gu: "મધ્યમ", kn: "ಮಧ್ಯಮ" },
  high: { en: "High", hi: "उच्च", mr: "उच्च", pa: "ਉੱਚ", gu: "ઉચ્ચ", kn: "ಹೆಚ್ಚು" },
  critical: { en: "Critical", hi: "गंभीर", mr: "गंभीर", pa: "ਗੰਭੀਰ", gu: "ગંભੀਰ", kn: "ಗಂಭೀರ" },
};

export function translatePriority(prio: string | null | undefined, lang: SupportedLanguage): string {
  if (!prio) return REC_PRIORITIES.medium[lang];
  const hit = REC_PRIORITIES[prio.trim().toLowerCase()];
  return hit ? hit[lang] : prio;
}

const BASELINE_STATUS: Record<string, Record<SupportedLanguage, string>> = {
  "above baseline": { en: "Above Baseline", hi: "अपेक्षा से अधिक", mr: "अपेक्षेपेक्षा जास्त", pa: "ਉਮੀਦ ਤੋਂ ਵੱਧ", gu: "અપેક્ષા કરતાં વધુ", kn: "ನಿರೀಕ್ಷೆಗಿಂತ ಹೆಚ್ಚು" },
  "below baseline": { en: "Below Baseline", hi: "अपेक्षा से कम", mr: "अपेक्षेपेक्षा कमी", pa: "ਉਮੀਦ ਤੋਂ ਘੱਟ", gu: "અપેક્ષા કરતાં ઓછું", kn: "ನಿರೀಕ್ಷೆಗಿಂತ ಕಡಿಮೆ" },
  "on track": { en: "On Track", hi: "अपेक्षा के अनुरूप", mr: "अपेक्षेप्रमाणे", pa: "ਉਮੀਦ ਅਨੁਸਾਰ", gu: "અપેક્ષા મુજબ", kn: "ನಿರೀಕ್ಷೆಯಂತೆ" },
};

export function translateBaselineStatus(status: string | null | undefined, lang: SupportedLanguage): string {
  if (!status) return BASELINE_STATUS["on track"][lang];
  const hit = BASELINE_STATUS[status.trim().toLowerCase()];
  return hit ? hit[lang] : status;
}

const LACTATION_STAGE: Record<string, Record<SupportedLanguage, string>> = {
  "active lactation": { en: "Active Lactation", hi: "सक्रिय दुग्धकाल", mr: "सक्रिय दुग्धोत्पादन", pa: "ਸਰਗਰਮ ਦੁੱਧ ਕਾਲ", gu: "સક્રિય દુગ્ધકાળ", kn: "ಸಕ್ರಿಯ ಹಾಲುಣಿಸುವ ಅವಧಿ" },
  "early lactation": { en: "Early Lactation", hi: "प्रारंभिक दुग्धकाल", mr: "सुरुवातीचे दुग्धोत्पादन", pa: "ਸ਼ੁਰੂਆਤੀ ਦੁੱਧ ਕਾਲ", gu: "પ્રારંભિક દુગ્ધકાળ", kn: "ಆರಂಭಿಕ ಹಾಲುಣಿಸುವ ಅವಧಿ" },
  "mid lactation": { en: "Mid Lactation", hi: "मध्य दुग्धकाल", mr: "मध्यम दुग्धोत्पादन", pa: "ਮੱਧ ਦੁੱਧ ਕਾਲ", gu: "મધ્ય દુગ્ધકાળ", kn: "ಮಧ್ಯಮ ಹಾಲುಣಿಸುವ ಅವಧಿ" },
  "late lactation": { en: "Late Lactation", hi: "अंतिम दुग्धकाल", mr: "अंतिम दुग्धोत्पादन", pa: "ਅੰਤਿਮ ਦੁੱਧ ਕਾਲ", gu: "અંતિમ દુગ્ધકાળ", kn: "ಕೊನೆಯ ಹಾಲುಣಿಸುವ ಅವಧಿ" },
  "dry": { en: "Dry", hi: "सूखी", mr: "भाकड", pa: "ਸੁੱਕੀ", gu: "સૂકી", kn: "ಒಣ" },
};

export function translateLactationStage(stage: string | null | undefined, lang: SupportedLanguage): string {
  if (!stage) return "";
  const hit = LACTATION_STAGE[stage.trim().toLowerCase()];
  if (hit) return hit[lang];
  const lactNumMatch = stage.trim().match(/^lactation\s+(\d+)$/i);
  if (lactNumMatch) {
    const num = lactNumMatch[1];
    const lbl: Record<SupportedLanguage, string> = {
      en: `Lactation ${num}`,
      hi: `ब्यांत ${num}`,
      mr: `वेत ${num}`,
      pa: `ਸੂਆ ${num}`,
      gu: `વેતર ${num}`,
      kn: `ಹಾಲುಣಿಸುವಿಕೆ ${num}`,
    };
    return lbl[lang];
  }
  return stage;
}

const DATE_LOCALE_MAP: Record<SupportedLanguage, string> = {
  en: "en-GB",
  hi: "hi-IN-u-nu-latn",
  mr: "mr-IN-u-nu-latn",
  pa: "pa-IN-u-nu-latn",
  gu: "gu-IN-u-nu-latn",
  kn: "kn-IN-u-nu-latn",
};

export function formatLocalizedDate(
  dateInput: string | Date | null | undefined,
  lang: SupportedLanguage,
  includeTime = false,
): string {
  if (!dateInput) return "—";
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    const locale = DATE_LOCALE_MAP[lang] || "en-GB";
    const opts: Intl.DateTimeFormatOptions = includeTime
      ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
      : { day: "numeric", month: "short", year: "numeric" };
    return d.toLocaleDateString(locale, opts);
  } catch {
    return String(dateInput);
  }
}

export function formatAgeLocalized(ageMonths: number | null | undefined, lang: SupportedLanguage): string {
  if (ageMonths === undefined || ageMonths === null || isNaN(Number(ageMonths))) {
    return "—";
  }
  const total = Math.max(0, Math.floor(Number(ageMonths)));
  const years = Math.floor(total / 12);
  const months = total % 12;
  const yUnit: Record<SupportedLanguage, string> = { en: "y", hi: "व", mr: "व", pa: "ਸ", gu: "વ", kn: "ವ" };
  const mUnit: Record<SupportedLanguage, string> = { en: "m", hi: "म", mr: "म", pa: "ਮ", gu: "મ", kn: "ತಿ" };
  if (years > 0 && months > 0) return `${years}${yUnit[lang]} ${months}${mUnit[lang]}`;
  if (years > 0) return `${years}${yUnit[lang]}`;
  return `${months}${mUnit[lang]}`;
}

export function translateAgeDisplayString(ageDisplay: string | null | undefined, lang: SupportedLanguage): string {
  if (!ageDisplay || lang === "en") return ageDisplay || "";
  const yrsUnit: Record<SupportedLanguage, string> = { en: "yrs", hi: "वर्ष", mr: "वर्षे", pa: "ਸਾਲ", gu: "વર્ષ", kn: "ವರ್ಷ" };
  const mosUnit: Record<SupportedLanguage, string> = { en: "mos", hi: "माह", mr: "महिने", pa: "ਮਹੀਨੇ", gu: "મહિના", kn: "ತಿಂಗಳು" };
  return ageDisplay
    .replace(/\byrs?\b/gi, yrsUnit[lang])
    .replace(/\bmos?\b/gi, mosUnit[lang]);
}

const ANOMALY_TAG_DICT: Record<string, Record<SupportedLanguage, string>> = {
  "abnormal milk drop": {
    en: "Abnormal Milk Drop",
    hi: "असामान्य दूध गिरावट",
    mr: "असामान्य दूध घट",
    pa: "ਅਸਧਾਰਨ ਦੁੱਧ ਗਿਰਾਵਟ",
    gu: "અસામાન્ય દૂધ ઘટાડો",
    kn: "ಅಸಹಜ ಹಾಲು ಇಳಿಕೆ",
  },
  "unusual feed intake": {
    en: "Unusual Feed Intake",
    hi: "असामान्य चारा सेवन",
    mr: "असामान्य चारा सेवन",
    pa: "ਅਸਧਾਰਨ ਚਾਰਾ",
    gu: "અસામાન્ય ખોરાક",
    kn: "ಅಸಹಜ ಮೇವು ಸೇವನೆ",
  },
  "extreme heat stress": {
    en: "Extreme Heat Stress",
    hi: "अत्यधिक गर्मी तनाव",
    mr: "तीव्र उष्णता ताण",
    pa: "ਬਹੁਤ ਜ਼ਿਆਦਾ ਗਰਮੀ ਤਣਾਅ",
    gu: "અતિશય ગરમી તાણ",
    kn: "ತೀವ್ರ ಬಿಸಿಲು ಒತ್ತಡ",
  },
  "high temperature spike": {
    en: "High Temperature Spike",
    hi: "उच्च तापमान वृद्धि",
    mr: "उच्च तापमान वाढ",
    pa: "ਉੱਚ ਤਾਪਮਾਨ ਵਾਧਾ",
    gu: "ઊંચા તાપમાનમાં વધારો",
    kn: "ಹೆಚ್ಚಿನ ತಾಪಮಾನ ಏರಿಕೆ",
  },
  "isolation forest outlier": {
    en: "Isolation Forest Outlier",
    hi: "एआई पैटर्न विचलन",
    mr: "एआय नमुना विसंगती",
    pa: "ਏਆਈ ਪੈਟਰਨ ਵਿਗਾੜ",
    gu: "એઆઈ પેટર્ન વિચલન",
    kn: "ಎಐ ಮಾದರಿ ವ್ಯತ್ಯಾಸ",
  },
  "normal pattern": {
    en: "Normal Pattern",
    hi: "सामान्य पैटर्न",
    mr: "सामान्य नमुना",
    pa: "ਆਮ ਪੈਟਰਨ",
    gu: "સામાન્ય પેટર્ન",
    kn: "ಸಾಮಾನ್ಯ ಮಾದರಿ",
  },
  "outlier pattern": {
    en: "Outlier Pattern",
    hi: "असामान्य पैटर्न",
    mr: "विसंगत नमुना",
    pa: "ਅਸਧਾਰਨ ਪੈਟਰਨ",
    gu: "અસામાન્ય પેટર્ન",
    kn: "ಅಸಹಜ ಮಾದರಿ",
  },
  "anomaly detected": {
    en: "Anomaly Detected",
    hi: "असामान्यता पाई गई",
    mr: "विसंगती आढळली",
    pa: "ਅਸਧਾਰਨਤਾ ਮਿਲੀ",
    gu: "અસામાન્યતા મળી",
    kn: "ಅಸಹಜತೆ ಪತ್ತೆಯಾಗಿದೆ",
  },
};

export function translateAnomalyTag(tag: string, lang: SupportedLanguage): string {
  if (!tag || lang === "en") return tag;
  const hit = ANOMALY_TAG_DICT[tag.trim().toLowerCase()];
  if (hit) return hit[lang];
  const condMatch = tag.trim().match(/^Condition Anomaly \((.+)\)$/i);
  if (condMatch) {
    const prefix: Record<SupportedLanguage, string> = {
      en: "Condition Anomaly",
      hi: "स्वास्थ्य असामान्यता",
      mr: "आरोग्य विसंगती",
      pa: "ਸਿਹਤ ਅਸਧਾਰਨਤਾ",
      gu: "આરોગ્ય અસામાન્યતા",
      kn: "ಆರೋಗ್ಯ ಅಸಹಜತೆ",
    };
    return `${prefix[lang]} (${translateHealthCondition(condMatch[1], lang)})`;
  }
  return tag;
}

const CONCERN_KEYWORDS: Record<string, Record<SupportedLanguage, string>> = {
  "Healthy Baseline": { en: "Healthy Baseline", hi: "स्वस्थ सामान्य स्थिति", mr: "निरोगी सामान्य स्थिती", pa: "ਸਿਹਤਮੰਦ ਆਮ ਸਥਿਤੀ", gu: "તંદુરસ્ત સામાન્ય સ્થિતિ", kn: "ಆರೋಗ್ಯಕರ ಸಾಮಾನ್ಯ ಸ್ಥಿತಿ" },
  "Milk Production Drop": { en: "Milk Production Drop", hi: "दूध उत्पादन में कमी", mr: "दूध उत्पादनात घट", pa: "ਦੁੱਧ ਉਤਪਾਦਨ ਵਿੱਚ ਕਮੀ", gu: "દૂધ ઉત્પાદનમાં ઘટાડો", kn: "ಹಾಲು ಉತ್ಪಾದನೆ ಇಳಿಕೆ" },
  "Elevated Temperature": { en: "Elevated Temperature", hi: "बढ़ा हुआ तापमान", mr: "वाढलेले तापमान", pa: "ਵਧਿਆ ਹੋਇਆ ਤਾਪਮਾਨ", gu: "વધેલું તાપમાન", kn: "ಹೆಚ್ಚಾದ ತಾಪಮಾನ" },
  "High Temperature": { en: "High Temperature", hi: "उच्च तापमान", mr: "उच्च तापमान", pa: "ਉੱਚ ਤਾਪਮਾਨ", gu: "ઉच्च તાપમાન".replace("उच्च", "ઊંચું"), kn: "ಹೆಚ್ಚಿನ ತಾಪಮಾನ" },
  "Reduced Feed Intake": { en: "Reduced Feed Intake", hi: "कम चारा सेवन", mr: "कमी चारा सेवन", pa: "ਘੱਟ ਚਾਰਾ", gu: "ઓછો ખોરાક", kn: "ಕಡಿಮೆ ಮೇವು ಸೇವನೆ" },
  "Heat Stress": { en: "Heat Stress", hi: "गर्मी तनाव", mr: "उष्णता ताण", pa: "ਗਰਮੀ ਤਣਾਅ", gu: "ગરમી તાણ", kn: "ಬಿಸಿಲು ಒತ್ತಡ" },
  "Heat Stress Risk": { en: "Heat Stress Risk", hi: "गर्मी तनाव जोखिम", mr: "उष्णता ताण धोका", pa: "ਗਰਮੀ ਤਣਾਅ ਜੋਖਮ", gu: "ગરમી તાણ જોખમ", kn: "ಬಿಸಿಲು ಒತ್ತಡ ಅಪಾಯ" },
  "Mastitis Risk": { en: "Mastitis Risk", hi: "थनैला रोग जोखिम", mr: "स्तनदाह धोका", pa: "ਥਣਾਂ ਦੀ ਸੋਜ ਜੋਖਮ", gu: "આંચળના સોજાનું જોખમ", kn: "ಕೆಚ್ಚಲು ಬಾವು ಅಪಾಯ" },
  "Health Concern": { en: "Health Concern", hi: "स्वास्थ्य समस्या", mr: "आरोग्य समस्या", pa: "ਸਿਹਤ ਸਮੱਸਿਆ", gu: "આરોગ્ય સમસ્યા", kn: "ಆರೋಗ್ಯ ಸಮಸ್ಯೆ" },
  "Health Condition": { en: "Health Condition", hi: "स्वास्थ्य स्थिति", mr: "आरोग्य स्थिती", pa: "ਸਿਹਤ ਸਥਿਤੀ", gu: "આરોગ્ય સ્થિતિ", kn: "ಆರೋಗ್ಯ ಸ್ಥಿತಿ" },
};

export function translateRiskText(text: string, lang: SupportedLanguage): string {
  if (!text || lang === "en") return text;
  if (CONCERN_KEYWORDS[text]) return CONCERN_KEYWORDS[text][lang];
  if (text.includes(" + ")) {
    return text.split(" + ").map((p) => CONCERN_KEYWORDS[p]?.[lang] || translateAnomalyTag(p, lang)).join(" + ");
  }
  return translateAnomalyTag(text, lang);
}

const REASON_FALLBACKS: Record<string, Record<SupportedLanguage, string>> = {
  "Critical health risk requiring immediate physical inspection": {
    en: "Critical health risk requiring immediate physical inspection",
    hi: "गंभीर स्वास्थ्य जोखिम — तुरंत शारीरिक जांच आवश्यक है",
    mr: "गंभीर आरोग्य धोका — तात्काळ प्रत्यक्ष तपासणी आवश्यक आहे",
    pa: "ਗੰਭੀਰ ਸਿਹਤ ਜੋਖਮ — ਤੁਰੰਤ ਜਾਂਚ ਲੋੜੀਂਦੀ ਹੈ",
    gu: "ગંભીਰ આરોગ્ય જોખમ — તાત્કાલિક તપાસ જરૂરી છે",
    kn: "ಗಂಭೀರ ಆರೋಗ್ಯ ಅಪಾಯ — ತಕ್ಷಣ ದೈಹಿಕ ತಪಾಸಣೆ ಅಗತ್ಯವಿದೆ",
  },
  "Moderate behavioral variance under active surveillance": {
    en: "Moderate behavioral variance under active surveillance",
    hi: "सक्रिय निगरानी में मध्यम व्यवहार परिवर्तन",
    mr: "सक्रिय देखरेखीखाली मध्यम वर्तन बदल",
    pa: "ਸਰਗਰਮ ਨਿਗਰਾਨੀ ਹੇਠ ਮੱਧਮ ਬਦਲਾਅ",
    gu: "સક્રિય દેખરેખ હેઠળ મધ્યમ ફેરફાર",
    kn: "ಸಕ್ರಿಯ ಮೇಲ್ವಿಚಾರಣೆಯಲ್ಲಿ ಮಧ್ಯಮ ವರ್ತನೆ ಬದಲಾವಣೆ",
  },
  "All milk yield, feed intake, and biometrics within expected baseline": {
    en: "All milk yield, feed intake, and biometrics within expected baseline",
    hi: "दूध उत्पादन, चारा सेवन और स्वास्थ्य मान सामान्य सीमा में हैं",
    mr: "दूध उत्पादन, चारा सेवन आणि आरोग्य मान अपेक्षित मर्यादेत आहेत",
    pa: "ਦੁੱਧ ਉਤਪਾਦਨ, ਚਾਰਾ ਅਤੇ ਸਿਹਤ ਮਾਪ ਆਮ ਸੀਮਾ ਵਿੱਚ ਹਨ",
    gu: "દૂધ ઉત્પાદન, ખોરાક અને આરોગ્ય માપ સામાન્ય મર્યાદામાં છે",
    kn: "ಹಾಲು ಉತ್ಪಾದನೆ, ಮೇವು ಸೇವನೆ ಮತ್ತು ಆರೋಗ್ಯ ಅಳತೆಗಳು ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿವೆ",
  },
};

export function translateRiskReason(reason: string, lang: SupportedLanguage): string {
  if (!reason || lang === "en") return reason;
  if (REASON_FALLBACKS[reason]) return REASON_FALLBACKS[reason][lang];
  const tagTranslated = translateAnomalyTag(reason, lang);
  if (tagTranslated !== reason) return tagTranslated;
  return reason;
}

export function translateFeatureNameFallback(name: string, lang: SupportedLanguage): string {
  if (!name || lang === "en") return name;
  const map: Record<string, Record<SupportedLanguage, string>> = {
    "cow weight": { en: "Cow Weight", hi: "गाय का वज़न", mr: "गायीचे वजन", pa: "ਗਾਂ ਦਾ ਭਾਰ", gu: "ગાયનું વજન", kn: "ಹಸುವಿನ ತೂಕ" },
    "cow weight (kg)": { en: "Cow Weight (kg)", hi: "गाय का वज़न (किग्रा)", mr: "गायीचे वजन (किलो)", pa: "ਗਾਂ ਦਾ ਭਾਰ (ਕਿਲੋ)", gu: "ગાયનું વજન (કિગ્રા)", kn: "ಹಸುವಿನ ತೂಕ (ಕೆಜಿ)" },
    "cow age": { en: "Cow Age", hi: "गाय की आयु", mr: "गायीचे वय", pa: "ਗਾਂ ਦੀ ਉਮਰ", gu: "ગાયની ઉંમર", kn: "ಹಸುವಿನ ವಯಸ್ಸು" },
    "cow age (years)": { en: "Cow Age (Years)", hi: "गाय की आयु (वर्ष)", mr: "गायीचे वय (वर्षे)", pa: "ਗਾਂ ਦੀ ਉਮਰ (ਸਾਲ)", gu: "ગાયની ઉંમર (વર્ષ)", kn: "ಹಸುವಿನ ವಯಸ್ಸು (ವರ್ಷ)" },
    "daily feed intake (kg)": { en: "Daily Feed Intake (kg)", hi: "दैनिक चारा सेवन (किग्रा)", mr: "दैनंदिन खाद्य सेवन (किलो)", pa: "ਰੋਜ਼ਾਨਾ ਚਾਰਾ (ਕਿਲੋ)", gu: "દૈનિક ખોરાક (કિગ્રા)", kn: "ದೈನಂದಿನ ಮೇವು (ಕೆಜಿ)" },
    "feed thi interaction": { en: "Feed THI Interaction", hi: "चारा व गर्मी प्रभाव", mr: "खाद्य व उष्णता परिणाम", pa: "ਚਾਰਾ ਤੇ ਗਰਮੀ ਪ੍ਰਭਾਵ", gu: "ખોરાક અને ગਰમી અસર", kn: "ಮೇವು ಮತ್ತು ಬಿಸಿಲು ಪ್ರಭಾವ" },
    "humidity": { en: "Humidity", hi: "नमी", mr: "आर्द्रता", pa: "ਨਮੀ", gu: "ભેજ", kn: "ಆರ್ದ್ರತೆ" },
    "thi squared": { en: "THI Squared", hi: "ताप तनाव तीव्रता (THI²)", mr: "उष्णता ताण तीव्रता (THI²)", pa: "ਗਰਮੀ ਤਣਾਅ ਤੀਬਰਤਾ (THI²)", gu: "ગરમી તણાવ તીવ્રતા (THI²)", kn: "ಉಷ್ಣ ಒತ್ತಡ ತೀವ್ರತೆ (THI²)" },
    "heat stress index (thi)": { en: "Heat Stress Index (THI)", hi: "ताप तनाव सूचकांक (THI)", mr: "उष्णता ताण निर्देशांक (THI)", pa: "ਗਰਮੀ ਤਣਾਅ ਸੂਚਕਾਂਕ (THI)", gu: "ગરમી તણાવ સૂચકાંક (THI)", kn: "ಉಷ್ಣ ಒತ್ತಡ ಸೂಚ್ಯಂಕ (THI)" },
    "temperature humidity": { en: "Temperature Humidity", hi: "तापमान × नमी", mr: "तापमान × आर्द्रता", pa: "ਤਾਪਮਾਨ × ਨਮੀ", gu: "તાપમાન × ભેજ", kn: "ತಾಪಮಾನ × ಆರ್ದ್ರತೆ" },
    "temp humidity": { en: "Temp Humidity", hi: "तापमान × नमी", mr: "तापमान × आर्द्रता", pa: "ਤਾਪਮਾਨ × ਨਮੀ", gu: "તાપમાન × ભેજ", kn: "ತಾಪಮಾನ × ಆರ್ದ್ರತೆ" },
    "feed weight ratio": { en: "Feed Weight Ratio", hi: "चारा-वज़न अनुपात", mr: "खाद्य-वजन गुणोत्तर", pa: "ਚਾਰਾ-ਭਾਰ ਅਨੁਪਾਤ", gu: "ખોરાક-વજન ગુણોત્તર", kn: "ಮೇವು-ತೂಕ ಅನುಪಾತ" },
    "feed weight": { en: "Feed Weight", hi: "वज़न के अनुसार चारा", mr: "वजनानुसार खाद्य", pa: "ਭਾਰ ਮੁਤਾਬਕ ਚਾਰਾ", gu: "વજન મુજબ ખોરાક", kn: "ತೂಕದಂತೆ ಮೇವು" },
    "age weight ratio": { en: "Age Weight Ratio", hi: "आयु-वज़न अनुपात", mr: "वय-वजन गुणोत्तर", pa: "ਉਮਰ-ਭਾਰ ਅਨੁਪਾਤ", gu: "ઉંમર-વજન ગુણોત્તર", kn: "ವಯಸ್ಸು-ತೂಕ ಅನುಪಾತ" },
  };
  return map[name.trim().toLowerCase()]?.[lang] || name;
}

export function translateValueUnit(formattedVal: string | null | undefined, lang: SupportedLanguage): string {
  if (!formattedVal || lang === "en") return formattedVal || "";
  const lUnit: Record<SupportedLanguage, string> = { en: "L", hi: "ली", mr: "ली", pa: "ਲੀ", gu: "લી", kn: "ಲೀ" };
  const kgUnit: Record<SupportedLanguage, string> = { en: "kg", hi: "किग्रा", mr: "किग्रॅ", pa: "ਕਿਲੋ", gu: "કિગ્રા", kn: "ಕೆಜಿ" };
  const yrsUnit: Record<SupportedLanguage, string> = { en: "yrs", hi: "वर्ष", mr: "वर्षे", pa: "ਸਾਲ", gu: "વર્ષ", kn: "ವರ್ಷ" };
  const dayUnit: Record<SupportedLanguage, string> = { en: "day", hi: "दिन", mr: "दिवस", pa: "ਦਿਨ", gu: "દિવસ", kn: "ದಿನ" };

  return formattedVal
    .replace(/\bL\/day\b/g, `${lUnit[lang]}/${dayUnit[lang]}`)
    .replace(/\bkg\/day\b/g, `${kgUnit[lang]}/${dayUnit[lang]}`)
    .replace(/\bkg\b/g, kgUnit[lang])
    .replace(/\byrs\b/g, yrsUnit[lang])
    .replace(/\bL\b/g, lUnit[lang]);
}
