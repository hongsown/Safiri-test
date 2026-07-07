export function AuditLogTimeline({ entries }: { entries: any[] }) {
  if (entries.length === 0) return <p>No audit log entries.</p>;
  return (
    <ul>
      {entries.map((entry) => (
        <li key={entry.id}>
          <code>{new Date(entry.timestamp).toLocaleString()}</code> — <strong>{entry.action}</strong> by {entry.actor}
          {entry.details && <span> — {JSON.stringify(entry.details)}</span>}
        </li>
      ))}
    </ul>
  );
}
