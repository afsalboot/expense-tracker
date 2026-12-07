import {
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parseISO,
  startOfMonth,
} from "date-fns";

export const CURRENCIES = [
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "AED", label: "UAE Dirham (د.إ)" },
  { code: "SAR", label: "Saudi Riyal (﷼)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
  { code: "AUD", label: "Australian Dollar (A$)" },
  { code: "CAD", label: "Canadian Dollar (C$)" },
  { code: "SGD", label: "Singapore Dollar (S$)" },
];

const formatters = new Map();

const getFormatter = (currency, compact) => {
  const key = `${currency}-${compact}`;
  if (!formatters.has(key)) {
    formatters.set(
      key,
      new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency,
        notation: compact ? "compact" : "standard",
        maximumFractionDigits: compact ? 1 : 2,
      })
    );
  }
  return formatters.get(key);
};

export const formatCurrency = (amount, currency = "INR", { compact = false } = {}) => {
  try {
    return getFormatter(currency, compact).format(Number(amount) || 0);
  } catch {
    return getFormatter("INR", compact).format(Number(amount) || 0);
  }
};

/** Today's date as YYYY-MM-DD in local time. */
export const todayISO = () => format(new Date(), "yyyy-MM-dd");

export const toISODate = (date) => format(date, "yyyy-MM-dd");

export const parseDate = (value) => {
  if (!value) return null;
  const d = typeof value === "string" ? parseISO(value) : value;
  return isValid(d) ? d : null;
};

export const formatDate = (value, pattern = "dd MMM yyyy") => {
  const d = parseDate(value);
  return d ? format(d, pattern) : "";
};

/** "2026-12" style month key → { start: "2026-12-01", end: "2026-12-31", date } */
export const monthRange = (monthKey) => {
  const parsed = monthKey ? parseISO(`${monthKey}-01`) : new Date();
  const base = isValid(parsed) ? parsed : new Date();
  const start = startOfMonth(base);
  return {
    date: start,
    key: format(start, "yyyy-MM"),
    start: toISODate(start),
    end: toISODate(endOfMonth(start)),
    label: format(start, "MMMM yyyy"),
  };
};

export const shiftMonth = (monthKey, delta) =>
  format(addMonths(monthRange(monthKey).date, delta), "yyyy-MM");

export const daysUntil = (value) => {
  const d = parseDate(value);
  return d ? differenceInCalendarDays(d, new Date()) : null;
};

export const percent = (part, total) =>
  total > 0 ? Math.round((Number(part) / Number(total)) * 100) : 0;
