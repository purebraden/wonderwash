import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { reverseGeocode } from '@/lib/geocoding';
import { supabase } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function AddPropertyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    latitude?: string;
    longitude?: string;
    address?: string;
  }>();

  const latitude = params.latitude ? Number.parseFloat(params.latitude) : null;
  const longitude = params.longitude ? Number.parseFloat(params.longitude) : null;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState(params.address ?? '');
  const [notes, setNotes] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (address || latitude == null || longitude == null) return;

    setLoadingAddress(true);
    reverseGeocode(latitude, longitude)
      .then((result) => {
        if (result) setAddress(result);
      })
      .finally(() => setLoadingAddress(false));
  }, [address, latitude, longitude]);

  const handleSubmit = async () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Missing fields', 'Name, phone, and address are required.');
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        latitude,
        longitude,
        notes: notes.trim() || null,
        status: 'lead',
      })
      .select()
      .single();

    setSaving(false);

    if (error || !data) {
      Alert.alert('Error', error?.message ?? 'Failed to create lead');
      return;
    }

    router.replace('/(tabs)/map');
    router.push(`/client/${data.id}`);
  };

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
      <Text style={styles.hint}>
        Drop a lead on the map — great for door hangers, drive-bys, or neighborhoods you are
        working in.
      </Text>

      {latitude != null && longitude != null ? (
        <Text style={styles.coords}>
          Pin: {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </Text>
      ) : null}

      <Text style={sharedStyles.label}>Name *</Text>
      <TextInput style={sharedStyles.input} value={name} onChangeText={setName} />

      <Text style={sharedStyles.label}>Phone *</Text>
      <TextInput
        style={sharedStyles.input}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <Text style={sharedStyles.label}>Email</Text>
      <TextInput
        style={sharedStyles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Text style={sharedStyles.label}>Address *</Text>
      {loadingAddress ? (
        <View style={styles.addressLoading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.addressLoadingText}>Looking up address...</Text>
        </View>
      ) : null}
      <TextInput style={sharedStyles.input} value={address} onChangeText={setAddress} />

      <Text style={sharedStyles.label}>Notes</Text>
      <TextInput
        style={[sharedStyles.input, styles.notes]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Interested in driveway wash, saw us on the street..."
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      <Pressable
        style={[sharedStyles.button, saving && styles.disabled]}
        onPress={handleSubmit}
        disabled={saving}
      >
        <Text style={sharedStyles.buttonText}>
          {saving ? 'Saving...' : 'Save Lead on Map'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
  },
  hint: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  coords: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  notes: {
    minHeight: 100,
  },
  addressLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  addressLoadingText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  disabled: {
    opacity: 0.6,
  },
});
