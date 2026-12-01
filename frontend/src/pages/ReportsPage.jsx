import { useEffect, useState, useCallback } from 'react';
import {
  Calendar,
  BarChart3,
  Package,
  AlertTriangle,
  Clock,
  ClipboardList,
  Receipt,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api, { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

const REPORT_TABS = [
  { key: 'daily', label: 'Daily Sales', icon: Calendar },
  { key: 'monthly', label: 'Monthly Sales', icon: BarChart3 },
  { key: 'inventory', label: 'Inventory', icon: Package },
  { key: 'lowStock', label: 'Low Stock', icon: AlertTriangle },
  { key: 'expiry', label: 'Expiry', icon: Clock },
  { key: 'purchases', label: 'Purchase History', icon: ClipboardList },
  { key: 'transactions', label: 'Transaction History', icon: Receipt },
];

export default function ReportsPage() {
  const { showToast } = useToast();
  const now = new Date();

  const [tab, setTab] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(now.toISOString().slice(0, 10));
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      if (tab === 'daily') {
        res = await api.get('/reports/daily-sales', { params: { date: selectedDate } });
      } else if (tab === 'monthly') {
        res = await api.get('/reports/monthly-sales', { params: { year, month } });
      } else if (tab === 'inventory') {
        res = await api.get('/reports/inventory');
      } else if (tab === 'lowStock') {
        res = await api.get('/reports/low-stock');
      } else if (tab === 'expiry') {
        res = await api.get('/reports/expiry');
      } else if (tab === 'purchases') {
        res = await api.get('/reports/purchases');
      } else {
        res = await api.get('/reports/transactions');
      }
      setReportData(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load report'), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, selectedDate, year, month]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Reports &amp; Analytics
          </h2>
          <p className="text-sm text-slate-500">
            Generate daily/monthly revenue, inventory valuation, expiry, and audit reports from MySQL
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs cursor-pointer"
        >
          <Printer className="w-4 h-4 text-sky-600" />
          Print Current Report
        </button>
      </div>

      {/* Report Selector Tabs */}
      <div className="no-print flex flex-wrap gap-2 bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs">
        {REPORT_TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Date / Month Pickers */}
      {(tab === 'daily' || tab === 'monthly') && (
        <div className="no-print bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center gap-4">
          {tab === 'daily' ? (
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600">Select Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Month:</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm bg-white"
                >
                  {[...Array(12)].map((_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {new Date(2026, idx, 1).toLocaleString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Year:</label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-24 rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Report Content */}
      {loading || !reportData ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          Generating report...
        </div>
      ) : (
        <div className="space-y-6">
          {tab === 'daily' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <SummaryCard label="Report Date" value={formatDate(reportData.date)} />
                <SummaryCard label="Transactions" value={reportData.transactionCount} />
                <SummaryCard
                  label="Total Revenue"
                  value={formatCurrency(reportData.totalRevenue)}
                  highlight
                />
                <SummaryCard
                  label="Cash / UPI / Card"
                  value={`${formatCurrency(reportData.revenueByPaymentMode?.CASH)} / ${formatCurrency(
                    reportData.revenueByPaymentMode?.UPI
                  )} / ${formatCurrency(reportData.revenueByPaymentMode?.CARD)}`}
                />
              </div>
              <TransactionsTable rows={reportData.transactions || []} />
            </>
          )}

          {tab === 'monthly' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard
                  label="Period"
                  value={`${new Date(reportData.year, reportData.month - 1, 1).toLocaleString(
                    'en-US',
                    { month: 'long' }
                  )} ${reportData.year}`}
                />
                <SummaryCard label="Total Bills" value={reportData.transactionCount} />
                <SummaryCard
                  label="Monthly Revenue"
                  value={formatCurrency(reportData.totalRevenue)}
                  highlight
                />
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Day-by-Day Revenue Breakdown
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.dailyBreakdown || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => [formatCurrency(val), 'Revenue']} />
                      <Bar dataKey="revenue" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <TransactionsTable rows={reportData.transactions || []} />
            </>
          )}

          {tab === 'inventory' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard label="Total Medicine SKUs" value={reportData.totalSkus} />
                <SummaryCard label="Total Stock Units" value={reportData.totalUnits} />
                <SummaryCard
                  label="Inventory Stock Value"
                  value={formatCurrency(reportData.totalStockValue)}
                  highlight
                />
              </div>
              <MedicinesReportTable rows={reportData.medicines || []} />
            </>
          )}

          {tab === 'lowStock' && (
            <>
              <SummaryCard
                label="Low-Stock Medicines Requiring Reorder"
                value={Array.isArray(reportData) ? reportData.length : 0}
                highlight
              />
              <MedicinesReportTable rows={Array.isArray(reportData) ? reportData : []} />
            </>
          )}

          {tab === 'expiry' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <SummaryCard
                  label="Alert Window"
                  value={`Next ${reportData.nearExpiryDaysThreshold} Days`}
                />
                <SummaryCard label="Expired Medicines" value={reportData.expiredCount} highlight />
                <SummaryCard label="Near-Expiry Medicines" value={reportData.nearExpiryCount} />
              </div>
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-rose-700">Expired Medicines</h3>
                <MedicinesReportTable rows={reportData.expiredMedicines || []} />
                <h3 className="text-sm font-bold text-orange-700 pt-2">Near-Expiry Medicines</h3>
                <MedicinesReportTable rows={reportData.nearExpiryMedicines || []} />
              </div>
            </>
          )}

          {tab === 'purchases' && (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="py-3 px-4">PO #</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4">Invoice #</th>
                      <th className="py-3 px-4">Order Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(Array.isArray(reportData) ? reportData : []).map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-mono text-xs font-bold text-sky-700">
                          {p.purchaseNumber}
                        </td>
                        <td className="py-3 px-4 font-medium">{p.supplierName}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">{p.invoiceNumber}</td>
                        <td className="py-3 px-4 text-xs">{formatDate(p.orderDate)}</td>
                        <td className="py-3 px-4 text-xs font-bold">{p.status}</td>
                        <td className="py-3 px-4 text-right font-bold">
                          {formatCurrency(p.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'transactions' && (
            <TransactionsTable rows={Array.isArray(reportData) ? reportData : []} />
          )}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, highlight }) {
  return (
    <div
      className={`rounded-2xl border p-4 shadow-xs ${
        highlight
          ? 'bg-gradient-to-br from-sky-50 to-teal-50 border-sky-200'
          : 'bg-white border-slate-200/80'
      }`}
    >
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
      <p className="text-xl font-extrabold text-slate-900 mt-1">{value}</p>
    </div>
  );
}

function TransactionsTable({ rows }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="py-3 px-4">Invoice #</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Date &amp; Time</th>
              <th className="py-3 px-4">Payment Mode</th>
              <th className="py-3 px-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400">
                  No transactions in this period.
                </td>
              </tr>
            ) : (
              rows.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-sky-700">
                    {b.invoiceNumber}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{b.customerName}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{formatDateTime(b.billedAt)}</td>
                  <td className="py-3 px-4 text-xs font-semibold">{b.paymentMode}</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">
                    {formatCurrency(b.totalAmount)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MedicinesReportTable({ rows }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Medicine</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Batch</th>
              <th className="py-3 px-4 text-right">Qty</th>
              <th className="py-3 px-4 text-right">Price</th>
              <th className="py-3 px-4">Expiry</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">
                  No matching medicine records.
                </td>
              </tr>
            ) : (
              rows.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-sky-700">
                    {m.medicineCode}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{m.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{m.categoryName}</td>
                  <td className="py-3 px-4 font-mono text-xs">{m.batchNumber}</td>
                  <td className="py-3 px-4 text-right font-bold">{m.quantity}</td>
                  <td className="py-3 px-4 text-right">{formatCurrency(m.price)}</td>
                  <td className="py-3 px-4 text-xs">{formatDate(m.expiryDate)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
