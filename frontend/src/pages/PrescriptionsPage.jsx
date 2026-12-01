import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Eye,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateTime } from '../utils/format';
import Modal from '../components/Modal';

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isPharmacist = user?.role === 'PHARMACIST';

  const [prescriptions, setPrescriptions] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [submitOpen, setSubmitOpen] = useState(false);
  const [detailRx, setDetailRx] = useState(null);
  const [decisionModal, setDecisionModal] = useState(null); // { rx, action: 'verify' | 'reject' }
  const [decisionRemarks, setDecisionRemarks] = useState('');

  const [form, setForm] = useState({
    customerName: user?.role === 'CUSTOMER' ? user.fullName : '',
    customerPhone: '',
    doctorName: '',
    issueDate: new Date().toISOString().slice(0, 10),
    remarks: '',
    items: [{ medicineId: '', dosage: '1 tab twice daily', prescribedQuantity: 10, instructions: 'After meals' }],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rxRes, medRes] = await Promise.all([
        api.get('/prescriptions', {
          params: {
            keyword: keyword.trim() || undefined,
            status: statusFilter || undefined,
          },
        }),
        api.get('/medicines'),
      ]);
      setPrescriptions(rxRes.data);
      setMedicines(medRes.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load prescriptions'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const addItemRow = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { medicineId: medicines[0]?.id ? String(medicines[0].id) : '', dosage: '', prescribedQuantity: 1, instructions: '' },
      ],
    }));
  };

  const updateItemRow = (index, field, value) => {
    setForm((prev) => {
      const next = [...prev.items];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, items: next };
    });
  };

  const removeItemRow = (index) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmitPrescription = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        customerName: form.customerName || user.fullName,
        customerPhone: form.customerPhone,
        doctorName: form.doctorName,
        issueDate: form.issueDate,
        remarks: form.remarks,
        items: form.items.map((it) => ({
          medicineId: Number(it.medicineId),
          dosage: it.dosage,
          prescribedQuantity: Number(it.prescribedQuantity),
          instructions: it.instructions,
        })),
      };
      await api.post('/prescriptions', payload);
      showToast('Prescription submitted and queued for pharmacist verification.', 'success');
      setSubmitOpen(false);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to submit prescription'), 'error');
    }
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!decisionModal) return;
    try {
      const endpoint = `/prescriptions/${decisionModal.rx.id}/${decisionModal.action}`;
      await api.post(endpoint, { remarks: decisionRemarks });
      showToast(
        `Prescription ${decisionModal.rx.prescriptionCode} ${
          decisionModal.action === 'verify' ? 'verified' : 'rejected'
        }.`,
        decisionModal.action === 'verify' ? 'success' : 'info'
      );
      setDecisionModal(null);
      setDecisionRemarks('');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Verification decision failed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Prescription Management
          </h2>
          <p className="text-sm text-slate-500">
            Submit clinical prescriptions and enforce pharmacist-only verification before dispensing
          </p>
        </div>

        <button
          onClick={() => {
            setForm({
              customerName: user?.role === 'CUSTOMER' ? user.fullName : '',
              customerPhone: '',
              doctorName: '',
              issueDate: new Date().toISOString().slice(0, 10),
              remarks: '',
              items: [
                {
                  medicineId: medicines[0]?.id ? String(medicines[0].id) : '',
                  dosage: '1 tab twice daily',
                  prescribedQuantity: 10,
                  instructions: 'After meals',
                },
              ],
            });
            setSubmitOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Submit Prescription
        </button>
      </div>

      {/* Role Policy Banner */}
      <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 flex items-center gap-3 text-xs text-sky-900">
        <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0" />
        <span>
          <strong>Clinical Authorization Rule:</strong> Only users with the{' '}
          <span className="font-bold">PHARMACIST</span> role can verify or reject prescriptions.
          Prescription-required medicines cannot be sold in POS without a{' '}
          <span className="font-bold">VERIFIED</span> prescription.
          {!isPharmacist && ' (Log in as pharmacist / pharma123 to perform verification.)'}
        </span>
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by Prescription ID (RX-...), Customer Name, or Doctor Name..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-sky-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending Review</option>
          <option value="VERIFIED">Verified</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {/* Prescriptions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Prescription ID</th>
                <th className="py-3.5 px-4 font-semibold">Customer</th>
                <th className="py-3.5 px-4 font-semibold">Doctor</th>
                <th className="py-3.5 px-4 font-semibold">Medicines</th>
                <th className="py-3.5 px-4 font-semibold">Issue Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading prescriptions...
                  </td>
                </tr>
              ) : prescriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No prescriptions found.
                  </td>
                </tr>
              ) : (
                prescriptions.map((rx) => (
                  <tr key={rx.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-bold text-sky-700">
                        {rx.prescriptionCode}
                      </span>
                      <p className="text-[11px] text-slate-400">#{rx.id}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{rx.customerName}</p>
                      <p className="text-xs text-slate-500">{rx.customerPhone || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{rx.doctorName}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {rx.items?.map((i) => `${i.medicineName} (x${i.prescribedQuantity})`).join(', ')}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{formatDate(rx.issueDate)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          rx.status === 'VERIFIED'
                            ? 'bg-teal-100 text-teal-800'
                            : rx.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {rx.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setDetailRx(rx)}
                          title="View Details"
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isPharmacist && rx.status !== 'VERIFIED' && (
                          <button
                            onClick={() => {
                              setDecisionModal({ rx, action: 'verify' });
                              setDecisionRemarks('Verified clinical prescription.');
                            }}
                            title="Verify Prescription"
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 hover:bg-teal-100 px-2.5 py-1 text-xs font-semibold text-teal-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verify
                          </button>
                        )}
                        {isPharmacist && rx.status !== 'REJECTED' && (
                          <button
                            onClick={() => {
                              setDecisionModal({ rx, action: 'reject' });
                              setDecisionRemarks('');
                            }}
                            title="Reject Prescription"
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submit Prescription Modal */}
      <Modal
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        title="Submit New Prescription"
        subtitle="Record doctor details and prescribed medicines"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmitPrescription} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                disabled={user?.role === 'CUSTOMER'}
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer Phone
              </label>
              <input
                type="text"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                placeholder="+91-9876543210"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Doctor Name *
              </label>
              <input
                type="text"
                required
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                placeholder="e.g. Dr. Rajesh Kulkarni (MD)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Issue Date *
              </label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Prescribed Medicines
              </label>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Medicine
              </button>
            </div>
            <div className="space-y-2.5">
              {form.items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200"
                >
                  <select
                    required
                    value={item.medicineId}
                    onChange={(e) => updateItemRow(idx, 'medicineId', e.target.value)}
                    className="sm:col-span-4 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="">Select Medicine</option>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.medicineCode})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Dosage (e.g. 1-0-1)"
                    value={item.dosage}
                    onChange={(e) => updateItemRow(idx, 'dosage', e.target.value)}
                    className="sm:col-span-3 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Qty"
                    value={item.prescribedQuantity}
                    onChange={(e) => updateItemRow(idx, 'prescribedQuantity', e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Instructions"
                    value={item.instructions}
                    onChange={(e) => updateItemRow(idx, 'instructions', e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  />
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={form.items.length <= 1}
                      onClick={() => removeItemRow(idx)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks</label>
            <textarea
              rows={2}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Clinical notes or patient instructions..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSubmitOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Submit Prescription
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailRx)}
        onClose={() => setDetailRx(null)}
        title={detailRx ? `Prescription ${detailRx.prescriptionCode}` : ''}
        subtitle={detailRx ? `Issued ${formatDate(detailRx.issueDate)} by ${detailRx.doctorName}` : ''}
      >
        {detailRx && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs">
              <div>
                <p className="text-slate-400 font-semibold uppercase">Customer</p>
                <p className="font-bold text-slate-900 mt-0.5">{detailRx.customerName}</p>
                <p className="text-slate-500">{detailRx.customerPhone || '—'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold uppercase">Verification Status</p>
                <p className="font-bold text-slate-900 mt-0.5">{detailRx.status}</p>
                {detailRx.verifiedByName && (
                  <p className="text-slate-500">
                    By {detailRx.verifiedByName} ({formatDateTime(detailRx.verifiedAt)})
                  </p>
                )}
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Medicine</th>
                    <th className="py-2.5 px-3">Dosage</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailRx.items?.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {it.medicineName} ({it.medicineCode})
                      </td>
                      <td className="py-2.5 px-3">{it.dosage || '—'}</td>
                      <td className="py-2.5 px-3 text-right font-bold">{it.prescribedQuantity}</td>
                      <td className="py-2.5 px-3 text-slate-500">{it.instructions || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {detailRx.remarks && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                <span className="font-bold">Remarks: </span>
                {detailRx.remarks}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Verify / Reject Modal */}
      <Modal
        open={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={
          decisionModal?.action === 'verify'
            ? `Verify ${decisionModal?.rx?.prescriptionCode}`
            : `Reject ${decisionModal?.rx?.prescriptionCode}`
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDecisionSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pharmacist Remarks {decisionModal?.action === 'reject' ? '*' : '(optional)'}
            </label>
            <textarea
              rows={3}
              required={decisionModal?.action === 'reject'}
              value={decisionRemarks}
              onChange={(e) => setDecisionRemarks(e.target.value)}
              placeholder="Enter verification or rejection reason..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionModal(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`rounded-xl px-5 py-2 text-xs font-semibold text-white cursor-pointer ${
                decisionModal?.action === 'verify'
                  ? 'bg-teal-600 hover:bg-teal-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              Confirm {decisionModal?.action === 'verify' ? 'Verification' : 'Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
