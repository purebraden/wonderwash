'use client';

import { useEffect, useState, FormEvent } from 'react';
import type { Service } from '@powerwash/shared';
import { STORAGE_BUCKETS } from '@powerwash/shared';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import styles from './page.module.css';

export default function QuotePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [preferredTimeframe, setPreferredTimeframe] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('services')
      .select('*')
      .order('name')
      .then(({ data }) => {
        if (data) setServices(data);
      });
  }, []);

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !phone.trim() || !email.trim() || !address.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (selectedServices.length === 0) {
      setError('Please select at least one service.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setError('Service is not configured. Please contact the business directly.');
      return;
    }

    setLoading(true);

    let photoPath: string | null = null;
    if (photoFile) {
      const path = `quotes/${Date.now()}-${photoFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKETS.quotePhotos)
        .upload(path, photoFile, { contentType: photoFile.type });

      if (uploadError) {
        setError('Failed to upload photo. Please try again without a photo.');
        setLoading(false);
        return;
      }
      photoPath = path;
    }

    const fullNotes = photoPath
      ? [notes.trim(), `Reference photo: ${photoPath}`].filter(Boolean).join('\n')
      : notes.trim() || null;

    const { error: insertError } = await supabase.from('quotes').insert({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      service_ids: selectedServices,
      notes: fullNotes,
      preferred_timeframe: preferredTimeframe.trim() || null,
      status: 'pending',
    });

    setLoading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <main className={styles.page}>
        <div className={styles.card}>
          <div className={styles.successIcon}>✓</div>
          <h1>Quote Request Received!</h1>
          <p>
            Thank you, {name}! We&apos;ll review your request and contact you within
            24 hours.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>PowerWash Pro</h1>
        <p>Professional power washing services — request your free quote below.</p>
      </header>

      <form className={styles.card} onSubmit={handleSubmit}>
        {!isSupabaseConfigured() && (
          <div className={styles.warning}>
            Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to
            enable quote submissions.
          </div>
        )}

        <h2>Request a Quote</h2>

        <div className={styles.field}>
          <label htmlFor="name">Full Name *</label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="John Smith"
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="phone">Phone *</label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="(555) 123-4567"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="email">Email *</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="john@email.com"
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="address">Service Address *</label>
          <input
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
            placeholder="123 Main St, City, State"
          />
        </div>

        <div className={styles.field}>
          <label>Services Needed *</label>
          <div className={styles.chips}>
            {services.map((service) => {
              const selected = selectedServices.includes(service.id);
              return (
                <button
                  key={service.id}
                  type="button"
                  className={`${styles.chip} ${selected ? styles.chipSelected : ''}`}
                  onClick={() => toggleService(service.id)}
                >
                  {service.name}
                </button>
              );
            })}
          </div>
          {services.length === 0 && (
            <p className={styles.hint}>Loading services...</p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor="notes">Description / Approximate Size</label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="e.g. Two-car driveway, ~400 sq ft. House siding on two-story home."
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="timeframe">Preferred Timeframe</label>
          <input
            id="timeframe"
            value={preferredTimeframe}
            onChange={(e) => setPreferredTimeframe(e.target.value)}
            placeholder="e.g. Next week, weekends only"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="photo">Reference Photo (optional)</label>
          <input
            id="photo"
            type="file"
            accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
          />
          <p className={styles.hint}>
            A photo of the area helps us provide a more accurate estimate.
          </p>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <button type="submit" className={styles.submit} disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Quote Request'}
        </button>
      </form>
    </main>
  );
}
