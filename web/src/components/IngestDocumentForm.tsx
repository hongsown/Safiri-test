import { useState } from 'react';
import { api } from '../api';

const SAMPLE_PAYLOAD = JSON.stringify(
  {
    exporter: 'BlueRiver Manufacturing Ltd',
    importer: 'Eastland Retail Group',
    invoice_number: 'INV-77821',
    invoice_value: 48250.0,
    currency: 'USD',
    goods_description: 'Industrial water pumps and spare impellers',
    hs_code: '8413.70',
    country_of_origin: 'CN',
    gross_weight_kg: 12750,
    net_weight_kg: 12100,
    number_of_packages: 42,
    container_number: 'MSCU1234567',
    bill_of_lading_number: 'BL-SHA-7788',
    packaging_type: 'wooden crates',
    ispm15_certified: null,
    arrival_date: '2026-06-20',
  },
  null,
  2,
);

export function IngestDocumentForm({ shipmentId, onIngested }: { shipmentId: string; onIngested: () => void }) {
  const [text, setText] = useState(SAMPLE_PAYLOAD);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const rawPayload = JSON.parse(text);
      await api.ingestDocument(shipmentId, rawPayload);
      onIngested();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>
      <h3>Ingest document data</h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        style={{ width: '100%', fontFamily: 'monospace' }}
      />
      <button type="submit" disabled={submitting}>Ingest document</button>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </form>
  );
}
