import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { financeOperationsService as service } from "../../../shared/services/finance-service";
import { Button, Select, Input } from "../../../shared/ui";
import { OolaTabs } from "../../../components";

type Section = "procurement" | "inventory" | "gst";
type Row = Record<string, unknown>;

const getSectionFromPath = (pathname: string): Section =>
  pathname.includes("/inventory")
    ? "inventory"
    : pathname.includes("/gst")
      ? "gst"
      : "procurement";
type GstReturns = {
  gstr1_outward?: {
    count?: number;
    taxable_value?: number;
    tax_amount?: number;
  };
  gstr2b_inward_itc?: {
    count?: number;
    taxable_value?: number;
    itc_available?: number;
  };
  gstr3b_summary?: {
    output_tax?: number;
    input_tax_credit?: number;
    net_tax_payable?: number;
    excess_itc?: number;
  };
  einvoice_ready_count?: number;
};

export default function FinanceOperationsPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // The active section is derived from the current route; it is not local state.
  const section = getSectionFromPath(pathname);
  const [rows, setRows] = useState<Row[]>([]);
  const [aux, setAux] = useState<Row[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (): Promise<{ rows: Row[]; aux: Row[] }> => {
    if (section === "procurement") {
      const [pos, reqs, suppliers] = await Promise.all([
        service.purchaseOrders(),
        service.requisitions(),
        service.suppliers(),
      ]);
      return {
        rows: pos.purchase_orders ?? [],
        aux: [
          ...(reqs.requisitions ?? []).map((x) => ({
            ...x,
            record_type: "Requisition",
          })),
          ...(suppliers.suppliers ?? []).map((x) => ({
            ...x,
            record_type: "Supplier",
          })),
        ],
      };
    }
    if (section === "inventory") {
      const [stock, items, warehouses, alerts] = await Promise.all([
        service.stock(),
        service.items(),
        service.warehouses(),
        service.getReorderAlerts(),
      ]);
      return {
        rows: stock.stock ?? [],
        aux: [
          ...(items.items ?? []).map((x) => ({ ...x, record_type: "Item" })),
          ...(warehouses.warehouses ?? []).map((x) => ({
            ...x,
            record_type: "Warehouse",
          })),
          ...(alerts.reorder_alerts ?? []).map((x: Row) => ({
            ...x,
            record_type: "Reorder Alert",
          })),
        ],
      };
    }
    const [docs, summary, returns] = await Promise.all([
      service.gstDocuments(),
      service.gstSummary(),
      service.gstReturns(),
    ]);
    return {
      rows: docs.documents ?? [],
      aux: [summary.summary ?? {}, returns ?? {}],
    };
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
          setMessage(
            err.response?.data?.message ?? "Unable to load Finance records.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [load]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const fd = new FormData(event.currentTarget);
    const value = (key: string): string => {
      const entry = fd.get(key);
      return typeof entry === "string" ? entry : "";
    };
    try {
      if (section === "procurement") {
        if (value("action") === "supplier")
          await service.createSupplier({
            code: value("code"),
            name: value("name"),
            gstin: value("gstin") || null,
            email: value("email") || null,
            phone: value("phone") || null,
          });
        else if (value("action") === "requisition")
          await service.createRequisition({
            purpose: value("purpose"),
            department: value("department") || null,
            required_by: value("required_by") || null,
            lines: [
              {
                item_id: Number(value("item_id")),
                quantity: Number(value("quantity")),
                estimated_rate: Number(value("rate")),
              },
            ],
          });
        else if (value("action") === "grn")
          await service.receiveGoods(Number(value("purchase_order_id")), {
            warehouse_id: Number(value("warehouse_id")),
            received_date: value("received_date"),
            lines: [
              {
                purchase_order_line_id: Number(value("purchase_order_line_id")),
                quantity_received: Number(value("quantity_received")),
              },
            ],
          });
        else
          await service.createPurchaseOrder({
            supplier_id: Number(value("supplier_id")),
            order_date: value("order_date"),
            requisition_id: value("requisition_id")
              ? Number(value("requisition_id"))
              : null,
            lines: [
              {
                item_id: Number(value("item_id")),
                quantity: Number(value("quantity")),
                unit_rate: Number(value("rate")),
                gst_rate: Number(value("gst_rate") || 0),
              },
            ],
          });
      } else if (section === "inventory") {
        if (value("action") === "item")
          await service.createItem({
            sku: value("sku"),
            name: value("name"),
            unit: value("unit"),
            reorder_level: Number(value("reorder_level") || 0),
            default_rate: Number(value("rate") || 0),
            gst_rate: Number(value("gst_rate") || 0),
            hsn_sac: value("hsn_sac") || undefined,
          });
        else if (value("action") === "warehouse")
          await service.createWarehouse({
            code: value("sku"),
            name: value("name"),
            location: value("location") || undefined,
          });
        else if (value("action") === "issue")
          await service.issueStock({
            warehouse_id: Number(value("warehouse_id")),
            item_id: Number(value("item_id")),
            quantity: Number(value("quantity")),
            department: value("department") || undefined,
            reason: value("reason"),
          });
        else if (value("action") === "return")
          await service.returnStock({
            warehouse_id: Number(value("warehouse_id")),
            item_id: Number(value("item_id")),
            quantity: Number(value("quantity")),
            reason: value("reason"),
          });
        else if (value("action") === "transfer")
          await service.transferStock({
            from_warehouse_id: Number(value("from_warehouse_id")),
            to_warehouse_id: Number(value("to_warehouse_id")),
            item_id: Number(value("item_id")),
            quantity: Number(value("quantity")),
          });
        else
          await service.adjustStock({
            warehouse_id: Number(value("warehouse_id")),
            item_id: Number(value("item_id")),
            quantity: Number(value("quantity")),
            reason: value("reason"),
          });
      } else {
        const documentType = value("document_type");
        if (
          !["purchase", "sales", "credit_note", "debit_note"].includes(
            documentType,
          )
        )
          throw new Error("Select a valid GST document type.");
        await service.createGstDocument({
          document_number: value("document_number"),
          document_type: documentType as
            | "purchase"
            | "sales"
            | "credit_note"
            | "debit_note",
          document_date: value("document_date"),
          counterparty_name: value("counterparty_name"),
          counterparty_gstin: value("counterparty_gstin") || null,
          place_of_supply: value("place_of_supply") || null,
          taxable_value: Number(value("taxable_value")),
          cgst: Number(value("cgst") || 0),
          sgst: Number(value("sgst") || 0),
          igst: Number(value("igst") || 0),
        });
      }
      event.currentTarget.reset();
      setMessage("Saved successfully.");
      await refresh();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setMessage(
        err.response?.data?.message ?? "The operation could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  };

  const perform = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage("Action completed.");
      await refresh();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      setMessage(
        err.response?.data?.message ?? "Action could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  };
  const title =
    section === "procurement"
      ? "Procurement"
      : section === "inventory"
        ? "Stock Inventory"
        : "GST Management";
  return (
    <div className="page-container finance-page finance-operations-page">
      <div className="page-header">

        <Button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            void refresh();
          }}
        >
          Refresh
        </Button>

        <OolaTabs
          ariaLabel="Finance operations"
          variant="underline"
          className="finance-operations-tabs"
          value={section}
          onChange={(value) => navigate(`/institution/finance/${value}`)}
          tabs={[
            { id: "procurement", label: "Procurement" },
            { id: "inventory", label: "Stock Inventory" },
            { id: "gst", label: "GST Management" },
          ]}
        />
        {message && (
          <div role="status" className="alert alert-info">
            {message}
          </div>
        )}
        <section className="card p-3 mb-3 finance-operations-entry-panel">
          <h2 className="h5">
            {section === "procurement"
              ? "Create procurement record"
              : section === "inventory"
                ? "Inventory operations"
                : "Record GST document"}
          </h2>
          <form onSubmit={submit} className={`finance-operations-form finance-operations-form--${section}`}>
            {section === "procurement" && (
              <>
                <div className="finance-operations-field">
                  <label className="form-label">Record type</label>
                  <Select name="action" className="form-select">
                    <option value="supplier">Supplier</option>
                    <option value="requisition">Purchase requisition</option>
                    <option value="po">Purchase order</option>
                    <option value="grn">Goods receipt (GRN)</option>
                  </Select>
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Code / Supplier ID</label>
                  <Input
                    name="code"
                    className="form-control"
                    placeholder="Supplier code or supplier ID"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Name / Item ID</label>
                  <Input
                    name="name"
                    className="form-control"
                    placeholder="Supplier name or item ID"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">GSTIN</label>
                  <Input name="gstin" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Purpose</label>
                  <Input name="purpose" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Department</label>
                  <Input name="department" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Supplier ID</label>
                  <Input
                    name="supplier_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Item ID</label>
                  <Input
                    name="item_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Quantity</label>
                  <Input
                    name="quantity"
                    type="number"
                    step="0.001"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Rate</label>
                  <Input
                    name="rate"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">GST rate %</label>
                  <Input
                    name="gst_rate"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Order date</label>
                  <Input
                    name="order_date"
                    type="date"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Required by</label>
                  <Input
                    name="required_by"
                    type="date"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">
                    Requisition ID (optional)
                  </label>
                  <Input
                    name="requisition_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Email</label>
                  <Input name="email" type="email" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Purchase Order ID (GRN)</label>
                  <Input
                    name="purchase_order_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">PO Line ID (GRN)</label>
                  <Input
                    name="purchase_order_line_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Quantity received</label>
                  <Input
                    name="quantity_received"
                    type="number"
                    step="0.001"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Received date</label>
                  <Input
                    name="received_date"
                    type="date"
                    className="form-control"
                  />
                </div>
              </>
            )}
            {section === "inventory" && (
              <>
                <div className="finance-operations-field">
                  <label className="form-label">Operation</label>
                  <Select name="action" className="form-select">
                    <option value="item">Create item</option>
                    <option value="warehouse">Create warehouse</option>
                    <option value="adjust">Adjust stock</option>
                    <option value="issue">Stock issue</option>
                    <option value="return">Stock return</option>
                    <option value="transfer">Stock transfer</option>
                  </Select>
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">SKU / Code</label>
                  <Input name="sku" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Item / Warehouse name</label>
                  <Input name="name" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Unit</label>
                  <Input
                    name="unit"
                    defaultValue="unit"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Warehouse ID</label>
                  <Input
                    name="warehouse_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Item ID</label>
                  <Input
                    name="item_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">
                    Quantity (+/- for adjustment)
                  </label>
                  <Input
                    name="quantity"
                    type="number"
                    step="0.001"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Rate</label>
                  <Input
                    name="rate"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Reorder level</label>
                  <Input
                    name="reorder_level"
                    type="number"
                    step="0.001"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">GST rate %</label>
                  <Input
                    name="gst_rate"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">HSN/SAC</label>
                  <Input name="hsn_sac" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Location / Reason</label>
                  <Input name="location" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Adjustment reason</label>
                  <Input name="reason" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Department</label>
                  <Input name="department" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">
                    From Warehouse ID (transfer)
                  </label>
                  <Input
                    name="from_warehouse_id"
                    type="number"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">
                    To Warehouse ID (transfer)
                  </label>
                  <Input
                    name="to_warehouse_id"
                    type="number"
                    className="form-control"
                  />
                </div>
              </>
            )}
            {section === "gst" && (
              <>
                <div className="finance-operations-field">
                  <label className="form-label">Document number</label>
                  <Input
                    name="document_number"
                    required
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Type</label>
                  <Select name="document_type" className="form-select">
                    <option value="purchase">Purchase / Input tax</option>
                    <option value="sales">Sales / Output tax</option>
                    <option value="credit_note">Credit note</option>
                    <option value="debit_note">Debit note</option>
                  </Select>
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Date</label>
                  <Input
                    name="document_date"
                    type="date"
                    required
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Supplier / Customer</label>
                  <Input
                    name="counterparty_name"
                    required
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">GSTIN</label>
                  <Input name="counterparty_gstin" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Place of supply</label>
                  <Input name="place_of_supply" className="form-control" />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">Taxable value</label>
                  <Input
                    name="taxable_value"
                    type="number"
                    step="0.01"
                    required
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">CGST</label>
                  <Input
                    name="cgst"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">SGST</label>
                  <Input
                    name="sgst"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
                <div className="finance-operations-field">
                  <label className="form-label">IGST</label>
                  <Input
                    name="igst"
                    type="number"
                    step="0.01"
                    className="form-control"
                  />
                </div>
              </>
            )}
            <div className="finance-operations-form-actions">
              <Button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        </section>
        {section === "gst" && aux[0] && (
          <section className="finance-operations-gst-section finance-operations-gst-overview">
            <div className="finance-operations-section-heading">
              <div>
                <h2>GST Document Overview</h2>
                <p>Current document counts and tax totals.</p>
              </div>
            </div>
            <div className="finance-operations-summary-grid finance-operations-summary-grid--overview">
              {Object.entries(aux[0]).map(([key, value]) => (
                <div className="finance-operations-metric-card" key={key}>
                  <small>{key.replaceAll("_", " ")}</small>
                  <strong>{String(value ?? 0)}</strong>
                </div>
              ))}
            </div>
          </section>
        )}
        {section === "gst" && aux[1] && (
          <section className="finance-operations-gst-section finance-operations-gst-returns">
            <div className="finance-operations-section-heading">
              <div>
                <h2>GST Returns &amp; Tax Position</h2>
                <p>Review outward supplies, input tax credit and net liability across the GST return summaries.</p>
              </div>
            </div>
            <div className="finance-operations-gst-groups">
              <section className="finance-operations-gst-group">
                <div className="finance-operations-gst-group-heading">
                  <span className="finance-operations-gst-index">01</span>
                  <div><h3>GSTR-1</h3><p>Outward supplies</p></div>
                </div>
                <div className="finance-operations-summary-grid">
                  <div className="finance-operations-metric-card"><small>Outward documents</small><strong>{(aux[1] as GstReturns).gstr1_outward?.count ?? 0}</strong></div>
                  <div className="finance-operations-metric-card"><small>Taxable value</small><strong>₹{Number((aux[1] as GstReturns).gstr1_outward?.taxable_value || 0).toLocaleString("en-IN")}</strong></div>
                  <div className="finance-operations-metric-card"><small>Output tax</small><strong>₹{Number((aux[1] as GstReturns).gstr1_outward?.tax_amount || 0).toLocaleString("en-IN")}</strong></div>
                </div>
              </section>
              <section className="finance-operations-gst-group">
                <div className="finance-operations-gst-group-heading">
                  <span className="finance-operations-gst-index">02</span>
                  <div><h3>GSTR-2B</h3><p>Inward supplies &amp; input tax credit</p></div>
                </div>
                <div className="finance-operations-summary-grid">
                  <div className="finance-operations-metric-card"><small>Inward documents</small><strong>{(aux[1] as GstReturns).gstr2b_inward_itc?.count ?? 0}</strong></div>
                  <div className="finance-operations-metric-card"><small>Inward taxable value</small><strong>₹{Number((aux[1] as GstReturns).gstr2b_inward_itc?.taxable_value || 0).toLocaleString("en-IN")}</strong></div>
                  <div className="finance-operations-metric-card"><small>ITC available</small><strong>₹{Number((aux[1] as GstReturns).gstr2b_inward_itc?.itc_available || 0).toLocaleString("en-IN")}</strong></div>
                </div>
              </section>
              <section className="finance-operations-gst-group finance-operations-gst-group--wide">
                <div className="finance-operations-gst-group-heading">
                  <span className="finance-operations-gst-index">03</span>
                  <div><h3>GSTR-3B</h3><p>Summary of tax payable and credit</p></div>
                </div>
                <div className="finance-operations-summary-grid">
                  <div className="finance-operations-metric-card"><small>Output tax</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.output_tax || 0).toLocaleString("en-IN")}</strong></div>
                  <div className="finance-operations-metric-card"><small>Input tax credit</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.input_tax_credit || 0).toLocaleString("en-IN")}</strong></div>
                  <div className="finance-operations-metric-card"><small>Net tax payable</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.net_tax_payable || 0).toLocaleString("en-IN")}</strong></div>
                  <div className="finance-operations-metric-card"><small>Excess ITC</small><strong>₹{Number((aux[1] as GstReturns).gstr3b_summary?.excess_itc || 0).toLocaleString("en-IN")}</strong></div>
                </div>
              </section>
              <section className="finance-operations-gst-group finance-operations-gst-einvoice">
                <div className="finance-operations-gst-group-heading">
                  <span className="finance-operations-gst-index">04</span>
                  <div><h3>E-Invoicing</h3><p>Documents ready for e-invoice processing</p></div>
                </div>
                <div className="finance-operations-metric-card"><small>E-invoice ready</small><strong>{(aux[1] as GstReturns).einvoice_ready_count ?? 0}</strong></div>
              </section>
            </div>
          </section>
        )}
        {aux.length > 0 && section !== "gst" && (
          <section className="card p-3 mb-3 finance-operations-data-panel">
            <h2 className="h5">Related masters and requisitions</h2>
            <div className="table-responsive">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Code / Number</th>
                    <th>Name / Purpose</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {aux.map((row, i) => (
                    <tr key={`${row.record_type}-${row.id ?? i}`}>
                      <td>{String(row.record_type ?? "")}</td>
                      <td>
                        {String(row.code ?? row.requisition_number ?? "—")}
                      </td>
                      <td>{String(row.name ?? row.purpose ?? "—")}</td>
                      <td>{String(row.status ?? "—")}</td>
                      <td>
                        {row.record_type === "Requisition" &&
                        row.status === "submitted" ? (
                          <Button
                            className="btn btn-sm btn-outline-primary"
                            disabled={busy}
                            onClick={() =>
                              perform(() =>
                                service.approveRequisition(Number(row.id)),
                              )
                            }
                          >
                            Approve
                          </Button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <section className="card p-3 finance-operations-data-panel">
          <h2 className="h5">Recent {title} records</h2>
          <div className="table-responsive">
            <table className="table table-sm align-middle">
              <thead>
                <tr>
                  {(rows[0]
                    ? Object.keys(rows[0])
                        .filter(
                          (k) => !["created_at", "updated_at"].includes(k),
                        )
                        .slice(0, 7)
                    : ["No records"]
                  ).map((k) => (
                    <th key={k}>{k.replaceAll("_", " ")}</th>
                  ))}
                  {section === "procurement" && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr
                    key={
                      typeof row.id === "string" || typeof row.id === "number"
                        ? row.id
                        : i
                    }
                  >
                    {Object.entries(row)
                      .filter(
                        ([k]) => !["created_at", "updated_at"].includes(k),
                      )
                      .slice(0, 7)
                      .map(([k, v]) => (
                        <td key={k}>{String(v ?? "—")}</td>
                      ))}
                    {section === "procurement" && (
                      <td>
                        {row.status === "submitted" ? (
                          <Button
                            className="btn btn-sm btn-outline-primary"
                            disabled={busy}
                            onClick={() =>
                              perform(() =>
                                service.approvePurchaseOrder(Number(row.id)),
                              )
                            }
                          >
                            Approve PO
                          </Button>
                        ) : (
                          "—"
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
