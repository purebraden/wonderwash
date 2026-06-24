'use client';

import { useEffect, useMemo, useState, FormEvent } from 'react';
import Image from 'next/image';
import type { Service } from '@powerwash/shared';
import {
  brand,
  STORAGE_BUCKETS,
  calculateQuoteEstimateBreakdown,
  formatCurrency,
  formatCurrencyDetailed,
  MULTI_SERVICE_DISCOUNT_CENTS,
  MULTI_SERVICE_DISCOUNT_MIN_SERVICES,
} from '@powerwash/shared';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import styles from './page.module.css';

export default function QuotePage() {
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [squareFeet, setSquareFeet] = useState('');
  const [notes, setNotes] = useState('');
  const [preferredTimeframe, setPreferredTimeframe] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedEstimate, setSubmittedEstimate] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('services')
      .select('*')
      .order('name')
      .then(({ data }) => {
        if (data) setServices(data as Service[]);
      });
  }, []);

  const sqftNumber = Number.parseInt(squareFeet, 10) || 0;

  const estimate = useMemo(() => {
    if (selectedServices.length === 0) {
      return { subtotalCents: 0, discountCents: 0, totalCents: 0 };
    }
    return calculateQuoteEstimateBreakdown(services, selectedServices, sqftNumber);
  }, [services, selectedServices, sqftNumber]);

  const { subtotalCents, discountCents, totalCents: estimatedCents } = estimate;

  const estimateBreakdown = useMemo(() => {
    return services
      .filter((service) => selectedServices.includes(service.id))
      .map((service) => ({
        id: service.id,
        name: service.name,
        amount: service.minimum_price_cents + Math.round(sqftNumber * service.price_per_sqft_cents),
        minimum: service.minimum_price_cents,
        perSqft: service.price_per_sqft_cents,
      }));
  }, [services, selectedServices, sqftNumber]);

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
      square_feet: sqftNumber > 0 ? sqftNumber : null,
      estimated_price_cents: estimatedCents > 0 ? estimatedCents : null,
      status: 'pending',
    });

    setLoading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setSubmittedEstimate(estimatedCents);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <main className={styles.page}>
        <div className={`${styles.card} ${styles.successCard}`}>
          <div className={styles.successIcon}>✓</div>
          <h1>Quote Request Received!</h1>
          <p>
            Thank you, {name}! We&apos;ll review your request and contact you within
            24 hours at {phone} or {email}.
          </p>
          {submittedEstimate != null && submittedEstimate > 0 && (
            <p className={styles.estimateHighlight}>
              Your estimated starting price: <strong>{formatCurrency(submittedEstimate)}</strong>
            </p>
          )}
          <p className={styles.contactNote}>
            Final pricing may vary after an on-site review. Questions? Call {brand.phone} or email{' '}
            {brand.email}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <Image
          src="/ww-logo.png"
          alt={brand.fullName}
          width={500}
          height={286}
          className={styles.logo}
          priority
        />
        <p className={styles.heroText}>{brand.quoteTagline}</p>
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
          <p className={styles.hint}>
            Book {MULTI_SERVICE_DISCOUNT_MIN_SERVICES} or more services and save{' '}
            {formatCurrency(MULTI_SERVICE_DISCOUNT_CENTS)} on your estimate.
          </p>
        </div>

        <div className={styles.field}>
          <label htmlFor="squareFeet">Approximate Square Footage</label>
          <input
            id="squareFeet"
            type="number"
            min="0"
            step="1"
            value={squareFeet}
            onChange={(e) => setSquareFeet(e.target.value)}
            placeholder="e.g. 500"
          />
          <p className={styles.hint}>
            Enter the total square footage for areas being cleaned. Each service starts at
            its minimum price plus any per-square-foot rate.
          </p>
        </div>

        {selectedServices.length > 0 && (
          <div className={styles.estimateBox}>
            <div className={styles.estimateHeader}>
              <span>Estimated Price</span>
              <strong>{formatCurrency(estimatedCents)}</strong>
            </div>
            <ul className={styles.estimateList}>
              {estimateBreakdown.map((line) => (
                <li key={line.id}>
                  <span>{line.name}</span>
                  <span>
                    {formatCurrency(line.amount)}
                    {line.perSqft > 0 && sqftNumber > 0 && (
                      <small>
                        {' '}
                        ({formatCurrency(line.minimum)} + {sqftNumber} sq ft ×{' '}
                        {formatCurrencyDetailed(line.perSqft)}/sq ft)
                      </small>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {discountCents > 0 ? (
              <>
                <div className={styles.estimateSubtotal}>
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotalCents)}</span>
                </div>
                <div className={styles.estimateDiscount}>
                  <span>Multi-service savings (2+ services)</span>
                  <span>−{formatCurrency(discountCents)}</span>
                </div>
              </>
            ) : null}
            <p className={styles.estimateDisclaimer}>
              This is an estimate. Final pricing is confirmed after review.
            </p>
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor="notes">Additional Details</label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="e.g. Two-story home, green algae on north siding, side gate access."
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
          {loading ? 'Submitting...' : 'Request Appointment'}
        </button>
      </form>

      <footer className={styles.footer}>
        <p>{brand.fullName} · Stafford, VA</p>
        <p>
          <a href={`tel:${brand.phone.replace(/\D/g, '')}`}>{brand.phone}</a>
          {' · '}
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
        </p>
        <p className={styles.ownerLink}>
          <a href="/admin/login">Owner sign in</a>
        </p>
      </footer>
    </main>
  );
}
