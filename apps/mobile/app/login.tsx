import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    const result = await signIn(email.trim(), password);
    if (result.error) {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.hero}>
        <Image
          source={require('@/assets/logo.png')}
          style={styles.logoImage}
          contentFit="contain"
        />
        <Text style={styles.tagline}>Owner app · Stafford, VA</Text>
      </View>
      <View style={styles.inner}>

        {!isSupabaseConfigured() && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to
              your environment or app.json extra config.
            </Text>
          </View>
        )}

        <Text style={sharedStyles.label}>Email</Text>
        <TextInput
          style={sharedStyles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholder="owner@business.com"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={sharedStyles.label}>Password</Text>
        <TextInput
          style={sharedStyles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          placeholder="Your password"
          placeholderTextColor={colors.textMuted}
        />

        {error && <Text style={sharedStyles.error}>{error}</Text>}

        <Pressable
          style={[sharedStyles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={sharedStyles.buttonText}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    backgroundColor: colors.primary,
    paddingTop: 64,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  inner: {
    flex: 1,
    padding: spacing.lg,
    marginTop: -16,
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  logoImage: {
    width: 280,
    height: 160,
    marginBottom: spacing.sm,
  },
  tagline: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  warningBox: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  warningText: {
    color: '#92400e',
    fontSize: 13,
    lineHeight: 18,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
