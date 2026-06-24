import { View, Text, StyleSheet } from 'react-native';
import type { QuoteStatus, ClientStatus, JobStatus } from '@powerwash/shared';
import {
  QUOTE_STATUS_LABELS,
  CLIENT_STATUS_LABELS,
  JOB_STATUS_LABELS,
} from '@powerwash/shared';
import {
  getQuoteStatusColor,
  getClientStatusColor,
  getJobStatusColor,
} from '@/lib/utils';
import { sharedStyles } from '@/lib/theme';

type StatusType = 'quote' | 'client' | 'job';

interface StatusBadgeProps {
  type: StatusType;
  status: QuoteStatus | ClientStatus | JobStatus;
}

export function StatusBadge({ type, status }: StatusBadgeProps) {
  let label: string;
  let color: string;

  if (type === 'quote') {
    label = QUOTE_STATUS_LABELS[status as QuoteStatus];
    color = getQuoteStatusColor(status as QuoteStatus);
  } else if (type === 'client') {
    label = CLIENT_STATUS_LABELS[status as ClientStatus];
    color = getClientStatusColor(status as ClientStatus);
  } else {
    label = JOB_STATUS_LABELS[status as JobStatus];
    color = getJobStatusColor(status as JobStatus);
  }

  return (
    <View style={[sharedStyles.badge, { backgroundColor: color }]}>
      <Text style={sharedStyles.badgeText}>{label}</Text>
    </View>
  );
}

interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <View style={sharedStyles.empty}>
      <Text style={sharedStyles.emptyText}>{message}</Text>
    </View>
  );
}

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <View style={sharedStyles.empty}>
      <Text style={sharedStyles.emptyText}>{message}</Text>
    </View>
  );
}

interface SectionHeaderProps {
  title: string;
  action?: React.ReactNode;
}

export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={sharedStyles.subtitle}>{title}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 8,
  },
});
