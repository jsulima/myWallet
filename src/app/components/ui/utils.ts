import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const amountFormatter = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Formats a number to "00,00" format (two decimal places with comma separator)
 */
export function formatAmount(amount: number): string {
  return amountFormatter.format(amount);
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  UAH: '₴',
  EUR: '€',
  GBP: '£',
  PLN: 'zł',
};

/**
 * Returns the currency symbol for a given ISO currency code
 */
export function getCurrencySymbol(currency?: string): string {
  if (!currency) return '';
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

/**
 * Formats a date using a cached Intl.DateTimeFormat instance
 */
export function formatDate(dateInput: string | number | Date): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return dateFormatter.format(date);
}

/**
 * Formats a date and time using a cached Intl.DateTimeFormat instance
 */
export function formatDateTime(dateInput: string | number | Date): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return dateTimeFormatter.format(date);
}
