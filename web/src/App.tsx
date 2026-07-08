import { useEffect, useState } from 'react';
import { api } from './api';
import { ShipmentList } from './components/ShipmentList';
import { NewShipmentForm } from './components/NewShipmentForm';
import { ShipmentDetail } from './components/ShipmentDetail';

export default function App() {
  const [shipments, setShipments] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      setShipments(await api.listShipments());
      setError(null);
    } catch (err: any) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 960, margin: '0 auto', padding: 24 }}>
      <h1>Shipment Compliance Dashboard</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {selectedId ? (
        <ShipmentDetail shipmentId={selectedId} onBack={() => setSelectedId(null)} />
      ) : (
        <>
          <NewShipmentForm onCreated={refresh} />
          <ShipmentList shipments={shipments} onSelect={setSelectedId} />
        </>
      )}
    </div>
  );
}
