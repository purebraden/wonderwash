import type { QuoteStatus, ClientStatus, JobStatus } from '@powerwash/shared';
import { colors } from './theme';

export function getQuoteStatusColor(status: QuoteStatus): string {
  const map: Record<QuoteStatus, string> = {
    pending: colors.pending,
    contacted: colors.contacted,
    converted: colors.converted,
    declined: colors.declined,
  };
  return map[status];
}

export function getClientStatusColor(status: ClientStatus): string {
  const map: Record<ClientStatus, string> = {
    lead: colors.warning,
    active: colors.primary,
    completed: colors.success,
  };
  return map[status];
}

export function getJobStatusColor(status: JobStatus): string {
  const map: Record<JobStatus, string> = {
    scheduled: colors.primary,
    in_progress: colors.warning,
    completed: colors.success,
    cancelled: colors.declined,
  };
  return map[status];
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}
