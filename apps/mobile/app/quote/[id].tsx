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
import type { Quote, Service } from '@powerwash/shared';
import { QUOTE_STATUS_LABELS, formatCurrency } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDate, formatPhone } from '@/lib/utils';

export default function QuoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;

    const [quoteRes, servicesRes] = await Promise.all([
      supabase.from('quotes').select('*').eq('id', id).single(),
      supabase.from('services').select('*').order('name'),
    ]);

    if (quoteRes.data) setQuote(quoteRes.data);
    if (servicesRes.data) setServices(servicesRes.data);
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const serviceNames = services
    .filter((s) => quote?.service_ids.includes(s.id))
    .map((s) => s.name)
    .join(', ');

  const updateStatus = async (status: Quote['status']) => {
    if (!quote) return;
    const { error } = await supabase
      .from('quotes')
      .update({ status })
      .eq('id', quote.id);

    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setQuote({ ...quote, status });
  };

  const convertToClient = async () => {
    if (!quote || quote.status === 'converted') return;

    setConverting(true);
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        name: quote.name,
        phone: quote.phone,
        email: quote.email,
        address: quote.address,
        notes: quote.notes,
        status: 'lead',
        quote_id: quote.id,
      })
      .select()
      .single();

    if (clientError || !client) {
      Alert.alert('Error', clientError?.message ?? 'Failed to create client');
      setConverting(false);
      return;
    }

    await supabase
      .from('quotes')
      .update({ status: 'converted', client_id: client.id })
      .eq('id', quote.id);

    setConverting(false);
    Alert.alert('Success', 'Quote converted to client.', [
      {
        text: 'View Client',
        onPress: () => router.replace(`/client/${client.id}`),
      },
      { text: 'OK' },
    ]);
  };

  if (loading || !quote) {
    return <LoadingState />;
  }

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={sharedStyles.title}>{quote.name}</Text>
        <StatusBadge type="quote" status={quote.status} />
      </View>

      <View style={sharedStyles.card}>
        <DetailRow label="Phone" value={formatPhone(quote.phone)} />
        <DetailRow label="Email" value={quote.email} />
        <DetailRow label="Address" value={quote.address} />
        <DetailRow label="Services" value={serviceNames || 'None selected'} />
        {quote.square_feet != null && quote.square_feet > 0 && (
          <DetailRow label="Square Footage" value={`${quote.square_feet.toLocaleString()} sq ft`} />
        )}
        {quote.estimated_price_cents != null && quote.estimated_price_cents > 0 && (
          <DetailRow
            label="Estimated Price"
            value={formatCurrency(quote.estimated_price_cents)}
          />
        )}
        <DetailRow label="Submitted" value={formatDate(quote.created_at)} />
        {quote.preferred_timeframe && (
          <DetailRow label="Preferred Time" value={quote.preferred_timeframe} />
        )}
        {quote.notes && <DetailRow label="Notes" value={quote.notes} />}
      </View>

      {quote.status !== 'converted' && (
        <View style={styles.actions}>
          <Text style={sharedStyles.subtitle}>Update Status</Text>
          <View style={styles.statusRow}>
            {(['pending', 'contacted', 'declined'] as const).map((status) => (
              <Pressable
                key={status}
                style={[
                  styles.statusButton,
                  quote.status === status && styles.statusButtonActive,
                ]}
                onPress={() => updateStatus(status)}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    quote.status === status && styles.statusButtonTextActive,
                  ]}
                >
                  {QUOTE_STATUS_LABELS[status]}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[sharedStyles.button, converting && styles.disabled]}
            onPress={convertToClient}
            disabled={converting}
          >
            <Text style={sharedStyles.buttonText}>
              {converting ? 'Converting...' : 'Convert to Client'}
            </Text>
          </Pressable>
        </View>
      )}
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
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
  actions: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statusButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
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
  disabled: {
    opacity: 0.6,
  },
});
