import { useEffect, useState } from 'react';
import { api } from '../api';
import { IngestDocumentForm } from './IngestDocumentForm';
import { IssuesList } from './IssuesList';
import { ReadinessReportPanel } from './ReadinessReportPanel';
import { AuditLogTimeline } from './AuditLogTimeline';

export function ShipmentDetail({ shipmentId, onBack }: { shipmentId: string; onBack: () => void }) {
  const [shipment, setShipment] = useState<any | null>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [report, setReport] = useState<any | null>(null);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  async function refresh() {
    try {
      // Note: the readiness report is intentionally NOT fetched here. GET
      // .../readiness-report logs a READINESS_REPORT_GENERATED audit event on every
      // call (by design), so auto-loading it on every refresh would spam the audit
      // log; it's only fetched from the explicit "Run validation" action below.
      const [shipmentData, issuesData, auditLogData] = await Promise.all([
        api.getShipment(shipmentId),
        api.getIssues(shipmentId),
        api.getAuditLog(shipmentId),
      ]);
      setShipment(shipmentData);
      setIssues(issuesData);
      setAuditLog(auditLogData);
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
      const updatedIssues = await api.validate(shipmentId);
      setIssues(updatedIssues);
      const updatedReport = await api.getReadinessReport(shipmentId);
      setReport(updatedReport);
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

      <h3>Validation issues</h3>
      <IssuesList issues={issues} />

      {report && (
        <>
          <h3>Readiness report</h3>
          <ReadinessReportPanel report={report} />
        </>
      )}

      <h3>Audit log</h3>
      <AuditLogTimeline entries={auditLog} />
    </div>
  );
}
