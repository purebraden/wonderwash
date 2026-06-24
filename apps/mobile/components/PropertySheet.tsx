import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  StyleSheet,
  Linking,
  Platform,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { MapPin } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

interface PropertySheetProps {
  pin: MapPin | null;
  visible: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function PropertySheet({ pin, visible, onClose, onUpdated }: PropertySheetProps) {
  const router = useRouter();
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  if (!pin) return null;

  const openMaps = () => {
    const query = encodeURIComponent(pin.address);
    const url = Platform.select({
      ios: `maps:0,0?q=${query}`,
      android: `geo:0,0?q=${query}`,
      default: `https://www.google.com/maps/search/?api=1&query=${query}`,
    });
    if (url) Linking.openURL(url);
  };

  const saveNotes = async () => {
    if (!notes.trim()) return;
    setSaving(true);

    const table = pin.type === 'quote' ? 'quotes' : pin.type === 'client' ? 'clients' : 'jobs';
    const id = pin.quoteId ?? pin.clientId ?? pin.jobId;
    if (!id) {
      setSaving(false);
      return;
    }

    const mergedNotes = pin.notes ? `${pin.notes}\n\n${notes.trim()}` : notes.trim();
    const { error } = await supabase.from(table).update({ notes: mergedNotes }).eq('id', id);

    setSaving(false);
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }

    setNotes('');
    onUpdated();
    Alert.alert('Saved', 'Notes updated.');
  };

  const convertQuote = async () => {
    if (!pin.quoteId) return;
    setSaving(true);

    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('*')
      .eq('id', pin.quoteId)
      .single();

    if (quoteError || !quote) {
      setSaving(false);
      Alert.alert('Error', quoteError?.message ?? 'Quote not found');
      return;
    }

    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        name: quote.name,
        phone: quote.phone,
        email: quote.email,
        address: quote.address,
        latitude: quote.latitude,
        longitude: quote.longitude,
        notes: quote.notes,
        status: 'lead',
        quote_id: quote.id,
      })
      .select()
      .single();

    if (clientError || !client) {
      setSaving(false);
      Alert.alert('Error', clientError?.message ?? 'Failed to create client');
      return;
    }

    await supabase
      .from('quotes')
      .update({ status: 'converted', client_id: client.id })
      .eq('id', quote.id);

    setSaving(false);
    onUpdated();
    onClose();
    router.push(`/client/${client.id}`);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetWrap}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>{pin.title}</Text>
          <Text style={styles.subtitle}>{pin.subtitle}</Text>
          <Text style={styles.address}>{pin.address}</Text>
          {pin.notes ? <Text style={styles.existingNotes}>{pin.notes}</Text> : null}

          <Text style={sharedStyles.label}>Add note</Text>
          <TextInput
            style={[sharedStyles.input, styles.notesInput]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Door hanger, callback time, gate code..."
            multiline
            textAlignVertical="top"
          />

          <View style={styles.actions}>
            {pin.type === 'quote' && pin.quoteId ? (
              <>
                <Pressable
                  style={sharedStyles.button}
                  onPress={() => {
                    onClose();
                    router.push(`/quote/${pin.quoteId}`);
                  }}
                >
                  <Text style={sharedStyles.buttonText}>View Lead</Text>
                </Pressable>
                <Pressable
                  style={[sharedStyles.buttonSecondary, saving && styles.disabled]}
                  onPress={convertQuote}
                  disabled={saving}
                >
                  <Text style={sharedStyles.buttonSecondaryText}>Create Client</Text>
                </Pressable>
              </>
            ) : null}

            {pin.type === 'client' && pin.clientId ? (
              <>
                <Pressable
                  style={sharedStyles.button}
                  onPress={() => {
                    onClose();
                    router.push(`/client/${pin.clientId}`);
                  }}
                >
                  <Text style={sharedStyles.buttonText}>View Client</Text>
                </Pressable>
                <Pressable
                  style={sharedStyles.buttonSecondary}
                  onPress={() => {
                    onClose();
                    router.push({
                      pathname: '/job/schedule',
                      params: { clientId: pin.clientId! },
                    });
                  }}
                >
                  <Text style={sharedStyles.buttonSecondaryText}>Schedule Job</Text>
                </Pressable>
              </>
            ) : null}

            {pin.type === 'job' && pin.jobId ? (
              <Pressable
                style={sharedStyles.button}
                onPress={() => {
                  onClose();
                  router.push(`/job/${pin.jobId}`);
                }}
              >
                <Text style={sharedStyles.buttonText}>View Job</Text>
              </Pressable>
            ) : null}

            <Pressable style={sharedStyles.buttonSecondary} onPress={openMaps}>
              <Text style={sharedStyles.buttonSecondaryText}>Navigate</Text>
            </Pressable>

            {notes.trim() ? (
              <Pressable
                style={[sharedStyles.button, saving && styles.disabled]}
                onPress={saveNotes}
                disabled={saving}
              >
                <Text style={sharedStyles.buttonText}>
                  {saving ? 'Saving...' : 'Save Note'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  sheetWrap: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '80%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
  },
  address: {
    fontSize: 14,
    color: colors.text,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  existingNotes: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.md,
    fontStyle: 'italic',
  },
  notesInput: {
    minHeight: 80,
    marginBottom: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  disabled: {
    opacity: 0.6,
  },
});
