import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import type { Client, Service } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function ScheduleJobScreen() {
  const { clientId } = useLocalSearchParams<{ clientId: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!clientId) return;

    const [clientRes, servicesRes] = await Promise.all([
      supabase.from('clients').select('*').eq('id', clientId).single(),
      supabase.from('services').select('*').order('name'),
    ]);

    if (clientRes.data) {
      setClient(clientRes.data);
      setAddress(clientRes.data.address);
    }
    if (servicesRes.data) setServices(servicesRes.data);
    setLoading(false);
  }, [clientId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!client || !date || selectedServices.length === 0) {
      Alert.alert(
        'Missing fields',
        'Please select a date and at least one service.'
      );
      return;
    }

    const scheduledAt = new Date(`${date}T${time}:00`).toISOString();

    setSaving(true);
    const { data, error } = await supabase
      .from('jobs')
      .insert({
        client_id: client.id,
        scheduled_at: scheduledAt,
        service_ids: selectedServices,
        address: address.trim() || client.address,
        latitude: client.latitude,
        longitude: client.longitude,
        notes: notes.trim() || null,
        status: 'scheduled',
      })
      .select()
      .single();

    setSaving(false);

    if (error || !data) {
      Alert.alert('Error', error?.message ?? 'Failed to schedule job');
      return;
    }

    await supabase
      .from('clients')
      .update({ status: 'active' })
      .eq('id', client.id);

    router.replace(`/job/${data.id}`);
  };

  if (loading || !client) {
    return <LoadingState />;
  }

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
      <Text style={sharedStyles.subtitle}>Schedule for {client.name}</Text>

      <Text style={sharedStyles.label}>Date (YYYY-MM-DD) *</Text>
      <TextInput
        style={sharedStyles.input}
        value={date}
        onChangeText={setDate}
        placeholder="2026-06-25"
      />

      <Text style={sharedStyles.label}>Time (HH:MM) *</Text>
      <TextInput
        style={sharedStyles.input}
        value={time}
        onChangeText={setTime}
        placeholder="09:00"
      />

      <Text style={sharedStyles.label}>Service Address</Text>
      <TextInput style={sharedStyles.input} value={address} onChangeText={setAddress} />

      <Text style={sharedStyles.label}>Services *</Text>
      <View style={styles.services}>
        {services.map((service) => {
          const selected = selectedServices.includes(service.id);
          return (
            <Pressable
              key={service.id}
              style={[styles.serviceChip, selected && styles.serviceChipSelected]}
              onPress={() => toggleService(service.id)}
            >
              <Text
                style={[
                  styles.serviceChipText,
                  selected && styles.serviceChipTextSelected,
                ]}
              >
                {service.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={sharedStyles.label}>Notes</Text>
      <TextInput
        style={[sharedStyles.input, styles.notes]}
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      <Pressable
        style={[sharedStyles.button, saving && styles.disabled]}
        onPress={handleSubmit}
        disabled={saving}
      >
        <Text style={sharedStyles.buttonText}>
          {saving ? 'Scheduling...' : 'Schedule Job'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
  },
  services: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  serviceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  serviceChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  serviceChipText: {
    fontSize: 14,
    color: colors.text,
  },
  serviceChipTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  notes: {
    minHeight: 80,
  },
  disabled: {
    opacity: 0.6,
  },
});
