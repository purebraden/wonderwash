import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  StyleSheet,
  Image,
  Modal,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useFocusEffect } from 'expo-router';
import type { Job, Client, JobPhoto, Service, JobStatus } from '@powerwash/shared';
import { JOB_STATUS_LABELS, STORAGE_BUCKETS } from '@powerwash/shared';
import { supabase } from '@/lib/supabase';
import { StatusBadge, LoadingState } from '@/components/ui';
import { colors, sharedStyles, spacing } from '@/lib/theme';
import { formatDateTime } from '@/lib/utils';

type JobWithClient = Job & { clients: Client | null };

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [job, setJob] = useState<JobWithClient | null>(null);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;

    const [jobRes, photosRes, servicesRes] = await Promise.all([
      supabase.from('jobs').select('*, clients(*)').eq('id', id).single(),
      supabase
        .from('job_photos')
        .select('*')
        .eq('job_id', id)
        .order('taken_at', { ascending: true }),
      supabase.from('services').select('*').order('name'),
    ]);

    if (jobRes.data) setJob(jobRes.data as JobWithClient);
    if (servicesRes.data) setServices(servicesRes.data);

    if (photosRes.data) {
      setPhotos(photosRes.data);
      const urls: Record<string, string> = {};
      for (const photo of photosRes.data) {
        const { data } = await supabase.storage
          .from(STORAGE_BUCKETS.jobPhotos)
          .createSignedUrl(photo.storage_path, 3600);
        if (data?.signedUrl) {
          urls[photo.id] = data.signedUrl;
        }
      }
      setPhotoUrls(urls);
    }

    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const serviceNames = services
    .filter((s) => job?.service_ids.includes(s.id))
    .map((s) => s.name)
    .join(', ');

  const updateStatus = async (status: JobStatus) => {
    if (!job) return;
    const { error } = await supabase.from('jobs').update({ status }).eq('id', job.id);
    if (error) {
      Alert.alert('Error', error.message);
      return;
    }
    setJob({ ...job, status });
  };

  const uploadPhoto = async (type: 'before' | 'after') => {
    if (!job) return;

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Camera access is required for job photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    const asset = result.assets[0];
    const fileName = `${job.id}/${type}-${Date.now()}.jpg`;

    const response = await fetch(asset.uri);
    const blob = await response.blob();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.jobPhotos)
      .upload(fileName, blob, { contentType: 'image/jpeg', upsert: false });

    if (uploadError) {
      Alert.alert('Upload failed', uploadError.message);
      setUploading(false);
      return;
    }

    const { error: dbError } = await supabase.from('job_photos').insert({
      job_id: job.id,
      storage_path: fileName,
      type,
      taken_at: new Date().toISOString(),
    });

    setUploading(false);

    if (dbError) {
      Alert.alert('Error', dbError.message);
      return;
    }

    loadData();
  };

  const pickFromGallery = async (type: 'before' | 'after') => {
    if (!job) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Photo library access is required.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.7,
      allowsEditing: false,
      mediaTypes: ['images'],
    });

    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    const asset = result.assets[0];
    const fileName = `${job.id}/${type}-${Date.now()}.jpg`;

    const response = await fetch(asset.uri);
    const blob = await response.blob();

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKETS.jobPhotos)
      .upload(fileName, blob, { contentType: 'image/jpeg', upsert: false });

    if (uploadError) {
      Alert.alert('Upload failed', uploadError.message);
      setUploading(false);
      return;
    }

    await supabase.from('job_photos').insert({
      job_id: job.id,
      storage_path: fileName,
      type,
      taken_at: new Date().toISOString(),
    });

    setUploading(false);
    loadData();
  };

  const beforePhotos = photos.filter((p) => p.type === 'before');
  const afterPhotos = photos.filter((p) => p.type === 'after');

  if (loading || !job) {
    return <LoadingState />;
  }

  return (
    <ScrollView style={sharedStyles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={sharedStyles.title}>{job.clients?.name ?? 'Job'}</Text>
        <StatusBadge type="job" status={job.status} />
      </View>

      <View style={sharedStyles.card}>
        <Text style={sharedStyles.body}>{job.address}</Text>
        <Text style={styles.meta}>{formatDateTime(job.scheduled_at)}</Text>
        <Text style={styles.meta}>Services: {serviceNames || 'None'}</Text>
        {job.notes && <Text style={styles.meta}>Notes: {job.notes}</Text>}
      </View>

      <View style={styles.statusSection}>
        <Text style={sharedStyles.subtitle}>Job Status</Text>
        <View style={styles.statusRow}>
          {(['scheduled', 'in_progress', 'completed', 'cancelled'] as const).map(
            (status) => (
              <Pressable
                key={status}
                style={[
                  styles.statusButton,
                  job.status === status && styles.statusButtonActive,
                ]}
                onPress={() => updateStatus(status)}
              >
                <Text
                  style={[
                    styles.statusButtonText,
                    job.status === status && styles.statusButtonTextActive,
                  ]}
                >
                  {JOB_STATUS_LABELS[status]}
                </Text>
              </Pressable>
            )
          )}
        </View>
      </View>

      <PhotoSection
        title="Before Photos"
        photos={beforePhotos}
        photoUrls={photoUrls}
        uploading={uploading}
        onCamera={() => uploadPhoto('before')}
        onGallery={() => pickFromGallery('before')}
        onView={setViewerUri}
      />

      <PhotoSection
        title="After Photos"
        photos={afterPhotos}
        photoUrls={photoUrls}
        uploading={uploading}
        onCamera={() => uploadPhoto('after')}
        onGallery={() => pickFromGallery('after')}
        onView={setViewerUri}
      />

      <Modal visible={!!viewerUri} transparent animationType="fade">
        <Pressable style={styles.modal} onPress={() => setViewerUri(null)}>
          {viewerUri && (
            <Image source={{ uri: viewerUri }} style={styles.fullImage} resizeMode="contain" />
          )}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function PhotoSection({
  title,
  photos,
  photoUrls,
  uploading,
  onCamera,
  onGallery,
  onView,
}: {
  title: string;
  photos: JobPhoto[];
  photoUrls: Record<string, string>;
  uploading: boolean;
  onCamera: () => void;
  onGallery: () => void;
  onView: (uri: string) => void;
}) {
  return (
    <View style={styles.photoSection}>
      <Text style={sharedStyles.subtitle}>{title}</Text>
      <View style={styles.photoActions}>
        <Pressable
          style={[sharedStyles.button, styles.photoButton, uploading && styles.disabled]}
          onPress={onCamera}
          disabled={uploading}
        >
          <Text style={sharedStyles.buttonText}>Take Photo</Text>
        </Pressable>
        <Pressable
          style={[sharedStyles.buttonSecondary, styles.photoButton, uploading && styles.disabled]}
          onPress={onGallery}
          disabled={uploading}
        >
          <Text style={sharedStyles.buttonSecondaryText}>From Gallery</Text>
        </Pressable>
      </View>
      <View style={styles.photoGrid}>
        {photos.map((photo) => {
          const uri = photoUrls[photo.id];
          if (!uri) return null;
          return (
            <Pressable key={photo.id} onPress={() => onView(uri)}>
              <Image source={{ uri }} style={styles.thumbnail} />
            </Pressable>
          );
        })}
        {photos.length === 0 && (
          <Text style={sharedStyles.body}>No photos yet.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  statusSection: {
    marginTop: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statusButton: {
    paddingHorizontal: 10,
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
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  statusButtonTextActive: {
    color: '#fff',
  },
  photoSection: {
    marginTop: spacing.sm,
  },
  photoActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  photoButton: {
    flex: 1,
    paddingVertical: 10,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  thumbnail: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  modal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: '100%',
    height: '80%',
  },
  disabled: {
    opacity: 0.6,
  },
});
