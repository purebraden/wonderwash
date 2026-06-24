import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import type { Job, Client } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, EmptyState, LoadingState } from '@/components/ui';
import { isToday } from '@/lib/mapCoordinates';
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

  const todaysCount = jobs.filter(
    (job) =>
      isToday(job.scheduled_at) &&
      (job.status === 'scheduled' || job.status === 'in_progress'),
  ).length;

  if (loading) {
    return <LoadingState />;
  }

  return (
    <FlatList
      style={sharedStyles.container}
      data={jobs}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <Pressable
          style={styles.routeBanner}
          onPress={() => router.push('/map/route?mode=jobs' as Href)}
        >
          <Text style={styles.routeBannerTitle}>Route My Jobs</Text>
          <Text style={styles.routeBannerSub}>
            {todaysCount > 0
              ? `${todaysCount} stop${todaysCount === 1 ? '' : 's'} scheduled today`
              : 'Open the map route planner'}
          </Text>
        </Pressable>
      }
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
  routeBanner: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  routeBannerTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  routeBannerSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    marginTop: 4,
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
