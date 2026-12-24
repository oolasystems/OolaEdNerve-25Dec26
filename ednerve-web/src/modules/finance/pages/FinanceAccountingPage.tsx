import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarDays,
  Plus,
  Send,
  Lock,
  Layout,
  RefreshCw,
} from "lucide-react";
import { Button, FormField, Input, Spinner, Select } from "../../../shared/ui";
import { getApiErrorMessage } from "../../../shared/lib/api-error";
import { useAuth } from "../../../contexts/AuthContext";
import { canAccess, toRbacSubject } from "../../../shared/lib/rbac";
import {
  financeAccountingService,
  type FinanceAccountType,
} from "../../../shared/services/finance-service";
import { OolaTabs } from "../../../components";

type Tab =
  | "accounts"
  | "periods"
  | "journals"
  | "trial"
  | "statements"
  | "reconciliation";
const accountTypes: FinanceAccountType[] = [
  "asset",
  "liability",
  "equity",
  "income",
  "expense",
];
const FinanceAccountingPage = () => {
  const { user } = useAuth();
  const canManage = canAccess(
    toRbacSubject(user),
    ["institution"],
    ["finance.accounting.manage"],
  );
  const canPost = canAccess(
    toRbacSubject(user),
    ["institution"],
    ["finance.accounting.post"],
  );
  const [tab, setTab] = useState<Tab>("accounts");
  const [error, setError] = useState("");
  const qc = useQueryClient();
  const accountsQ = useQuery({
    queryKey: ["finance", "accounts"],
    queryFn: financeAccountingService.getAccounts,
  });
  const periodsQ = useQuery({
    queryKey: ["finance", "periods"],
    queryFn: financeAccountingService.getPeriods,
  });
  const journalsQ = useQuery({
    queryKey: ["finance", "journals"],
    queryFn: () => financeAccountingService.getJournals(),
  });
  const [account, setAccount] = useState({
    code: "",
    name: "",
    account_type: "asset" as FinanceAccountType,
  });
  const [period, setPeriod] = useState({
    name: "",
    starts_on: "",
    ends_on: "",
  });
  const [journal, setJournal] = useState({
    financial_period_id: "",
    entry_date: "",
    description: "",
    lines: [
      { finance_account_id: "", debit: "", credit: "" },
      { finance_account_id: "", debit: "", credit: "" },
    ],
  });
  const [trialPeriod, setTrialPeriod] = useState("");
  const [statementPeriod, setStatementPeriod] = useState("");
  const trialQ = useQuery({
    queryKey: ["finance", "trial-balance", trialPeriod],
    queryFn: () =>
      financeAccountingService.getTrialBalance(Number(trialPeriod)),
    enabled: !!trialPeriod,
  });
  const statementsQ = useQuery({
    queryKey: ["finance", "statements", statementPeriod],
    queryFn: () =>
      financeAccountingService.getFinancialStatements(Number(statementPeriod)),
    enabled: !!statementPeriod,
  });
  const reconciliationQ = useQuery({
    queryKey: ["finance", "reconciliation"],
    queryFn: financeAccountingService.getReconciliation,
  });
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["finance", "accounts"] }),
      qc.invalidateQueries({ queryKey: ["finance", "periods"] }),
      qc.invalidateQueries({ queryKey: ["finance", "journals"] }),
      qc.invalidateQueries({ queryKey: ["finance", "trial-balance"] }),
      qc.invalidateQueries({ queryKey: ["finance", "statements"] }),
      qc.invalidateQueries({ queryKey: ["finance", "reconciliation"] }),
    ]);
  };
  const run = async (action: () => Promise<unknown>, message: string) => {
    setError("");
    try {
      await action();
      await refresh();
      toast.success(message);
    } catch (e) {
      setError(getApiErrorMessage(e, "Unable to complete accounting action."));
    }
  };
  const accounts = accountsQ.data?.accounts ?? [];
  const periods = periodsQ.data?.periods ?? [];
  const journals = journalsQ.data?.journal_entries ?? [];
  if (accountsQ.isLoading || periodsQ.isLoading || journalsQ.isLoading)
    return (
      <div className="dashboard-state">
        <Spinner size={22} />
        <p>Loading accounting...</p>
      </div>
    );
  return (
    <div className="finance-page">
        <OolaTabs
          ariaLabel="Accounting sections"
          variant="underline"
          className="finance-accounting-tabs"
          value={tab}
          onChange={(value) => setTab(value as Tab)}
          tabs={[
            { id: "accounts", label: "Chart of Accounts" },
            { id: "periods", label: "Financial Periods" },
            { id: "journals", label: "Journal Entries" },
            { id: "trial", label: "Trial Balance" },
            { id: "statements", label: "Financial Statements" },
            { id: "reconciliation", label: "Reconciliation" },
          ]}
        />
        {error && (
          <div className="institution-form-alert" role="alert">
            {error}
          </div>
        )}

      {tab === "accounts" && (
        <>
          {canManage && (
            <section className="institution-admin-panel">
              <h3>Create Account</h3>
              <div className="institution-form-grid">
                <FormField
                  label="Account code"
                  htmlFor="finance-account-code"
                  required
                >
                  <Input
                    value={account.code}
                    onChange={(e) =>
                      setAccount((v) => ({
                        ...v,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="5300"
                  />
                </FormField>
                <FormField
                  label="Account name"
                  htmlFor="finance-account-name"
                  required
                >
                  <Input
                    value={account.name}
                    onChange={(e) =>
                      setAccount((v) => ({ ...v, name: e.target.value }))
                    }
                    placeholder="Laboratory Expenses"
                  />
                </FormField>
                <FormField
                  label="Account type"
                  htmlFor="finance-account-type"
                  required
                >
                  <Select
                    className="filter-select"
                    value={account.account_type}
                    onChange={(e) =>
                      setAccount((v) => ({
                        ...v,
                        account_type: e.target.value as FinanceAccountType,
                      }))
                    }
                  >
                    {accountTypes.map((t) => (
                      <option key={t} value={t}>
                        {t[0].toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <Button
                disabled={!account.code.trim() || !account.name.trim()}
                onClick={() =>
                  run(async () => {
                    await financeAccountingService.createAccount(account);
                    setAccount({ code: "", name: "", account_type: "asset" });
                  }, "Account created.")
                }
              >
                <Plus size={16} /> Add Account
              </Button>
            </section>
          )}
          <section className="institution-admin-panel">
            <h3>Chart of Accounts</h3>
            <div className="data-table-container finance-coa-table-container">
              <table className="data-table finance-coa-table">
                <colgroup>
                  <col className="finance-coa-code-col" />
                  <col className="finance-coa-name-col" />
                  <col className="finance-coa-type-col" />
                  <col className="finance-coa-balance-col" />
                  <col className="finance-coa-status-col" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col">Account</th>
                    <th scope="col">Type</th>
                    <th scope="col">Normal balance</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.length ? accounts.map((a) => (
                    <tr key={a.id}>
                      <td className="finance-coa-code">{a.code}</td>
                      <td className="finance-coa-name"><strong>{a.name}</strong></td>
                      <td><span className="finance-coa-type">{a.account_type}</span></td>
                      <td>{a.normal_balance}</td>
                      <td><span className={`finance-coa-status finance-coa-status-${a.status}`}>{a.status}</span></td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="data-table-message">No accounts have been configured yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === "periods" && (
        <>
          {canManage && (
            <section className="institution-admin-panel">
              <h3>Create Financial Period</h3>
              <div className="institution-form-grid">
                <FormField
                  label="Period name"
                  htmlFor="finance-period-name"
                  required
                >
                  <Input
                    value={period.name}
                    onChange={(e) =>
                      setPeriod((v) => ({ ...v, name: e.target.value }))
                    }
                    placeholder="FY 2026-27"
                  />
                </FormField>
                <FormField
                  label="Start date"
                  htmlFor="finance-period-starts-on"
                  required
                >
                  <Input
                    type="date"
                    value={period.starts_on}
                    onChange={(e) =>
                      setPeriod((v) => ({ ...v, starts_on: e.target.value }))
                    }
                  />
                </FormField>
                <FormField
                  label="End date"
                  htmlFor="finance-period-ends-on"
                  required
                >
                  <Input
                    type="date"
                    value={period.ends_on}
                    onChange={(e) =>
                      setPeriod((v) => ({ ...v, ends_on: e.target.value }))
                    }
                  />
                </FormField>
              </div>
              <Button
                disabled={!period.name || !period.starts_on || !period.ends_on}
                onClick={() =>
                  run(async () => {
                    await financeAccountingService.createPeriod(period);
                    setPeriod({ name: "", starts_on: "", ends_on: "" });
                  }, "Financial period created.")
                }
              >
                <CalendarDays size={16} /> Create Period
              </Button>
            </section>
          )}
          <section className="institution-admin-panel">
            <h3>Financial Periods</h3>
            <div className="finance-table-wrap">
              <table className="finance-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {periods.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td>{p.starts_on.slice(0, 10)}</td>
                      <td>{p.ends_on.slice(0, 10)}</td>
                      <td>{p.status}</td>
                      <td>
                        {p.status === "open" && canManage && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              run(
                                () =>
                                  financeAccountingService.closePeriod(p.id),
                                "Period closed.",
                              )
                            }
                          >
                            <Lock size={14} /> Close
                          </Button>
                        )}
                        {p.status === "closed" && canManage && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              run(
                                () =>
                                  financeAccountingService.reopenPeriod(p.id),
                                "Period reopened.",
                              )
                            }
                          >
                            <RefreshCw size={14} /> Reopen
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === "journals" && (
        <>
          {canManage && (
            <section className="institution-admin-panel">
              <h3>Create Draft Journal Entry</h3>
              <p className="finance-muted">
                Enter at least two lines. Each line must be either debit or
                credit; total debits must equal total credits.
              </p>
              <div className="institution-form-grid">
                <FormField
                  label="Financial period"
                  htmlFor="finance-journal-period"
                  required
                >
                  <Select
                    className="filter-select"
                    value={journal.financial_period_id}
                    onChange={(e) =>
                      setJournal((v) => ({
                        ...v,
                        financial_period_id: e.target.value,
                      }))
                    }
                  >
                    <option value="">Select period</option>
                    {periods
                      .filter((p) => p.status === "open")
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </Select>
                </FormField>
                <FormField
                  label="Entry date"
                  htmlFor="finance-journal-date"
                  required
                >
                  <Input
                    type="date"
                    value={journal.entry_date}
                    onChange={(e) =>
                      setJournal((v) => ({ ...v, entry_date: e.target.value }))
                    }
                  />
                </FormField>
                <FormField
                  label="Description"
                  htmlFor="finance-journal-description"
                  required
                >
                  <Input
                    value={journal.description}
                    onChange={(e) =>
                      setJournal((v) => ({ ...v, description: e.target.value }))
                    }
                    placeholder="Record tuition fee receipt"
                  />
                </FormField>
              </div>
              {journal.lines.map((line, index) => (
                <div className="institution-form-grid" key={index}>
                  <FormField
                    label={`Line ${index + 1} account`}
                    htmlFor={`finance-journal-line-${index + 1}-account`}
                    required
                  >
                    <Select
                      className="filter-select"
                      value={line.finance_account_id}
                      onChange={(e) =>
                        setJournal((v) => ({
                          ...v,
                          lines: v.lines.map((x, i) =>
                            i === index
                              ? { ...x, finance_account_id: e.target.value }
                              : x,
                          ),
                        }))
                      }
                    >
                      <option value="">Select account</option>
                      {accounts
                        .filter((a) => a.status === "active")
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} — {a.name}
                          </option>
                        ))}
                    </Select>
                  </FormField>
                  <FormField
                    label="Debit (₹)"
                    htmlFor={`finance-journal-line-${index + 1}-debit`}
                  >
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.debit}
                      onChange={(e) =>
                        setJournal((v) => ({
                          ...v,
                          lines: v.lines.map((x, i) =>
                            i === index
                              ? {
                                  ...x,
                                  debit: e.target.value,
                                  credit: e.target.value ? "0" : x.credit,
                                }
                              : x,
                          ),
                        }))
                      }
                    />
                  </FormField>
                  <FormField
                    label="Credit (₹)"
                    htmlFor={`finance-journal-line-${index + 1}-credit`}
                  >
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.credit}
                      onChange={(e) =>
                        setJournal((v) => ({
                          ...v,
                          lines: v.lines.map((x, i) =>
                            i === index
                              ? {
                                  ...x,
                                  credit: e.target.value,
                                  debit: e.target.value ? "0" : x.debit,
                                }
                              : x,
                          ),
                        }))
                      }
                    />
                  </FormField>
                </div>
              ))}
              <div className="institution-directory-toolbar">
                <Button
                  variant="secondary"
                  onClick={() =>
                    setJournal((v) => ({
                      ...v,
                      lines: [
                        ...v.lines,
                        { finance_account_id: "", debit: "", credit: "" },
                      ],
                    }))
                  }
                >
                  <Plus size={15} /> Add line
                </Button>
                <Button
                  disabled={
                    !journal.financial_period_id ||
                    !journal.entry_date ||
                    !journal.description.trim() ||
                    journal.lines.some((l) => !l.finance_account_id) ||
                    journal.lines.length < 2
                  }
                  onClick={() =>
                    run(async () => {
                      await financeAccountingService.createJournal({
                        financial_period_id: Number(
                          journal.financial_period_id,
                        ),
                        entry_date: journal.entry_date,
                        description: journal.description,
                        lines: journal.lines.map((l) => ({
                          finance_account_id: Number(l.finance_account_id),
                          debit: Number(l.debit || 0),
                          credit: Number(l.credit || 0),
                        })),
                      });
                      setJournal({
                        financial_period_id: "",
                        entry_date: "",
                        description: "",
                        lines: [
                          { finance_account_id: "", debit: "", credit: "" },
                          { finance_account_id: "", debit: "", credit: "" },
                        ],
                      });
                    }, "Draft journal created.")
                  }
                >
                  Save Draft
                </Button>
              </div>
            </section>
          )}
          <section className="institution-admin-panel">
            <h3>Journal Register</h3>
            <div className="finance-table-wrap">
              <table className="finance-table">
                <thead>
                  <tr>
                    <th>Number</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Period</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {journals.map((j) => (
                    <tr key={j.id}>
                      <td>{j.entry_number}</td>
                      <td>{j.entry_date.slice(0, 10)}</td>
                      <td>{j.description}</td>
                      <td>{j.period?.name ?? "—"}</td>
                      <td>{j.status}</td>
                      <td>
                        {canPost && j.status === "draft" && (
                          <Button
                            size="sm"
                            onClick={() =>
                              run(
                                () =>
                                  financeAccountingService.postJournal(j.id),
                                "Journal posted.",
                              )
                            }
                          >
                            <Send size={14} /> Post
                          </Button>
                        )}
                        {canPost && j.status === "posted" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              const reason = window.prompt(
                                "Enter the reason for reversing this journal entry:",
                              );
                              if (reason?.trim())
                                void run(
                                  () =>
                                    financeAccountingService.reverseJournal(
                                      j.id,
                                      reason.trim(),
                                    ),
                                  "Journal reversed.",
                                );
                            }}
                          >
                            <Layout size={14} /> Reverse
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === "trial" && (
        <>
          <section className="institution-admin-panel">
            <h3>Trial Balance</h3>
            <FormField
              label="Financial period"
              htmlFor="finance-trial-period"
              required
            >
              <Select
                className="filter-select"
                value={trialPeriod}
                onChange={(e) => setTrialPeriod(e.target.value)}
              >
                <option value="">Select period</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </FormField>
            {trialQ.isLoading && <Spinner size={18} />}
            {trialQ.data && (
              <>
                <div className="finance-table-wrap">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Account</th>
                        <th>Type</th>
                        <th>Debit</th>
                        <th>Credit</th>
                        <th>Net balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(
                        trialQ.data as {
                          accounts: Array<{
                            id: number;
                            code: string;
                            name: string;
                            account_type: string;
                            debit_total: string;
                            credit_total: string;
                            balance: number;
                          }>;
                        }
                      ).accounts.map((a) => (
                        <tr key={a.id}>
                          <td>{a.code}</td>
                          <td>{a.name}</td>
                          <td>{a.account_type}</td>
                          <td>
                            ₹{Number(a.debit_total).toLocaleString("en-IN")}
                          </td>
                          <td>
                            ₹{Number(a.credit_total).toLocaleString("en-IN")}
                          </td>
                          <td>
                            ₹{Math.abs(a.balance).toLocaleString("en-IN")}{" "}
                            {a.balance < 0 ? "Cr" : "Dr"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="finance-muted">
                  Total debits: ₹
                  {Number(
                    (trialQ.data as { totals: { debit: number } }).totals.debit,
                  ).toLocaleString("en-IN")}{" "}
                  · Total credits: ₹
                  {Number(
                    (trialQ.data as { totals: { credit: number } }).totals
                      .credit,
                  ).toLocaleString("en-IN")}
                </p>
              </>
            )}
          </section>
        </>
      )}

      {tab === "statements" && (
        <>
          <section className="institution-admin-panel">
            <h3>Financial Statements</h3>
            <FormField
              label="Financial period"
              htmlFor="finance-statement-period"
              required
            >
              <Select
                className="filter-select"
                value={statementPeriod}
                onChange={(e) => setStatementPeriod(e.target.value)}
              >
                <option value="">Select period</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </FormField>
            {statementsQ.isLoading && <Spinner size={18} />}
            {statementsQ.data && (
              <>
                <div className="finance-table-wrap">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Account</th>
                        <th>Type</th>
                        <th>Debit</th>
                        <th>Credit</th>
                        <th>Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ...statementsQ.data.income_and_expenditure.revenues,
                        ...statementsQ.data.income_and_expenditure.expenses,
                      ].map((a) => (
                        <tr key={String(a.id)}>
                          <td>{a.code}</td>
                          <td>{a.name}</td>
                          <td>{a.account_type}</td>
                          <td>
                            ₹
                            {Number(a.debit_total || 0).toLocaleString("en-IN")}
                          </td>
                          <td>
                            ₹
                            {Number(a.credit_total || 0).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td>
                            ₹{Number(a.net_amount || 0).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                      {[
                        ...statementsQ.data.balance_sheet.assets,
                        ...statementsQ.data.balance_sheet.liabilities,
                        ...statementsQ.data.balance_sheet.equity,
                      ].map((a) => (
                        <tr key={String(a.id)}>
                          <td>{a.code}</td>
                          <td>{a.name}</td>
                          <td>{a.account_type}</td>
                          <td>
                            ₹
                            {Number(a.debit_total || 0).toLocaleString("en-IN")}
                          </td>
                          <td>
                            ₹
                            {Number(a.credit_total || 0).toLocaleString(
                              "en-IN",
                            )}
                          </td>
                          <td>
                            ₹{Number(a.net_amount || 0).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="finance-table-wrap">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Income &amp; Expenditure</th>
                        <th>Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Total revenue</td>
                        <td>
                          {Number(
                            statementsQ.data.income_and_expenditure
                              .total_revenue || 0,
                          ).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td>Total expense</td>
                        <td>
                          {Number(
                            statementsQ.data.income_and_expenditure
                              .total_expense || 0,
                          ).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Net surplus</strong>
                        </td>
                        <td>
                          <strong>
                            {Number(
                              statementsQ.data.income_and_expenditure
                                .net_surplus || 0,
                            ).toLocaleString("en-IN")}
                          </strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="finance-table-wrap">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Balance Sheet</th>
                        <th>Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Total assets</td>
                        <td>
                          {Number(
                            statementsQ.data.balance_sheet.total_assets || 0,
                          ).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td>Total liabilities</td>
                        <td>
                          {Number(
                            statementsQ.data.balance_sheet.total_liabilities ||
                              0,
                          ).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td>Total equity</td>
                        <td>
                          {Number(
                            statementsQ.data.balance_sheet.total_equity || 0,
                          ).toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Total equity &amp; surplus</strong>
                        </td>
                        <td>
                          <strong>
                            {Number(
                              statementsQ.data.balance_sheet
                                .total_equity_and_surplus || 0,
                            ).toLocaleString("en-IN")}
                          </strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {tab === "reconciliation" && (
        <>
          <section className="institution-admin-panel">
            <h3>Finance Reconciliation</h3>
            <p className="finance-muted">
              Compares fee collections/refunds against posted general ledger
              credits to verify ledger integrity.
            </p>
            {reconciliationQ.isLoading && <Spinner size={18} />}
            {reconciliationQ.data && (
              <div className="finance-table-wrap">
                <table className="finance-table">
                  <thead>
                    <tr>
                      <th>Measure</th>
                      <th>Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Fee collections total</td>
                      <td>
                        {Number(
                          reconciliationQ.data.fee_collections_total || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr>
                      <td>Fee refunds total</td>
                      <td>
                        {Number(
                          reconciliationQ.data.fee_refunds_total || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr>
                      <td>Net fee collections</td>
                      <td>
                        {Number(
                          reconciliationQ.data.net_fee_collections || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr>
                      <td>GL posted debits</td>
                      <td>
                        {Number(
                          reconciliationQ.data.gl_posted_debits || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr>
                      <td>GL posted credits</td>
                      <td>
                        {Number(
                          reconciliationQ.data.gl_posted_credits || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    <tr>
                      <td>GL balanced</td>
                      <td>{String(reconciliationQ.data.gl_balanced)}</td>
                    </tr>
                    <tr>
                      <td>Collection vs GL variance</td>
                      <td>
                        {Number(
                          reconciliationQ.data.collection_vs_gl_variance || 0,
                        ).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
export default FinanceAccountingPage;
