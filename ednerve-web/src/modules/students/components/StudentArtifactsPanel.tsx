import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { studentService } from "../../../shared/services/student-service";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { Badge, Button } from "../../../shared/ui";

export default function StudentArtifactsPanel({
  studentId,
  canViewDocuments,
  canEditDocuments,
  canDownloadDocuments,
  canViewCertificates,
  canEditCertificates,
  canDownloadCertificates,
  canAudit,
}: {
  studentId: number;
  canViewDocuments: boolean;
  canEditDocuments: boolean;
  canDownloadDocuments: boolean;
  canViewCertificates: boolean;
  canEditCertificates: boolean;
  canDownloadCertificates: boolean;
  canAudit: boolean;
}) {
  const client = useQueryClient();
  const [documentType, setDocumentType] = useState("other");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [certificateType, setCertificateType] = useState("bonafide");
  const [certificateTitle, setCertificateTitle] = useState("");
  const [certificatePurpose, setCertificatePurpose] = useState("");
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const documents = useQuery({
    queryKey: ["students", studentId, "documents"],
    queryFn: () => studentService.getDocuments(studentId),
    enabled: canViewDocuments,
  });
  const certificates = useQuery({
    queryKey: ["students", studentId, "certificates"],
    queryFn: () => studentService.getCertificates(studentId),
    enabled: canViewCertificates,
  });
  const audit = useQuery({
    queryKey: ["students", studentId, "audit-trail"],
    queryFn: () => studentService.getAuditTrail(studentId),
    enabled: canAudit,
  });
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: ["students", studentId, "documents"] }),
    client.invalidateQueries({ queryKey: ["students", studentId, "certificates"] }),
  ]);
  const upload = useMutation({
    mutationFn: () => studentService.uploadDocument(studentId, documentType, documentFile!),
    onSuccess: () => { setDocumentFile(null); void refresh(); toast.success("Document uploaded for verification."); },
    onError: (error) => toast.error(getApiErrorMessage(error, "Document upload failed.")),
  });
  const issue = useMutation({
    mutationFn: () => {
      const form = new FormData();
      form.append("certificate_type", certificateType);
      form.append("title", certificateTitle);
      if (certificatePurpose) form.append("purpose", certificatePurpose);
      if (certificateFile) form.append("file", certificateFile);
      return studentService.issueCertificate(studentId, form);
    },
    onSuccess: () => { setCertificateTitle(""); setCertificatePurpose(""); setCertificateFile(null); void refresh(); toast.success("Certificate issued."); },
    onError: (error) => toast.error(getApiErrorMessage(error, "Certificate issuance failed.")),
  });
  const review = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "verified" | "rejected" }) =>
      studentService.verifyDocument(studentId, id, status),
    onSuccess: () => { void refresh(); toast.success("Document review saved."); },
    onError: (error) => toast.error(getApiErrorMessage(error, "Document review failed.")),
  });
  const revoke = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      studentService.revokeCertificate(studentId, id, reason),
    onSuccess: () => { void refresh(); toast.success("Certificate revoked."); },
    onError: (error) => toast.error(getApiErrorMessage(error, "Certificate revocation failed.")),
  });
  const removeDocument = useMutation({
    mutationFn: (id: number) => studentService.deleteDocument(studentId, id),
    onSuccess: () => { void refresh(); toast.success("Document deleted."); },
    onError: (error) => toast.error(getApiErrorMessage(error, "Document deletion failed.")),
  });

  return (
    <div className="students-360-section">
      <section>
        <div className="students-360-section-heading"><div><h3>Document vault</h3><p>Private institution storage with review status and authenticated downloads.</p></div></div>
        {canEditDocuments && <form className="students-360-artifact-form" onSubmit={(event) => { event.preventDefault(); if (documentFile) upload.mutate(); }}>
          <select aria-label="Document type" value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
            {["photo", "transcript", "transfer_certificate", "migration_certificate", "identity_proof", "other"].map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}
          </select>
          <input aria-label="Document file" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)} />
          <Button type="submit" disabled={!documentFile || upload.isPending}>{upload.isPending ? "Uploading…" : "Upload document"}</Button>
        </form>}
        {!canViewDocuments ? <p role="status">Document-vault access is not granted to your role.</p> : documents.isLoading ? <p role="status">Loading documents…</p> : documents.isError ? <p role="alert">Documents could not be loaded.</p> : documents.data?.length ? (
          <div className="students-360-recent-list">{documents.data.map((item) => <div key={item.id}>
            <strong>{item.original_filename}<small>{item.document_type.replaceAll("_", " ")}</small></strong>
            <Badge tone={item.verification_status === "verified" ? "success" : item.verification_status === "rejected" ? "danger" : "warning"}>{item.verification_status}</Badge>
            {canDownloadDocuments && <Button type="button" variant="secondary" size="sm" onClick={() => void studentService.downloadArtifact(`/students/${studentId}/documents/${item.id}/download`, item.original_filename)}>Download</Button>}
            {canEditDocuments && item.verification_status === "pending" && <><Button type="button" size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: item.id, status: "verified" })}>Verify</Button><Button type="button" variant="secondary" size="sm" disabled={review.isPending} onClick={() => review.mutate({ id: item.id, status: "rejected" })}>Reject</Button></>}
            {canEditDocuments && item.verification_status !== "verified" && <Button type="button" variant="secondary" size="sm" disabled={removeDocument.isPending} onClick={() => { if (window.confirm("Delete this unverified document?")) removeDocument.mutate(item.id); }}>Delete</Button>}
          </div>)}</div>
        ) : <p className="students-360-empty">No student documents have been uploaded.</p>}
      </section>

      <section>
        <div className="students-360-section-heading"><div><h3>Certificates</h3><p>Issue and revoke bonafide, transcript, transfer, migration and character certificates.</p></div></div>
        {canEditCertificates && <form className="students-360-artifact-form" onSubmit={(event) => { event.preventDefault(); if (certificateTitle.trim()) issue.mutate(); }}>
          <select aria-label="Certificate type" value={certificateType} onChange={(event) => setCertificateType(event.target.value)}>
            {["bonafide", "transcript", "transfer", "migration", "character"].map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
          <input aria-label="Certificate title" required maxLength={200} placeholder="Certificate title" value={certificateTitle} onChange={(event) => setCertificateTitle(event.target.value)} />
          <input aria-label="Certificate purpose" maxLength={2000} placeholder="Purpose (optional)" value={certificatePurpose} onChange={(event) => setCertificatePurpose(event.target.value)} />
          <input aria-label="Certificate PDF" type="file" accept=".pdf,application/pdf" required onChange={(event) => setCertificateFile(event.target.files?.[0] ?? null)} />
          <Button type="submit" disabled={!certificateTitle.trim() || !certificateFile || issue.isPending}>{issue.isPending ? "Issuing…" : "Issue certificate"}</Button>
        </form>}
        {!canViewCertificates ? <p role="status">Certificate access is not granted to your role.</p> : certificates.isLoading ? <p role="status">Loading certificates…</p> : certificates.isError ? <p role="alert">Certificates could not be loaded.</p> : certificates.data?.length ? (
          <div className="students-360-recent-list">{certificates.data.map((item) => <div key={item.id}>
            <strong>{item.title}<small>{item.certificate_number} · {item.certificate_type} · {item.issued_on ?? ""}</small></strong>
            <Badge tone={item.status === "issued" ? "success" : "neutral"}>{item.status}</Badge>
            {canDownloadCertificates && item.download_path && item.status === "issued" && <Button type="button" variant="secondary" size="sm" onClick={() => void studentService.downloadArtifact(`/students/${studentId}/certificates/${item.id}/download`, `${item.certificate_number}.pdf`)}>Download</Button>}
            {canEditCertificates && item.status === "issued" && <Button type="button" variant="secondary" size="sm" disabled={revoke.isPending} onClick={() => { const reason = window.prompt("Reason for revoking this certificate:"); if (reason?.trim()) revoke.mutate({ id: item.id, reason: reason.trim() }); }}>Revoke</Button>}
          </div>)}</div>
        ) : <p className="students-360-empty">No certificates have been issued.</p>}
      </section>
      {canAudit && <section>
        <div className="students-360-section-heading"><div><h3>Student record audit trail</h3><p>Material profile, document and certificate actions; sensitive field values are not included.</p></div></div>
        {audit.isLoading ? <p role="status">Loading audit events…</p> : audit.isError ? <p role="alert">Audit history could not be loaded.</p> : audit.data?.length ? (
          <div className="students-360-recent-list">{audit.data.map((event) => <div key={event.id}>
            <strong>{event.event.replaceAll(".", " ")}<small>{event.actor?.name ?? "System"} · {new Date(event.created_at).toLocaleString()}</small></strong>
            {event.description && <span>{event.description}</span>}
          </div>)}</div>
        ) : <p className="students-360-empty">No audited student record events yet.</p>}
      </section>}
    </div>
  );
}
