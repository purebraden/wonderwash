import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import type { RouteMode, RouteStop } from '@powerwash/shared';
import { EmptyState, LoadingState } from '@/components/ui';
import {
  formatStopMeta,
  getRouteSubtitle,
  getRouteTitle,
  useRouteStops,
} from '@/hooks/useRouteStops';
import {
  estimateRouteMiles,
  formatRouteDistance,
  openFullRoute,
  openStopNavigation,
  orderByNearestNeighbor,
} from '@/lib/routing';
import { colors, spacing } from '@/lib/theme';

export default function RouteScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: RouteMode = params.mode === 'leads' ? 'leads' : 'jobs';

  const { stops, loading, error, refresh } = useRouteStops(mode);
  const [orderedStops, setOrderedStops] = useState<RouteStop[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [optimizing, setOptimizing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    setOrderedStops(stops);
    setCurrentIndex(0);
    setCompletedIds(new Set());
  }, [stops]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    })();
  }, []);

  const activeStops = useMemo(
    () => orderedStops.filter((stop) => !completedIds.has(stop.id)),
    [orderedStops, completedIds],
  );

  const currentStop = activeStops[currentIndex] ?? null;
  const progress = orderedStops.length
    ? completedIds.size / orderedStops.length
    : 0;

  const routeMiles = useMemo(
    () => estimateRouteMiles(activeStops, userLocation ?? undefined),
    [activeStops, userLocation],
  );

  const polylineCoords = useMemo(() => {
    const coords = activeStops.map((stop) => ({
      latitude: stop.latitude,
      longitude: stop.longitude,
    }));
    if (userLocation && coords.length > 0) {
      return [userLocation, ...coords];
    }
    return coords;
  }, [activeStops, userLocation]);

  const fitRoute = useCallback(() => {
    if (activeStops.length === 0) return;
    mapRef.current?.fitToCoordinates(
      activeStops.map((stop) => ({
        latitude: stop.latitude,
        longitude: stop.longitude,
      })),
      {
        edgePadding: { top: 80, right: 40, bottom: 280, left: 40 },
        animated: true,
      },
    );
  }, [activeStops]);

  useEffect(() => {
    if (!loading && activeStops.length > 0) {
      fitRoute();
    }
  }, [loading, activeStops, fitRoute]);

  const optimizeRoute = async () => {
    if (activeStops.length < 2) return;

    setOptimizing(true);
    let origin = userLocation;

    if (!origin) {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        origin = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };
        setUserLocation(origin);
      }
    }

    if (!origin) {
      Alert.alert('Location needed', 'Enable location to optimize your driving route.');
      setOptimizing(false);
      return;
    }

    const completed = orderedStops.filter((stop) => completedIds.has(stop.id));
    const optimized = orderByNearestNeighbor(activeStops, origin);
    setOrderedStops([...completed, ...optimized]);
    setCurrentIndex(0);
    setOptimizing(false);
  };

  const markDone = () => {
    if (!currentStop) return;

    const nextCompleted = new Set(completedIds);
    nextCompleted.add(currentStop.id);
    setCompletedIds(nextCompleted);

    if (nextCompleted.size === orderedStops.length) {
      setCurrentIndex(0);
      Alert.alert('Route complete!', 'Nice work — you finished every stop.');
      return;
    }

    setCurrentIndex((index) => Math.min(index, activeStops.length - 2));
  };

  const openDetails = (stop: RouteStop) => {
    if (stop.jobId) router.push(`/job/${stop.jobId}`);
    else if (stop.quoteId) router.push(`/quote/${stop.quoteId}`);
    else if (stop.clientId) router.push(`/client/${stop.clientId}`);
  };

  if (loading) {
    return <LoadingState message="Building your route..." />;
  }

  return (
    <View style={styles.container}>
      <MapView ref={mapRef} style={styles.map} showsUserLocation>
        {polylineCoords.length > 1 ? (
          <Polyline
            coordinates={polylineCoords}
            strokeColor={colors.primary}
            strokeWidth={4}
          />
        ) : null}

        {activeStops.map((stop, index) => (
          <Marker
            key={stop.id}
            coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
            title={`${index + 1}. ${stop.title}`}
            description={stop.address}
            pinColor={index === currentIndex ? 'purple' : stop.type === 'job' ? 'green' : 'orange'}
            onPress={() => setCurrentIndex(index)}
          />
        ))}
      </MapView>

      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <View style={styles.sheetHeaderText}>
            <Text style={styles.title}>{getRouteTitle(mode)}</Text>
            <Text style={styles.subtitle}>{getRouteSubtitle(mode, orderedStops.length)}</Text>
          </View>
          {orderedStops.length > 0 ? (
            <Text style={styles.distance}>{formatRouteDistance(routeMiles)}</Text>
          ) : null}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {orderedStops.length > 0 ? (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        ) : null}

        {currentStop ? (
          <View style={styles.currentCard}>
            <Text style={styles.stopLabel}>
              Stop {completedIds.size + 1} of {orderedStops.length}
            </Text>
            <Text style={styles.stopTitle}>{currentStop.title}</Text>
            <Text style={styles.stopMeta}>{formatStopMeta(currentStop)}</Text>
            <Text style={styles.stopAddress}>{currentStop.address}</Text>

            <View style={styles.currentActions}>
              <Pressable
                style={styles.primaryAction}
                onPress={() => openStopNavigation(currentStop)}
              >
                <Text style={styles.primaryActionText}>Navigate</Text>
              </Pressable>
              <Pressable style={styles.secondaryAction} onPress={markDone}>
                <Text style={styles.secondaryActionText}>Done</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <EmptyState
            message={
              mode === 'jobs'
                ? 'No jobs on the calendar for today.'
                : 'No open leads to visit right now.'
            }
          />
        )}

        {orderedStops.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.toolbar}>
            {mode === 'leads' && activeStops.length > 1 ? (
              <Pressable
                style={[styles.toolChip, optimizing && styles.toolChipDisabled]}
                onPress={optimizeRoute}
                disabled={optimizing}
              >
                {optimizing ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.toolChipText}>Optimize drive order</Text>
                )}
              </Pressable>
            ) : null}
            {activeStops.length > 0 ? (
              <Pressable
                style={styles.toolChip}
                onPress={() => openFullRoute(activeStops, userLocation ?? undefined)}
              >
                <Text style={styles.toolChipText}>Open in Google Maps</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.toolChip} onPress={fitRoute}>
              <Text style={styles.toolChipText}>Fit map</Text>
            </Pressable>
          </ScrollView>
        ) : null}

        {orderedStops.length > 0 ? (
          <ScrollView style={styles.stopList} contentContainerStyle={styles.stopListContent}>
            {orderedStops.map((stop, index) => {
              const done = completedIds.has(stop.id);
              const active = !done && stop.id === currentStop?.id;
              return (
                <Pressable
                  key={stop.id}
                  style={[styles.stopRow, active && styles.stopRowActive, done && styles.stopRowDone]}
                  onPress={() => {
                    if (!done) {
                      const activeIndex = activeStops.findIndex((item) => item.id === stop.id);
                      if (activeIndex >= 0) setCurrentIndex(activeIndex);
                    }
                  }}
                >
                  <View style={[styles.stopNumber, done && styles.stopNumberDone]}>
                    <Text style={styles.stopNumberText}>{done ? '✓' : index + 1}</Text>
                  </View>
                  <View style={styles.stopRowBody}>
                    <Text style={[styles.stopRowTitle, done && styles.stopRowTitleDone]}>
                      {stop.title}
                    </Text>
                    <Text style={styles.stopRowMeta}>{formatStopMeta(stop)}</Text>
                  </View>
                  {!done ? (
                    <Pressable onPress={() => openDetails(stop)}>
                      <Text style={styles.detailsLink}>Details</Text>
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  map: {
    flex: 1,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '58%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  sheetHeaderText: {
    flex: 1,
    paddingRight: spacing.md,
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
    lineHeight: 20,
  },
  distance: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
    borderRadius: 3,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 3,
  },
  currentCard: {
    marginHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  stopLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stopTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  stopMeta: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  stopAddress: {
    fontSize: 14,
    color: colors.text,
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  currentActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  primaryAction: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryActionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryAction: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryActionText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  toolbar: {
    maxHeight: 44,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  toolChip: {
    backgroundColor: colors.background,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 36,
    justifyContent: 'center',
  },
  toolChipDisabled: {
    opacity: 0.6,
  },
  toolChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  stopList: {
    flex: 1,
  },
  stopListContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  stopRowActive: {
    backgroundColor: colors.background,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 10,
  },
  stopRowDone: {
    opacity: 0.55,
  },
  stopNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumberDone: {
    backgroundColor: colors.success,
  },
  stopNumberText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  stopRowBody: {
    flex: 1,
  },
  stopRowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  stopRowTitleDone: {
    textDecorationLine: 'line-through',
  },
  stopRowMeta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  detailsLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
});
