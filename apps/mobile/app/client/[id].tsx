import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import type { Client, Job } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDate, formatDateTime, formatPhone } from '@/lib/utils';

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!id) return;

    const [clientRes, jobsRes] = await Promise.all([
      supabase.from('clients').select('*').eq('id', id).single(),
      supabase
        .from('jobs')
        .select('*')
        .eq('client_id', id)
        .order('scheduled_at', { ascending: false }),
    ]);

    if (clientRes.data) setClient(clientRes.data);
    if (jobsRes.data) setJobs(jobsRes.data);
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const updateStatus = async (status: Client['status']) => {
    if (!client) return;
    const { error } = await supabase
      .from('clients')
      .update({ status })
      .eq('id', client.id);

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setClient({ ...client, status });
  };

  if (loading || !client) {
    return <LoadingState />;
  }

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={sharedStyles.title}>{client.name}</Text>
        <StatusBadge type="client" status={client.status} />
      </View>

      <View style={sharedStyles.card}>
        <DetailRow label="Phone" value={formatPhone(client.phone)} />
        <DetailRow label="Email" value={client.email} />
        <DetailRow label="Address" value={client.address} />
        <DetailRow label="Added" value={formatDate(client.created_at)} />
        {client.notes && <DetailRow label="Notes" value={client.notes} />}
      </View>

      <Pressable
        style={sharedStyles.button}
        onPress={() =>
          router.push({
            pathname: '/job/schedule',
            params: { clientId: client.id },
          })
        }
      >
        <Text style={sharedStyles.buttonText}>Schedule Job</Text>
      </Pressable>

      <View style={styles.section}>
        <Text style={sharedStyles.subtitle}>Job History ({jobs.length})</Text>
        {jobs.length === 0 ? (
          <Text style={sharedStyles.body}>No jobs scheduled yet.</Text>
        ) : (
          jobs.map((job) => (
            <Pressable
              key={job.id}
              style={sharedStyles.card}
              onPress={() => router.push(`/job/${job.id}`)}
            >
              <View style={styles.jobHeader}>
                <Text style={sharedStyles.subtitle}>
                  {formatDateTime(job.scheduled_at)}
                </Text>
                <StatusBadge type="job" status={job.status} />
              </View>
              <Text style={sharedStyles.body}>{job.address}</Text>
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.statusSection}>
        <Text style={sharedStyles.subtitle}>Client Status</Text>
        <View style={styles.statusRow}>
          {(['lead', 'active', 'completed'] as const).map((status) => (
            <Pressable
              key={status}
              style={[
                styles.statusButton,
                client.status === status && styles.statusButtonActive,
              ]}
              onPress={() => updateStatus(status)}
            >
              <Text
                style={[
                  styles.statusButtonText,
                  client.status === status && styles.statusButtonTextActive,
                ]}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row: {
    marginBottom: spacing.sm,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 2,
  },
  rowValue: {
    fontSize: 15,
    color: colors.text,
  },
  section: {
    marginTop: spacing.sm,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  statusSection: {
    marginTop: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  statusButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  statusButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  statusButtonTextActive: {
    color: '#fff',
  },
});
