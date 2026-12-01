import { useEffect, useState, useCallback } from 'react';
import { Search, Printer, Receipt } from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateTime } from '../utils/format';
import InvoiceModal from '../components/InvoiceModal';

export default function InvoicesPage() {
  const { showToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [selectedBill, setSelectedBill] = useState(null);

  const loadBills = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bills', {
        params: {
          keyword: keyword.trim() || undefined,
          paymentMode: paymentMode || undefined,
        },
      });
      setBills(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load invoices'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, paymentMode]);

  useEffect(() => {
    const t = setTimeout(loadBills, 200);
    return () => clearTimeout(t);
  }, [loadBills]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Invoices &amp; Sales History
        </h2>
        <p className="text-sm text-slate-500">
          Search completed transactions and open printable pharmacy tax invoices
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by Invoice Number (INV-...) or Customer Name..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>
        <select
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-sky-500 focus:outline-none"
        >
          <option value="">All Payment Modes</option>
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="CARD">Card</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Invoice #</th>
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Items</th>
                <th className="py-3.5 px-4 font-semibold">Payment</th>
                <th className="py-3.5 px-4 font-semibold">Date &amp; Time</th>
                <th className="py-3.5 px-4 font-semibold text-right">Total</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading invoices...
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                bills.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-sky-700">
                        <Receipt className="w-3.5 h-3.5" />
                        {b.invoiceNumber}
                      </span>
                      {b.prescriptionCode && (
                        <p className="text-[11px] text-teal-700 font-medium">
                          Rx: {b.prescriptionCode}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{b.customerName}</p>
                      <p className="text-xs text-slate-500">{b.customerPhone || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {b.items?.length || 0} item(s)
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {b.paymentMode}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatDateTime(b.billedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                      {formatCurrency(b.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedBill(b)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 transition cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        View / Print
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InvoiceModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
    </div>
  );
}
