import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { financeOperationsService as service } from "../../../shared/services/finance-service";

type Row = Record<string, unknown>;
type GstReturns = {
  gstr1_outward?: { count?: number; taxable_value?: number; tax_amount?: number };
  gstr2b_inward_itc?: { count?: number; taxable_value?: number; itc_available?: number };
  gstr3b_summary?: { output_tax?: number; input_tax_credit?: number; net_tax_payable?: number; excess_itc?: number };
  einvoice_ready_count?: number;
};

export default function FinanceOperationsPage() {
  const { pathname } = useLocation();
  const section = pathname.includes("/inventory") ? "inventory" : pathname.includes("/gst") ? "gst" : "procurement";
  const [rows, setRows] = useState<Row[]>([]);
  const [aux, setAux] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (): Promise<{ rows: Row[]; aux: Row[] }> => {
    if (section === "procurement") {
      const [pos, reqs, suppliers] = await Promise.all([service.purchaseOrders(), service.requisitions(), service.suppliers()]);
      return {
        rows: pos.purchase_orders ?? [],
        aux: [
          ...(reqs.requisitions ?? []).map((x) => ({ ...x, record_type: "Requisition" })),
          ...(suppliers.suppliers ?? []).map((x) => ({ ...x, record_type: "Supplier" })),
        ],
      };
    }
    if (section === "inventory") {
      const [stock, items, warehouses, alerts] = await Promise.all([service.stock(), service.items(), service.warehouses(), service.getReorderAlerts()]);
      return {
        rows: stock.stock ?? [],
        aux: [
          ...(items.items ?? []).map((x) => ({ ...x, record_type: "Item" })),
          ...(warehouses.warehouses ?? []).map((x) => ({ ...x, record_type: "Warehouse" })),
          ...(alerts.reorder_alerts ?? []).map((x: Row) => ({ ...x, record_type: "Reorder Alert" })),
        ],
      };
    }
    const [docs, summary, returns] = await Promise.all([service.gstDocuments(), service.gstSummary(), service.gstReturns()]);
    return { rows: docs.documents ?? [], aux: [summary.summary ?? {}, returns ?? {}] };
  }, [section]);

  const refresh = useCallback(async () => {
    const result = await load();
    setRows(result.rows);
    setAux(result.aux);
    setMessage("");
  }, [load]);

  useEffect(() => {
    let active = true;
    load()
      .then((result) => {
        if (active) {
          setRows(result.rows);
          setAux(result.aux);
        }
      })
      .catch((e: unknown) => {
        if (active) {
          const err = e as { response?: { data?: { message?: string } } };
          setMessage(err.response?.data?.message ?? "Unable to load Finance records.");
        }
      });
    return () => {
      active = false;
    };
  }, [load]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setMessage("");
    const fd = new FormData(event.currentTarget);
    const value = (key: string): string => {
      const entry = fd.get(key);
      return typeof entry === "string" ? entry : "";
    };
    try {
      if (section === "procurement") {
        if (value("action") === "supplier") await service.createSupplier({ code: value("code"), name: value("name"), gstin: value("gstin") || null, email: value("email") || null, phone: value("phone") || null });
        else if (value("action") === "requisition") await service.createRequisition({ purpose: value("purpose"), department: value("department") || null, required_by: value("required_by") || null, lines: [{ item_id: Number(value("item_id")), quantity: Number(value("quantity")), estimated_rate: Number(value("rate")) }] });
        else if (value("action") === "grn") await service.receiveGoods(Number(value("purchase_order_id")), { warehouse_id: Number(value("warehouse_id")), received_date: value("received_date"), lines: [{ purchase_order_line_id: Number(value("purchase_order_line_id")), quantity_received: Number(value("quantity_received")) }] });
        else await service.createPurchaseOrder({ supplier_id: Number(value("supplier_id")), order_date: value("order_date"), requisition_id: value("requisition_id") ? Number(value("requisition_id")) : null, lines: [{ item_id: Number(value("item_id")), quantity: Number(value("quantity")), unit_rate: Number(value("rate")), gst_rate: Number(value("gst_rate") || 0) }] });
      } else if (section === "inventory") {
        if (value("action") === "item") await service.createItem({ sku: value("sku"), name: value("name"), unit: value("unit"), reorder_level: Number(value("reorder_level") || 0), default_rate: Number(value("rate") || 0), gst_rate: Number(value("gst_rate") || 0), hsn_sac: value("hsn_sac") || undefined });
        else if (value("action") === "warehouse") await service.createWarehouse({ code: value("sku"), name: value("name"), location: value("location") || undefined });
        else if (value("action") === "issue") await service.issueStock({ warehouse_id: Number(value("warehouse_id")), item_id: Number(value("item_id")), quantity: Number(value("quantity")), department: value("department") || undefined, reason: value("reason") });
        else if (value("action") === "return") await service.returnStock({ warehouse_id: Number(value("warehouse_id")), item_id: Number(value("item_id")), quantity: Number(value("quantity")), reason: value("reason") });
        else if (value("action") === "transfer") await service.transferStock({ from_warehouse_id: Number(value("from_warehouse_id")), to_warehouse_id: Number(value("to_warehouse_id")), item_id: Number(value("item_id")), quantity: Number(value("quantity")) });
        else await service.adjustStock({ warehouse_id: Number(value("warehouse_id")), item_id: Number(value("item_id")), quantity: Number(value("quantity")), reason: value("reason") });
      } else {
        const documentType = value("document_type");
        if (!["purchase", "sales", "credit_note", "debit_note"].includes(documentType)) throw new Error("Select a valid GST document type.");
        await service.createGstDocument({ document_number: value("document_number"), document_type: documentType as "purchase" | "sales" | "credit_note" | "debit_note", document_date: value("document_date"), counterparty_name: value("counterparty_name"), counterparty_gstin: value("counterparty_gstin") || null, place_of_supply: value("place_of_supply") || null, taxable_value: Number(value("taxable_value")), cgst: Number(value("cgst") || 0), sgst: Number(value("sgst") || 0), igst: Number(value("igst") || 0) });
      }
      event.currentTarget.reset(); setMessage("Saved successfully."); await refresh();
    } catch (e: unknown) { const err = e as { response?: { data?: { message?: string } } }; setMessage(err.response?.data?.message ?? "The operation could not be completed."); }
    finally { setBusy(false); }
  };

  const perform = async (action: () => Promise<unknown>) => {
    setBusy(true); setMessage("");
    try { await action(); setMessage("Action completed."); await refresh(); }
    catch (e: unknown) { const err = e as { response?: { data?: { message?: string } } }; setMessage(err.response?.data?.message ?? "Action could not be completed."); }
    finally { setBusy(false); }
  };
  const title = section === "procurement" ? "Procurement" : section === "inventory" ? "Stock Inventory" : "GST Management";
  return <div className="page-container">
    <div className="page-header"><div><h1>{title}</h1><p>Institution-scoped Finance operations. All approvals and stock postings are enforced by the API.</p></div><button type="button" className="btn btn-secondary" onClick={() => { void refresh(); }}>Refresh</button></div>
    {message && <div role="status" className="alert alert-info">{message}</div>}
    <section className="card p-3 mb-3">
      <h2 className="h5">{section === "procurement" ? "Create procurement record" : section === "inventory" ? "Inventory operations" : "Record GST document"}</h2>
      <form onSubmit={submit} className="row g-3">
        {section === "procurement" && <>
          <div className="col-md-3"><label className="form-label">Record type</label><select name="action" className="form-select"><option value="supplier">Supplier</option><option value="requisition">Purchase requisition</option><option value="po">Purchase order</option><option value="grn">Goods receipt (GRN)</option></select></div>
          <div className="col-md-3"><label className="form-label">Code / Supplier ID</label><input name="code" className="form-control" placeholder="Supplier code or supplier ID" /></div>
          <div className="col-md-3"><label className="form-label">Name / Item ID</label><input name="name" className="form-control" placeholder="Supplier name or item ID" /></div>
          <div className="col-md-3"><label className="form-label">GSTIN</label><input name="gstin" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Purpose</label><input name="purpose" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Department</label><input name="department" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Supplier ID</label><input name="supplier_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Item ID</label><input name="item_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Quantity</label><input name="quantity" type="number" step="0.001" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Rate</label><input name="rate" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">GST rate %</label><input name="gst_rate" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Order date</label><input name="order_date" type="date" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Required by</label><input name="required_by" type="date" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Requisition ID (optional)</label><input name="requisition_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Email</label><input name="email" type="email" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Purchase Order ID (GRN)</label><input name="purchase_order_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">PO Line ID (GRN)</label><input name="purchase_order_line_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Quantity received</label><input name="quantity_received" type="number" step="0.001" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Received date</label><input name="received_date" type="date" className="form-control" /></div>
        </>}
        {section === "inventory" && <>
          <div className="col-md-3"><label className="form-label">Operation</label><select name="action" className="form-select"><option value="item">Create item</option><option value="warehouse">Create warehouse</option><option value="adjust">Adjust stock</option><option value="issue">Stock issue</option><option value="return">Stock return</option><option value="transfer">Stock transfer</option></select></div>
          <div className="col-md-3"><label className="form-label">SKU / Code</label><input name="sku" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Item / Warehouse name</label><input name="name" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Unit</label><input name="unit" defaultValue="unit" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Warehouse ID</label><input name="warehouse_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Item ID</label><input name="item_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Quantity (+/- for adjustment)</label><input name="quantity" type="number" step="0.001" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Rate</label><input name="rate" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Reorder level</label><input name="reorder_level" type="number" step="0.001" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">GST rate %</label><input name="gst_rate" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">HSN/SAC</label><input name="hsn_sac" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Location / Reason</label><input name="location" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Adjustment reason</label><input name="reason" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Department</label><input name="department" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">From Warehouse ID (transfer)</label><input name="from_warehouse_id" type="number" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">To Warehouse ID (transfer)</label><input name="to_warehouse_id" type="number" className="form-control" /></div>
        </>}
        {section === "gst" && <>
          <div className="col-md-3"><label className="form-label">Document number</label><input name="document_number" required className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Type</label><select name="document_type" className="form-select"><option value="purchase">Purchase / Input tax</option><option value="sales">Sales / Output tax</option><option value="credit_note">Credit note</option><option value="debit_note">Debit note</option></select></div>
          <div className="col-md-3"><label className="form-label">Date</label><input name="document_date" type="date" required className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Supplier / Customer</label><input name="counterparty_name" required className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">GSTIN</label><input name="counterparty_gstin" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Place of supply</label><input name="place_of_supply" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">Taxable value</label><input name="taxable_value" type="number" step="0.01" required className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">CGST</label><input name="cgst" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">SGST</label><input name="sgst" type="number" step="0.01" className="form-control" /></div>
          <div className="col-md-3"><label className="form-label">IGST</label><input name="igst" type="number" step="0.01" className="form-control" /></div>
        </>}
        <div className="col-12"><button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button></div>
      </form>
    </section>
    {section === "gst" && aux[0] && <div className="row g-3 mb-3">{Object.entries(aux[0]).map(([k,v]) => <div className="col-md-3" key={k}><div className="card p-3"><small>{k.replaceAll("_"," ")}</small><strong>{String(v)}</strong></div></div>)}</div>}
    {section === "gst" && aux[1] && <section className="card p-3 mb-3"><h2 className="h5">GST Returns Summary</h2><p className="finance-muted">GSTR-1 outward, GSTR-2B inward ITC and GSTR-3B net tax payable summary.</p><div className="row g-3"><div className="col-md-4"><div className="card p-3"><small>GSTR-1 outward documents</small><strong>{(aux[1] as GstReturns).gstr1_outward?.count ?? 0}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>Outward taxable value</small><strong>₹{Number((aux[1] as GstReturns).gstr1_outward?.taxable_value||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>Output tax</small><strong>₹{Number((aux[1] as GstReturns).gstr1_outward?.tax_amount||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>GSTR-2B inward documents</small><strong>{(aux[1] as GstReturns).gstr2b_inward_itc?.count ?? 0}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>Inward taxable value</small><strong>₹{Number((aux[1] as GstReturns).gstr2b_inward_itc?.taxable_value||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>ITC available</small><strong>₹{Number((aux[1] as GstReturns).gstr2b_inward_itc?.itc_available||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>GSTR-3B output tax</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.output_tax||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>GSTR-3B input tax credit</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.input_tax_credit||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>Net tax payable</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.net_tax_payable||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>Excess ITC</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.excess_itc||0).toLocaleString("en-IN")}</strong></div></div><div className="col-md-4"><div className="card p-3"><small>E-invoice ready</small><strong>{(aux[1] as GstReturns).einvoice_ready_count ?? 0}</strong></div></div></div></section>}
    {aux.length > 0 && section !== "gst" && <section className="card p-3 mb-3"><h2 className="h5">Related masters and requisitions</h2><div className="table-responsive"><table className="table table-sm"><thead><tr><th>Type</th><th>Code / Number</th><th>Name / Purpose</th><th>Status</th><th>Action</th></tr></thead><tbody>{aux.map((row,i)=><tr key={`${row.record_type}-${row.id ?? i}`}><td>{String(row.record_type ?? "")}</td><td>{String(row.code ?? row.requisition_number ?? "—")}</td><td>{String(row.name ?? row.purpose ?? "—")}</td><td>{String(row.status ?? "—")}</td><td>{row.record_type === "Requisition" && row.status === "submitted" ? <button className="btn btn-sm btn-outline-primary" disabled={busy} onClick={()=>perform(()=>service.approveRequisition(Number(row.id)))}>Approve</button> : "—"}</td></tr>)}</tbody></table></div></section>}
    <section className="card p-3"><h2 className="h5">Recent {title} records</h2><div className="table-responsive"><table className="table table-sm align-middle"><thead><tr>{(rows[0] ? Object.keys(rows[0]).filter(k => !["created_at","updated_at"].includes(k)).slice(0,7) : ["No records"]).map(k => <th key={k}>{k.replaceAll("_"," ")}</th>)}{section === "procurement" && <th>Action</th>}</tr></thead><tbody>{rows.map((row,i)=><tr key={typeof row.id === "string" || typeof row.id === "number" ? row.id : i}>{Object.entries(row).filter(([k])=>!["created_at","updated_at"].includes(k)).slice(0,7).map(([k,v])=><td key={k}>{String(v ?? "—")}</td>)}{section === "procurement" && <td>{row.status === "submitted" ? <button className="btn btn-sm btn-outline-primary" disabled={busy} onClick={()=>perform(()=>service.approvePurchaseOrder(Number(row.id)))}>Approve PO</button> : "—"}</td>}</tr>)}</tbody></table></div></section>
  </div>;
}
