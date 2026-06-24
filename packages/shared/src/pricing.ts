import type { Service } from './types';

/** $100 off when booking 2 or more services. */
export const MULTI_SERVICE_DISCOUNT_CENTS = 10000;
export const MULTI_SERVICE_DISCOUNT_MIN_SERVICES = 2;

/** Estimate for one service: minimum + (sq ft × per-sqft rate). */
export function calculateServiceEstimate(
  service: Pick<Service, 'minimum_price_cents' | 'price_per_sqft_cents'>,
  squareFeet: number
): number {
  const minimum = service.minimum_price_cents ?? 0;
  const perSqft = service.price_per_sqft_cents ?? 0;
  const sqft = Math.max(0, squareFeet);
  return minimum + Math.round(sqft * perSqft);
}

function sumSelectedServices(
  services: Service[],
  selectedServiceIds: string[],
  squareFeet: number,
): number {
  return services
    .filter((service) => selectedServiceIds.includes(service.id))
    .reduce((total, service) => total + calculateServiceEstimate(service, squareFeet), 0);
}

export function getMultiServiceDiscountCents(selectedServiceCount: number): number {
  return selectedServiceCount >= MULTI_SERVICE_DISCOUNT_MIN_SERVICES
    ? MULTI_SERVICE_DISCOUNT_CENTS
    : 0;
}

export interface QuoteEstimateBreakdown {
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
}

export function calculateQuoteEstimateBreakdown(
  services: Service[],
  selectedServiceIds: string[],
  squareFeet: number,
): QuoteEstimateBreakdown {
  const subtotalCents = sumSelectedServices(services, selectedServiceIds, squareFeet);
  const discountCents = getMultiServiceDiscountCents(selectedServiceIds.length);
  return {
    subtotalCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents - discountCents),
  };
}

/** Sum estimates for all selected services, minus multi-service discount. */
export function calculateQuoteEstimate(
  services: Service[],
  selectedServiceIds: string[],
  squareFeet: number
): number {
  return calculateQuoteEstimateBreakdown(services, selectedServiceIds, squareFeet).totalCents;
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatCurrencyDetailed(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** Parse dollar input like "250" or "250.50" into cents. */
export function dollarsToCents(value: string): number | null {
  const trimmed = value.trim().replace(/^\$/, '');
  if (!trimmed) return null;
  const parsed = Number.parseFloat(trimmed);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

/** Parse per-sqft dollar input like "0.20" into cents. */
export function perSqftDollarsToCents(value: string): number | null {
  const trimmed = value.trim().replace(/^\$/, '');
  if (!trimmed) return null;
  const parsed = Number.parseFloat(trimmed);
  if (Number.isNaN(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

export function centsToDollarsInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(/\.00$/, '');
}

export function centsToPerSqftInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
