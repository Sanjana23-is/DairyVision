import en from "./locales/en";
import hi from "./locales/hi";
import mr from "./locales/mr";
import pa from "./locales/pa";
import gu from "./locales/gu";
import kn from "./locales/kn";

export type SupportedLanguage = "en" | "hi" | "mr" | "pa" | "gu" | "kn";

export const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "hi", label: "हिंदी (Hindi)", flag: "🇮🇳" },
  { code: "mr", label: "मराठी (Marathi)", flag: "🇮🇳" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)", flag: "🇮🇳" },
  { code: "gu", label: "ગુજરાતી (Gujarati)", flag: "🇮🇳" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)", flag: "🇮🇳" },
];

export const translations: Record<SupportedLanguage, Record<string, string>> = {
  en,
  hi,
  mr,
  pa,
  gu,
  kn,
};
