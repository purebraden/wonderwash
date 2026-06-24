'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Service } from '@powerwash/shared';
import {
  centsToDollarsInput,
  centsToPerSqftInput,
  dollarsToCents,
  perSqftDollarsToCents,
  formatCurrency,
  formatCurrencyDetailed,
} from '@powerwash/shared';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import styles from '../admin.module.css';

interface EditableService extends Service {
  minimumInput: string;
  perSqftInput: string;
  saving: boolean;
}

export default function AdminPricingPage() {
  const router = useRouter();
  const { session, loading, signOut, user } = useAuth();
  const [services, setServices] = useState<EditableService[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [flash, setFlash] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadServices = useCallback(async () => {
    const { data, error } = await supabase.from('services').select('*').order('name');

    if (error) {
      setFlash({ type: 'error', text: error.message });
      setLoadingServices(false);
      return;
    }

    setServices(
      ((data ?? []) as Service[]).map((service) => ({
        ...service,
        minimumInput: centsToDollarsInput(service.minimum_price_cents ?? 0),
        perSqftInput: centsToPerSqftInput(service.price_per_sqft_cents ?? 0),
        saving: false,
      }))
    );
    setLoadingServices(false);
  }, []);

  useEffect(() => {
    if (!loading && !session) {
      router.replace('/admin/login');
    }
  }, [loading, session, router]);

  useEffect(() => {
    if (session) {
      setLoadingServices(true);
      loadServices();
    }
  }, [session, loadServices]);

  const updateField = (id: string, field: 'minimumInput' | 'perSqftInput', value: string) => {
    setServices((prev) =>
      prev.map((service) =>
        service.id === id ? { ...service, [field]: value } : service
      )
    );
  };

  const saveService = async (service: EditableService) => {
    const minimumCents = dollarsToCents(service.minimumInput);
    const perSqftCents = perSqftDollarsToCents(service.perSqftInput);

    if (minimumCents == null || perSqftCents == null) {
      setFlash({
        type: 'error',
        text: 'Enter valid dollar amounts (e.g. 250 and 0.20).',
      });
      return;
    }

    setServices((prev) =>
      prev.map((item) => (item.id === service.id ? { ...item, saving: true } : item))
    );
    setFlash(null);

    const { error } = await supabase
      .from('services')
      .update({
        minimum_price_cents: minimumCents,
        price_per_sqft_cents: perSqftCents,
      })
      .eq('id', service.id);

    if (error) {
      setFlash({ type: 'error', text: error.message });
    } else {
      setFlash({ type: 'success', text: `${service.name} pricing saved.` });
    }

    setServices((prev) =>
      prev.map((item) =>
        item.id === service.id
          ? {
              ...item,
              minimum_price_cents: minimumCents,
              price_per_sqft_cents: perSqftCents,
              saving: false,
            }
          : item
      )
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/admin/login');
  };

  if (loading || !session) {
    return <div className={styles.loading}>Loading...</div>;
  }

  return (
    <main className={styles.adminPage}>
      <header className={styles.adminHeader}>
        <span className={styles.adminHeaderTitle}>Wonder Wash Owner</span>
        <div className={styles.adminHeaderActions}>
          <Link href="/">Quote page</Link>
          <span>{user?.email}</span>
          <button type="button" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className={styles.adminContent}>
        <div className={styles.adminIntro}>
          <h1>Service Pricing</h1>
          <p>
            Set a minimum price and optional per-square-foot rate for each service. Customer
            quote estimates use: minimum + (sq ft × per-sqft rate).
          </p>
        </div>

        {flash && (
          <div
            className={`${styles.message} ${
              flash.type === 'success' ? styles.messageSuccess : styles.messageError
            }`}
          >
            {flash.text}
          </div>
        )}

        {loadingServices ? (
          <div className={styles.loading}>Loading services...</div>
        ) : services.length === 0 ? (
          <p className={styles.loading}>No services found. Run the Supabase pricing migration.</p>
        ) : (
          services.map((service) => {
            const minimumCents = dollarsToCents(service.minimumInput) ?? 0;
            const perSqftCents = perSqftDollarsToCents(service.perSqftInput) ?? 0;
            const exampleTotal = minimumCents + Math.round(500 * perSqftCents);

            return (
              <article key={service.id} className={styles.serviceCard}>
                <h2>{service.name}</h2>
                {service.description && (
                  <p className={styles.serviceDescription}>{service.description}</p>
                )}

                <div className={styles.field}>
                  <label htmlFor={`min-${service.id}`}>Minimum Price ($)</label>
                  <input
                    id={`min-${service.id}`}
                    type="text"
                    inputMode="decimal"
                    value={service.minimumInput}
                    onChange={(e) => updateField(service.id, 'minimumInput', e.target.value)}
                    placeholder="250"
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor={`sqft-${service.id}`}>Per Square Foot ($)</label>
                  <input
                    id={`sqft-${service.id}`}
                    type="text"
                    inputMode="decimal"
                    value={service.perSqftInput}
                    onChange={(e) => updateField(service.id, 'perSqftInput', e.target.value)}
                    placeholder="0.20"
                  />
                </div>

                <p className={styles.preview}>
                  Example at 500 sq ft: {formatCurrency(exampleTotal)}
                  {perSqftCents > 0 && (
                    <>
                      {' '}
                      ({formatCurrency(minimumCents)} + 500 ×{' '}
                      {formatCurrencyDetailed(perSqftCents)}/sq ft)
                    </>
                  )}
                </p>

                <button
                  type="button"
                  className={styles.saveButton}
                  onClick={() => saveService(service)}
                  disabled={service.saving}
                >
                  {service.saving ? 'Saving...' : 'Save Pricing'}
                </button>
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
