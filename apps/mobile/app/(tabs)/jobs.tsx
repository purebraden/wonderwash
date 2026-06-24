import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import type { Job, Client } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, EmptyState, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDateTime } from '@/lib/utils';

type JobWithClient = Job & { clients: Client | null };

export default function JobsScreen() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobWithClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const { data } = await supabase
      .from('jobs')
      .select('*, clients(*)')
      .order('scheduled_at', { ascending: false });

    if (data) setJobs(data as JobWithClient[]);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  if (loading) {
    return <LoadingState />;
  }

  return (
    <FlatList
      style={sharedStyles.container}
      data={jobs}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadData();
          }}
        />
      }
      ListEmptyComponent={
        <EmptyState message="No jobs yet. Schedule work from a client profile." />
      }
      renderItem={({ item }) => (
        <Pressable
          style={sharedStyles.card}
          onPress={() => router.push(`/job/${item.id}`)}
        >
          <View style={styles.cardHeader}>
            <Text style={sharedStyles.subtitle}>
              {item.clients?.name ?? 'Unknown client'}
            </Text>
            <StatusBadge type="job" status={item.status} />
          </View>
          <Text style={sharedStyles.body}>{item.address}</Text>
          <Text style={styles.meta}>{formatDateTime(item.scheduled_at)}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.md,
    flexGrow: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  meta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
