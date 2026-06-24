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
import type { Quote, Client } from '@powerwash/shared';
import { formatCurrency } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, EmptyState, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDate, formatPhone } from '@/lib/utils';

type Tab = 'quotes' | 'clients';

export default function LeadsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('quotes');
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const [quotesRes, clientsRes] = await Promise.all([
      supabase.from('quotes').select('*').order('created_at', { ascending: false }),
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
    ]);

    if (quotesRes.data) setQuotes(quotesRes.data);
    if (clientsRes.data) setClients(clientsRes.data);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <View style={sharedStyles.container}>
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, tab === 'quotes' && styles.tabActive]}
          onPress={() => setTab('quotes')}
        >
          <Text style={[styles.tabText, tab === 'quotes' && styles.tabTextActive]}>
            Quotes ({quotes.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === 'clients' && styles.tabActive]}
          onPress={() => setTab('clients')}
        >
          <Text style={[styles.tabText, tab === 'clients' && styles.tabTextActive]}>
            Clients ({clients.length})
          </Text>
        </Pressable>
      </View>

      {tab === 'quotes' ? (
        <FlatList
          data={quotes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <EmptyState message="No quote requests yet. Share your quote page with customers." />
          }
          renderItem={({ item }) => (
            <Pressable
              style={sharedStyles.card}
              onPress={() => router.push(`/quote/${item.id}`)}
            >
              <View style={styles.cardHeader}>
                <Text style={sharedStyles.subtitle}>{item.name}</Text>
                <StatusBadge type="quote" status={item.status} />
              </View>
              <Text style={sharedStyles.body}>{item.address}</Text>
              <Text style={styles.meta}>
                {formatPhone(item.phone)} · {formatDate(item.created_at)}
                {item.estimated_price_cents != null && item.estimated_price_cents > 0
                  ? ` · Est. ${formatCurrency(item.estimated_price_cents)}`
                  : ''}
              </Text>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListHeaderComponent={
            <Pressable
              style={[sharedStyles.button, styles.addButton]}
              onPress={() => router.push('/client/new')}
            >
              <Text style={sharedStyles.buttonText}>+ Add Client</Text>
            </Pressable>
          }
          ListEmptyComponent={
            <EmptyState message="No clients yet. Convert a quote or add one manually." />
          }
          renderItem={({ item }) => (
            <Pressable
              style={sharedStyles.card}
              onPress={() => router.push(`/client/${item.id}`)}
            >
              <View style={styles.cardHeader}>
                <Text style={sharedStyles.subtitle}>{item.name}</Text>
                <StatusBadge type="client" status={item.status} />
              </View>
              <Text style={sharedStyles.body}>{item.address}</Text>
              <Text style={styles.meta}>{formatPhone(item.phone)}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontWeight: '600',
    color: colors.text,
  },
  tabTextActive: {
    color: '#fff',
  },
  list: {
    padding: spacing.md,
    paddingTop: 0,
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
  addButton: {
    marginBottom: spacing.md,
  },
});
