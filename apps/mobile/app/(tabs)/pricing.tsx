import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { Service } from '@powerwash/shared';
import {
  centsToDollarsInput,
  centsToPerSqftInput,
  dollarsToCents,
  perSqftDollarsToCents,
  formatCurrency,
  formatCurrencyDetailed,
} from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { EmptyState, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';

interface EditableService extends Service {
  minimumInput: string;
  perSqftInput: string;
  saving: boolean;
}

export default function PricingScreen() {
  const [services, setServices] = useState<EditableService[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const { data, error } = await supabase.from('services').select('*').order('name');

    if (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setServices(
      (data ?? []).map((service) => ({
        ...service,
        minimumInput: centsToDollarsInput(service.minimum_price_cents ?? 0),
        perSqftInput: centsToPerSqftInput(service.price_per_sqft_cents ?? 0),
        saving: false,
      }))
    );
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const updateField = (id: string, field: 'minimumInput' | 'perSqftInput', value: string) => {
    setServices((prev) =>
      prev.map((service) =>
        service.id === id ? { ...service, [field]: value } : service
      )
    );
  };

  const saveService = async (service: EditableService) => {
    const minimumCents = dollarsToCents(service.minimumInput);
    const perSqftCents = perSqftDollarsToCents(service.perSqftInput);

    if (minimumCents == null || perSqftCents == null) {
      Alert.alert('Invalid pricing', 'Enter valid dollar amounts (e.g. 250 and 0.20).');
      return;
    }

    setServices((prev) =>
      prev.map((item) => (item.id === service.id ? { ...item, saving: true } : item))
    );

    const { error } = await supabase
      .from('services')
      .update({
        minimum_price_cents: minimumCents,
        price_per_sqft_cents: perSqftCents,
      })
      .eq('id', service.id);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Saved', `${service.name} pricing updated.`);
    }

    setServices((prev) =>
      prev.map((item) =>
        item.id === service.id
          ? {
              ...item,
              minimum_price_cents: minimumCents,
              price_per_sqft_cents: perSqftCents,
              saving: false,
            }
          : item
      )
    );
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <FlatList
      style={sharedStyles.container}
      data={services}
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
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={sharedStyles.title}>Service Pricing</Text>
          <Text style={sharedStyles.body}>
            Set a minimum price and optional per-square-foot rate for each service. Quote
            estimates use: minimum + (sq ft × per-sqft rate).
          </Text>
        </View>
      }
      ListEmptyComponent={
        <EmptyState message="No services found. Run the Supabase pricing migration." />
      }
      renderItem={({ item }) => (
        <View style={sharedStyles.card}>
          <Text style={sharedStyles.subtitle}>{item.name}</Text>
          {item.description ? (
            <Text style={[sharedStyles.body, styles.description]}>{item.description}</Text>
          ) : null}

          <Text style={sharedStyles.label}>Minimum Price ($)</Text>
          <TextInput
            style={sharedStyles.input}
            value={item.minimumInput}
            onChangeText={(value) => updateField(item.id, 'minimumInput', value)}
            keyboardType="decimal-pad"
            placeholder="250"
          />

          <Text style={sharedStyles.label}>Per Square Foot ($)</Text>
          <TextInput
            style={sharedStyles.input}
            value={item.perSqftInput}
            onChangeText={(value) => updateField(item.id, 'perSqftInput', value)}
            keyboardType="decimal-pad"
            placeholder="0.20"
          />

          <Text style={styles.preview}>
            Example at 500 sq ft:{' '}
            {formatCurrency(
              (dollarsToCents(item.minimumInput) ?? 0) +
                Math.round(500 * (perSqftDollarsToCents(item.perSqftInput) ?? 0))
            )}
            {(perSqftDollarsToCents(item.perSqftInput) ?? 0) > 0 && (
              <Text style={styles.previewDetail}>
                {' '}
                ({formatCurrency(dollarsToCents(item.minimumInput) ?? 0)} + 500 ×{' '}
                {formatCurrencyDetailed(perSqftDollarsToCents(item.perSqftInput) ?? 0)}/sq ft)
              </Text>
            )}
          </Text>

          <Pressable
            style={[sharedStyles.button, item.saving && styles.disabled]}
            onPress={() => saveService(item)}
            disabled={item.saving}
          >
            <Text style={sharedStyles.buttonText}>
              {item.saving ? 'Saving...' : 'Save Pricing'}
            </Text>
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.md,
    flexGrow: 1,
  },
  header: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  description: {
    marginBottom: spacing.sm,
  },
  preview: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  previewDetail: {
    fontSize: 12,
    color: colors.textMuted,
  },
  disabled: {
    opacity: 0.6,
  },
});
