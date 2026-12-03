import { interfaceLanguage } from "./locale";

export const defaultLocale =
  interfaceLanguage === "tr" ? "tr-TR" : interfaceLanguage;
export const formatNumber = (
  value: number,
  options?: Intl.NumberFormatOptions,
  locale = defaultLocale,
): string => new Intl.NumberFormat(locale, options).format(value);
/** Monetary values are integer minor units (TRY kuruş), never ambiguous floats. */
export const formatMoney = (
  minorUnits: number,
  currency = "TRY",
  locale = defaultLocale,
): string => {
  if (!Number.isSafeInteger(minorUnits)) throw new Error("InvalidMoneyAmount");
  const digits =
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const formatted = formatNumber(
    minorUnits / 10 ** digits,
    {
      style: "currency",
      currency,
      currencyDisplay: currency === "TRY" ? "code" : "symbol",
      minimumFractionDigits: minorUnits % 10 ** digits === 0 ? 0 : digits,
      maximumFractionDigits: digits,
    },
    locale,
  );
  return currency === "TRY"
    ? `${formatted.replace("TRY", "").trim()} TL`
    : formatted;
};
/** Explicit timezone prevents server/client and device timezone differences. */
export const formatDate = (
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
  locale = defaultLocale,
  timeZone = "Europe/Istanbul",
): string => {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error("InvalidDateValue");
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
};

/** A school calendar date has no time or timezone. */
export const formatCalendarDate = (isoDate: string): string =>
  formatDate(isoDate, { dateStyle: "medium" }, defaultLocale, "UTC");

export const schoolDateTime = (day: string, time: string, timeZone: string) => {
  const local = Date.parse(`${day}T${time}:00Z`);
  if (!Number.isFinite(local)) return null;
  const clock = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const wallTime = (instant: number) =>
    Date.parse(`${clock.format(instant).replace(" ", "T")}Z`);
  let instant = local;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const offset = local - wallTime(instant);
    if (offset === 0) return new Date(instant).toISOString();
    instant += offset;
  }
  return null;
};
