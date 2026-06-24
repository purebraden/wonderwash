import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { brand } from '@powerwash/shared';
import { useAuth } from '@/context/AuthContext';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function SettingsScreen() {
  const { user, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: signOut,
      },
    ]);
  };

  return (
    <View style={[sharedStyles.container, styles.content]}>
      <View style={sharedStyles.card}>
        <Text style={sharedStyles.label}>Signed in as</Text>
        <Text style={sharedStyles.subtitle}>{user?.email ?? 'Unknown'}</Text>
      </View>

      <View style={sharedStyles.card}>
        <Text style={sharedStyles.label}>Business</Text>
        <Text style={sharedStyles.subtitle}>{brand.fullName}</Text>
        <Text style={[sharedStyles.body, styles.hint]}>
          {brand.tagline}
        </Text>
        <Text style={[sharedStyles.body, styles.hint]}>{brand.phone}</Text>
      </View>

      <Pressable style={[sharedStyles.buttonSecondary, styles.signOut]} onPress={handleSignOut}>
        <Text style={[sharedStyles.buttonSecondaryText, { color: colors.danger }]}>
          Sign Out
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
  },
  hint: {
    marginTop: spacing.xs,
  },
  signOut: {
    marginTop: spacing.lg,
    borderColor: colors.danger,
  },
});
