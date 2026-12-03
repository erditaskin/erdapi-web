export const interfaceLanguages = ["tr", "en", "de", "ru"] as const;
export type InterfaceLanguage = (typeof interfaceLanguages)[number];
const key = "okulpi.interface-language";

const isLanguage = (value: unknown): value is InterfaceLanguage =>
  typeof value === "string" &&
  interfaceLanguages.some((language) => language === value);

const storedLanguage = (): InterfaceLanguage | null => {
  try {
    const language = localStorage.getItem(key);
    return isLanguage(language) ? language : null;
  } catch {
    return null;
  }
};

const defaultLanguage = (): InterfaceLanguage => {
  const configuredLanguage = import.meta.env.VITE_DEFAULT_LANGUAGE;
  if (isLanguage(configuredLanguage)) return configuredLanguage;
  if (configuredLanguage === "browser") {
    const browserLanguage = new Intl.Locale(
      Intl.DateTimeFormat().resolvedOptions().locale,
    ).language;
    return browserLanguage === "tr" ? "tr" : "en";
  }
  return "tr";
};

export const interfaceLanguage = storedLanguage() ?? defaultLanguage();
export const locale = interfaceLanguage === "tr" ? "tr" : "en";

export const saveInterfaceLanguage = (language: InterfaceLanguage) => {
  try {
    localStorage.setItem(key, language);
    return true;
  } catch {
    return false;
  }
};
