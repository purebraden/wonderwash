import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { useFocusEffect, useRouter } from 'expo-router';
import type { Job, Client } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, EmptyState, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDateTime } from '@/lib/utils';

type JobWithClient = Job & { clients: Client | null };

export default function ScheduleScreen() {
  const router = useRouter();
  const [jobs, setJobs] = useState<JobWithClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const loadData = useCallback(async () => {
    const { data } = await supabase
      .from('jobs')
      .select('*, clients(*)')
      .in('status', ['scheduled', 'in_progress'])
      .order('scheduled_at', { ascending: true });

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

  const markedDates: Record<
    string,
    { marked?: boolean; dotColor?: string; selected?: boolean; selectedColor?: string }
  > = jobs.reduce((acc, job) => {
    const date = job.scheduled_at.split('T')[0];
    acc[date] = { marked: true, dotColor: colors.primary };
    return acc;
  }, {} as Record<string, { marked?: boolean; dotColor?: string; selected?: boolean; selectedColor?: string }>);

  markedDates[selectedDate] = {
    ...markedDates[selectedDate],
    selected: true,
    selectedColor: colors.primary,
  };

  const filteredJobs = jobs.filter(
    (job) => job.scheduled_at.split('T')[0] === selectedDate
  );

  const upcomingJobs = jobs.filter(
    (job) => new Date(job.scheduled_at) >= new Date(new Date().toDateString())
  );

  if (loading) {
    return <LoadingState />;
  }

  return (
    <View style={sharedStyles.container}>
      <Calendar
        markedDates={markedDates}
        onDayPress={(day) => setSelectedDate(day.dateString)}
        theme={{
          selectedDayBackgroundColor: colors.primary,
          todayTextColor: colors.primary,
          arrowColor: colors.primary,
        }}
      />

      <View style={styles.section}>
        <Text style={sharedStyles.subtitle}>
          {selectedDate === new Date().toISOString().split('T')[0]
            ? "Today's Jobs"
            : `Jobs on ${selectedDate}`}
        </Text>
        {filteredJobs.length === 0 ? (
          <Text style={sharedStyles.body}>No jobs scheduled for this day.</Text>
        ) : (
          filteredJobs.map((job) => (
            <Pressable
              key={job.id}
              style={sharedStyles.card}
              onPress={() => router.push(`/job/${job.id}`)}
            >
              <View style={styles.cardHeader}>
                <Text style={sharedStyles.subtitle}>
                  {job.clients?.name ?? 'Unknown client'}
                </Text>
                <StatusBadge type="job" status={job.status} />
              </View>
              <Text style={sharedStyles.body}>{job.address}</Text>
              <Text style={styles.meta}>{formatDateTime(job.scheduled_at)}</Text>
            </Pressable>
          ))
        )}
      </View>

      <FlatList
        data={upcomingJobs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => {
            setRefreshing(true);
            loadData();
          }} />
        }
        ListHeaderComponent={
          <Text style={[sharedStyles.subtitle, styles.upcomingHeader]}>
            All Upcoming ({upcomingJobs.length})
          </Text>
        }
        ListEmptyComponent={
          <EmptyState message="No upcoming jobs. Schedule work from a client profile." />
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
            <Text style={sharedStyles.body}>{formatDateTime(item.scheduled_at)}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: spacing.md,
  },
  list: {
    padding: spacing.md,
    paddingTop: 0,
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
  upcomingHeader: {
    marginBottom: spacing.sm,
  },
});
