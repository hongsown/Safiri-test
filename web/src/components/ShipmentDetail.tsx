import { useEffect, useState } from 'react';
import { api } from '../api';
import { IngestDocumentForm } from './IngestDocumentForm';

export function ShipmentDetail({ shipmentId, onBack }: { shipmentId: string; onBack: () => void }) {
  const [shipment, setShipment] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  async function refresh() {
    try {
      setShipment(await api.getShipment(shipmentId));
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, [shipmentId]);

  async function runValidation() {
    setValidating(true);
    try {
      await api.validate(shipmentId);
      await refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setValidating(false);
    }
  }

  if (!shipment) return <p>Loading…</p>;

  return (
    <div>
      <button onClick={onBack}>&larr; Back to list</button>
      <h2>{shipment.shipmentReference}</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <p>Status: <strong>{shipment.status}</strong></p>
      <table>
        <tbody>
          {Object.entries(shipment)
            .filter(([key]) => !['id', 'shipmentReference', 'status'].includes(key))
            .map(([key, value]) => (
              <tr key={key}>
                <td style={{ paddingRight: 16, fontWeight: 'bold' }}>{key}</td>
                <td>{value === null ? '—' : String(value)}</td>
              </tr>
            ))}
        </tbody>
      </table>

      <button onClick={runValidation} disabled={validating} style={{ marginTop: 16 }}>
        {validating ? 'Validating…' : 'Run validation'}
      </button>

      <IngestDocumentForm shipmentId={shipmentId} onIngested={refresh} />
    </div>
  );
}
