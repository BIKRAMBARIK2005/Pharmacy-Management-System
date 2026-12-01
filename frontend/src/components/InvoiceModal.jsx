import { Printer, X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/format';

export default function InvoiceModal({ bill, onClose }) {
  if (!bill) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="print-only-container w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Top Action Bar (Hidden in print) */}
        <div className="no-print flex items-center justify-between bg-slate-900 px-6 py-3.5 text-white">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-teal-400" />
            <span>Tax Invoice Preview — {bill.invoiceNumber}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-500 hover:bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="p-8 space-y-6 text-slate-800">
          {/* Pharmacy Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 to-teal-500 flex items-center justify-center text-white font-extrabold text-lg">
                  M+
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    MedCore Pharmacy &amp; Healthcare
                  </h2>
                  <p className="text-xs text-slate-500">
                    Licensed Retail &amp; Clinical Dispensing Pharmacy
                  </p>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-500 space-y-0.5">
                <p>24 Health Avenue, Sector 5, Bhubaneswar, Odisha - 751024</p>
                <p>Phone: +91-674-2550199 | Email: care@medcorepms.com</p>
                <p>Drug License: DL-OD-2026-88421 | GSTIN: 21AABCM9988K1Z4</p>
              </div>
            </div>

            <div className="sm:text-right bg-sky-50/70 border border-sky-100 rounded-xl px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Tax Invoice
              </p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                {bill.invoiceNumber}
              </p>
              <p className="text-xs text-slate-600 mt-1">{formatDateTime(bill.billedAt)}</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                {bill.paymentStatus} • {bill.paymentMode}
              </span>
            </div>
          </div>

          {/* Customer & Prescription Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs">
            <div>
              <p className="font-semibold uppercase tracking-wider text-slate-400 text-[10px]">
                Billed To
              </p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{bill.customerName}</p>
              <p className="text-slate-600 mt-0.5">
                Phone: {bill.customerPhone || 'Walk-in Customer'}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-semibold uppercase tracking-wider text-slate-400 text-[10px]">
                Dispensing Details
              </p>
              <p className="text-slate-700 mt-0.5">
                Billed By: <span className="font-semibold">{bill.billedByName || 'Staff'}</span>
              </p>
              {bill.prescriptionCode ? (
                <p className="text-teal-700 font-semibold mt-0.5 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Rx: {bill.prescriptionCode}
                </p>
              ) : (
                <p className="text-slate-500 mt-0.5">OTC / Non-Prescription Sale</p>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Medicine</th>
                  <th className="py-2.5 px-3 font-semibold">Batch</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Qty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bill.items?.map((item, idx) => (
                  <tr key={item.id || idx} className="text-slate-700">
                    <td className="py-2.5 px-3 text-xs text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{item.medicineName}</td>
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500">
                      {item.batchNumber}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-2">
            <div className="text-xs text-slate-500 max-w-xs space-y-1">
              <p className="font-semibold text-slate-700">Important Pharmacy Notice:</p>
              <p>
                Please verify medicine dosage and expiry prior to consumption. Prescription drugs
                are dispensed strictly against verified physician orders.
              </p>
            </div>
            <div className="w-full sm:w-64 space-y-2 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium">{formatCurrency(bill.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="font-medium text-teal-600">
                  -{formatCurrency(bill.discount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST / Tax</span>
                <span className="font-medium">{formatCurrency(bill.tax)}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-extrabold text-slate-900">
                <span>Total Paid</span>
                <span className="text-sky-700">{formatCurrency(bill.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-200 pt-4 text-center text-xs text-slate-400">
            Thank you for choosing MedCore Pharmacy. Wishing you good health!
          </div>
        </div>
      </div>
    </div>
  );
}
