import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import type { MapPin } from '@powerwash/shared';
import { PropertySheet } from '@/components/PropertySheet';
import { useMapPins } from '@/hooks/useMapPins';
import { STAFFORD_REGION } from '@/lib/geocoding';
import { colors, spacing } from '@/lib/theme';

function pinColor(pin: MapPin): 'red' | 'green' | 'purple' | 'gray' | 'orange' {
  if (pin.type === 'quote') return 'orange';
  if (pin.type === 'job') return 'purple';
  if (pin.status === 'completed') return 'gray';
  if (pin.status === 'lead') return 'red';
  return 'green';
}

function countPins(pins: MapPin[], type: MapPin['type'], status?: string): number {
  return pins.filter((pin) => pin.type === type && (status == null || pin.status === status)).length;
}

export default function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const { pins, loading, error, refresh } = useMapPins();
  const [selectedPin, setSelectedPin] = useState<MapPin | null>(null);
  const [userRegion, setUserRegion] = useState<Region | null>(null);
  const jobCount = useMemo(() => countPins(pins, 'job'), [pins]);
  const leadCount = useMemo(
    () =>
      countPins(pins, 'quote') +
      pins.filter((pin) => pin.type === 'client' && pin.status === 'lead').length,
    [pins],
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const region: Region = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      setUserRegion(region);
      mapRef.current?.animateToRegion(region, 600);
    })();
  }, []);

  const initialRegion = useMemo<Region>(
    () =>
      userRegion ?? {
        latitude: STAFFORD_REGION.latitude,
        longitude: STAFFORD_REGION.longitude,
        latitudeDelta: STAFFORD_REGION.latitudeDelta,
        longitudeDelta: STAFFORD_REGION.longitudeDelta,
      },
    [userRegion],
  );

  const centerOnUser = async () => {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const result = await Location.requestForegroundPermissionsAsync();
      if (result.status !== 'granted') {
        Alert.alert('Location', 'Enable location to center the map on you.');
        return;
      }
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const region: Region = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      latitudeDelta: 0.03,
      longitudeDelta: 0.03,
    };
    mapRef.current?.animateToRegion(region, 500);
  };

  const handleLongPress = async (event: {
    nativeEvent: { coordinate: { latitude: number; longitude: number } };
  }) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    router.push({
      pathname: '/map/add-property',
      params: {
        latitude: String(latitude),
        longitude: String(longitude),
      },
    });
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton={false}
        onLongPress={handleLongPress}
      >
        {pins.map((pin) => (
          <Marker
            key={pin.id}
            coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
            title={pin.title}
            description={pin.address}
            pinColor={pinColor(pin)}
            onPress={() => setSelectedPin(pin)}
          />
        ))}
      </MapView>

      <View style={styles.overlay}>
        <View style={styles.greetingCard}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.greetingSub}>
            {pins.length} propert{pins.length === 1 ? 'y' : 'ies'} on your map
          </Text>
        </View>

        <View style={styles.legend}>
          <LegendDot color={colors.warning} label="Leads" />
          <LegendDot color={colors.primary} label="Clients" />
          <LegendDot color={colors.accent} label="Jobs" />
        </View>

        {loading ? (
          <View style={styles.loadingBadge}>
            <ActivityIndicator color={colors.primary} size="small" />
            <Text style={styles.loadingText}>Loading properties...</Text>
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>

      <View style={styles.routePanel}>
        <Pressable
          style={styles.routeCard}
          onPress={() => router.push('/map/route?mode=jobs' as Href)}
        >
          <Text style={styles.routeEmoji}>🚐</Text>
          <View style={styles.routeCardBody}>
            <Text style={styles.routeTitle}>Route My Jobs</Text>
            <Text style={styles.routeSub}>
              {jobCount > 0 ? `${jobCount} scheduled` : "See today's schedule"}
            </Text>
          </View>
          <Text style={styles.routeChevron}>›</Text>
        </Pressable>

        <Pressable
          style={styles.routeCard}
          onPress={() => router.push('/map/route?mode=leads' as Href)}
        >
          <Text style={styles.routeEmoji}>👋</Text>
          <View style={styles.routeCardBody}>
            <Text style={styles.routeTitle}>Lead Route</Text>
            <Text style={styles.routeSub}>
              {leadCount > 0 ? `${leadCount} to visit` : 'Plan door-to-door'}
            </Text>
          </View>
          <Text style={styles.routeChevron}>›</Text>
        </Pressable>
      </View>

      <Pressable style={styles.locationButton} onPress={centerOnUser}>
        <Text style={styles.locationButtonText}>◎</Text>
      </Pressable>

      <Pressable
        style={styles.addButton}
        onPress={() =>
          router.push({
            pathname: '/map/add-property',
            params: userRegion
              ? {
                  latitude: String(userRegion.latitude),
                  longitude: String(userRegion.longitude),
                }
              : {},
          })
        }
      >
        <Text style={styles.addButtonText}>+ Lead</Text>
      </Pressable>

      <PropertySheet
        pin={selectedPin}
        visible={selectedPin != null}
        onClose={() => setSelectedPin(null)}
        onUpdated={() => {
          setSelectedPin(null);
          refresh();
        }}
      />
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    gap: spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-start',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
  loadingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-start',
  },
  loadingText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  errorText: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    color: colors.danger,
    padding: spacing.sm,
    borderRadius: 8,
    fontSize: 13,
  },
  locationButton: {
    position: 'absolute',
    right: spacing.md,
    bottom: 200,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  locationButtonText: {
    fontSize: 24,
    color: colors.primary,
  },
  addButton: {
    position: 'absolute',
    right: spacing.md,
    bottom: 148,
    backgroundColor: colors.accent,
    borderRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  greetingCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignSelf: 'flex-start',
  },
  greeting: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  greetingSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  routePanel: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    gap: spacing.sm,
  },
  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 14,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  routeEmoji: {
    fontSize: 24,
    marginRight: spacing.sm,
  },
  routeCardBody: {
    flex: 1,
  },
  routeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  routeSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  routeChevron: {
    fontSize: 24,
    color: colors.primary,
    fontWeight: '300',
  },
});
