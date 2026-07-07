export function ShipmentList({
  shipments,
  onSelect,
}: {
  shipments: any[];
  onSelect: (id: string) => void;
}) {
  if (shipments.length === 0) return <p>No shipments yet.</p>;
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16 }}>
      <thead>
        <tr>
          <th style={{ textAlign: 'left' }}>Reference</th>
          <th style={{ textAlign: 'left' }}>Status</th>
          <th style={{ textAlign: 'left' }}>Exporter</th>
          <th style={{ textAlign: 'left' }}>Importer</th>
        </tr>
      </thead>
      <tbody>
        {shipments.map((s) => (
          <tr key={s.id} onClick={() => onSelect(s.id)} style={{ cursor: 'pointer' }}>
            <td>{s.shipmentReference}</td>
            <td>{s.status}</td>
            <td>{s.exporter ?? '—'}</td>
            <td>{s.importer ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
