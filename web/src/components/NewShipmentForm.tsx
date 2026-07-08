import { useState } from 'react';
import { api } from '../api';

export function NewShipmentForm({ onCreated }: { onCreated: () => void }) {
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createShipment({ shipmentReference: reference });
      setReference('');
      onCreated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ margin: '16px 0' }}>
      <input
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Shipment reference (e.g. SAF-IMP-2026-0007)"
        required
        style={{ width: 320, marginRight: 8 }}
      />
      <button type="submit" disabled={submitting}>Create shipment</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  );
}
