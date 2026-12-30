import { computed } from "@angular/core";
import Utils from "../../../infrastructure/shared/Utils";

const FALLBACK_LANGUAGE = "tr";

/**
 * `@harjs/translation` React'e bağlı olduğu için aynı imzanın Angular karşılığı burada durur.
 * Dil getter ya da signal olarak verilir; şablondaki metinler dil değişince kendiliğinden güncellenir.
 */
const useTranslation = <TBaseLocale extends object>(
  language: () => string | undefined,
  translations: Record<string, TBaseLocale>,
) => {
  // variables
  const currentLanguage = computed(() => language() ?? FALLBACK_LANGUAGE);

  // methods
  const t = (key: Extract<keyof TBaseLocale, string>, ...args: unknown[]): string => {
    // "en-US" gibi bölgeli kodlar dil koduna, tanımsız diller Türkçeye düşer.
    const code = currentLanguage();
    const locale = translations[code] ?? translations[code.split("-")[0]] ?? translations[FALLBACK_LANGUAGE];

    return Utils.StringFormat(String(locale?.[key] ?? ""), ...args);
  };

  return { t, currentLanguage };
};

export default useTranslation;
