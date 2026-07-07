const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: '#b00020',
  HIGH: '#d9770e',
  MEDIUM: '#b8a600',
  LOW: '#4a4a4a',
};

export function IssuesList({ issues }: { issues: any[] }) {
  if (issues.length === 0) return <p>No validation issues.</p>;
  return (
    <ul style={{ listStyle: 'none', padding: 0 }}>
      {issues.map((issue) => (
        <li key={issue.id} style={{ borderLeft: `4px solid ${SEVERITY_COLORS[issue.severity]}`, padding: '4px 8px', marginBottom: 8 }}>
          <strong>{issue.severity}</strong> — {issue.issueType} ({issue.field ?? 'general'})
          <br />
          {issue.explanation}
          <br />
          <em>Suggested action: {issue.suggestedAction}</em>
        </li>
      ))}
    </ul>
  );
}
