import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { sharedStyles, spacing } from '@/lib/theme';

export default function NewClientScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Missing fields', 'Name, phone, and address are required.');
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        notes: notes.trim() || null,
        status: 'lead',
      })
      .select()
      .single();

    setLoading(false);

    if (error || !data) {
      Alert.alert('Error', error?.message ?? 'Failed to create client');
      return;
    }

    router.replace(`/client/${data.id}`);
  };

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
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
      <TextInput style={sharedStyles.input} value={address} onChangeText={setAddress} />

      <Text style={sharedStyles.label}>Notes</Text>
      <TextInput
        style={[sharedStyles.input, styles.notes]}
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      <Pressable
        style={[sharedStyles.button, loading && styles.disabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={sharedStyles.buttonText}>
          {loading ? 'Saving...' : 'Save Client'}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
  },
  notes: {
    minHeight: 100,
  },
  disabled: {
    opacity: 0.6,
  },
});
