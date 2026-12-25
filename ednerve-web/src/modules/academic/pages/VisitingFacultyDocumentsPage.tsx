import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  visitingFacultyService,
  type VisitingFacultyDocument,
} from "@/shared/services/visiting-faculty-service";
import {
  Button,
  Card,
  Badge,
  Input,
} from "@/shared/ui";

export function VisitingFacultyDocumentsPage() {
  const qc = useQueryClient();
  const [selectedPersonId, setSelectedPersonId] = useState<number | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [docType, setDocType] = useState("");

  const query = useQuery({
    queryKey: ["visiting-faculty-documents", selectedPersonId],
    queryFn: () => selectedPersonId ? visitingFacultyService.listDocuments(selectedPersonId) : Promise.resolve([] as VisitingFacultyDocument[]),
    enabled: !!selectedPersonId,
  });

  const upload = useMutation({
    mutationFn: () => {
      if (!uploadFile) throw new Error("No file selected");
      return visitingFacultyService.uploadDocument({
        external_person_id: selectedPersonId!,
        document_type: docType,
        file: uploadFile,
      });
    },
    onSuccess: async () => {
      toast.success("Document uploaded.");
      setUploadFile(null);
      setDocType("");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-documents", selectedPersonId] });
    },
    onError: () => toast.error("Unable to upload document."),
  });

  const verify = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "verified" | "rejected" }) =>
      visitingFacultyService.verifyDocument(id, { status }),
    onSuccess: async () => {
      toast.success("Document verification updated.");
      await qc.invalidateQueries({ queryKey: ["visiting-faculty-documents", selectedPersonId] });
    },
  });

  const download = (id: number) => {
    visitingFacultyService.downloadDocument(id).then((blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "document";
      a.click();
      window.URL.revokeObjectURL(url);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  return (
    <section className="visiting-faculty-section">
      <div className="visiting-faculty-section-header">
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Input placeholder="Search by person name or email…" />
          <Button variant="outline">Filter</Button>
        </div>
      </div>

      <Card className="vf-card">
        <h2>Document Management</h2>
        <div className="vf-form-grid">
          <label>
            <span>Select Person</span>
            <input type="number" value={selectedPersonId ?? ""} onChange={(e) => setSelectedPersonId(e.target.value ? Number(e.target.value) : null)} placeholder="Person ID" />
          </label>
          <label>
            <span>Document Type</span>
            <select value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="">Select type</option>
              <option value="appointment_order">Appointment Order</option>
              <option value="id_proof">ID Proof</option>
              <option value="qualification_cert">Qualification Certificate</option>
              <option value="experience_cert">Experience Certificate</option>
              <option value="bank_details">Bank Details</option>
              <option value="tax_doc">Tax Document</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            <span>File</span>
            <input type="file" onChange={handleFileChange} />
          </label>
          <Button variant="primary" disabled={!uploadFile || !docType || !selectedPersonId || upload.isPending} onClick={() => upload.mutate()}>
            {upload.isPending ? "Uploading…" : "Upload Document"}
          </Button>
        </div>
      </Card>

      <Card className="vf-card mt-4">
        <h2>Documents</h2>
        {query.isLoading ? (
          <p>Loading documents…</p>
        ) : query.isError ? (
          <p>Unable to load documents.</p>
        ) : (
          <div className="vf-table-wrap">
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>File Name</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(query.data ?? []).map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.document_type}</td>
                    <td>{doc.original_name}</td>
                    <td>{doc.size_bytes ? (doc.size_bytes / 1024).toFixed(1) + " KB" : "—"}</td>
                    <td>
                      <Badge tone={doc.status === "verified" ? "success" : doc.status === "rejected" ? "danger" : "warning"}>
                        {doc.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="vf-row-actions">
                        <Button variant="outline" size="sm" onClick={() => download(doc.id)}>Download</Button>
                        {doc.status !== "verified" && (
                          <Button variant="outline" size="sm" onClick={() => verify.mutate({ id: doc.id, status: "verified" })}>Verify</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {(query.data ?? []).length === 0 && (
                  <tr><td colSpan={5}>No documents found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
