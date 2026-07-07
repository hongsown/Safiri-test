export function ReadinessReportPanel({ report }: { report: any }) {
  return (
    <div>
      <p>
        Status: <strong>{report.status}</strong> — Issues: {report.issueCount} — Human review required:{' '}
        <strong>{report.humanReviewRequired ? 'Yes' : 'No'}</strong>
      </p>
      <h4>Critical blockers ({report.criticalBlockers.length})</h4>
      <ul>
        {report.criticalBlockers.map((i: any) => (
          <li key={i.id}>{i.issueType}: {i.explanation}</li>
        ))}
      </ul>
      <h4>Warnings ({report.warnings.length})</h4>
      <ul>
        {report.warnings.map((i: any) => (
          <li key={i.id}>{i.issueType}: {i.explanation}</li>
        ))}
      </ul>
      <h4>Suggested next actions</h4>
      <ul>
        {report.suggestedNextActions.map((action: string, idx: number) => (
          <li key={idx}>{action}</li>
        ))}
      </ul>
    </div>
  );
}
