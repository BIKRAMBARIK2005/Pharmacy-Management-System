import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  PackageCheck,
  Eye,
  XCircle,
  Trash2,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import Modal from '../components/Modal';

export default function PurchasesPage() {
  const { showToast } = useToast();

  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailPo, setDetailPo] = useState(null);

  const [form, setForm] = useState({
    supplierId: '',
    invoiceNumber: '',
    orderDate: new Date().toISOString().slice(0, 10),
    notes: '',
    receiveImmediately: false,
    items: [{ medicineId: '', quantity: 20, unitCost: '' }],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [poRes, supRes, medRes] = await Promise.all([
        api.get('/purchases', {
          params: {
            keyword: keyword.trim() || undefined,
            status: statusFilter || undefined,
          },
        }),
        api.get('/suppliers'),
        api.get('/medicines'),
      ]);
      setPurchases(poRes.data);
      setSuppliers(supRes.data);
      setMedicines(medRes.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load purchases'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const openCreateModal = () => {
    const firstMed = medicines[0];
    setForm({
      supplierId: suppliers[0]?.id ? String(suppliers[0].id) : '',
      invoiceNumber: `SUP-INV-${Math.floor(1000 + Math.random() * 9000)}`,
      orderDate: new Date().toISOString().slice(0, 10),
      notes: '',
      receiveImmediately: false,
      items: [
        {
          medicineId: firstMed?.id ? String(firstMed.id) : '',
          quantity: 20,
          unitCost: firstMed ? String((Number(firstMed.price) * 0.7).toFixed(2)) : '10.00',
        },
      ],
    });
    setCreateOpen(true);
  };

  const addItem = () => {
    const firstMed = medicines[0];
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          medicineId: firstMed?.id ? String(firstMed.id) : '',
          quantity: 10,
          unitCost: firstMed ? String((Number(firstMed.price) * 0.7).toFixed(2)) : '10.00',
        },
      ],
    }));
  };

  const updateItem = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.items];
      next[idx] = { ...next[idx], [field]: val };
      if (field === 'medicineId') {
        const med = medicines.find((m) => String(m.id) === String(val));
        if (med) {
          next[idx].unitCost = String((Number(med.price) * 0.7).toFixed(2));
        }
      }
      return { ...prev, items: next };
    });
  };

  const removeItem = (idx) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        supplierId: Number(form.supplierId),
        invoiceNumber: form.invoiceNumber,
        orderDate: form.orderDate,
        notes: form.notes,
        receiveImmediately: form.receiveImmediately,
        items: form.items.map((it) => ({
          medicineId: Number(it.medicineId),
          quantity: Number(it.quantity),
          unitCost: Number(it.unitCost),
        })),
      };
      const { data } = await api.post('/purchases', payload);
      showToast(
        form.receiveImmediately
          ? `Purchase ${data.purchaseNumber} created & stock added to inventory!`
          : `Purchase order ${data.purchaseNumber} created.`,
        'success'
      );
      setCreateOpen(false);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create purchase order'), 'error');
    }
  };

  const handleReceive = async (po) => {
    if (!window.confirm(`Receive stock for ${po.purchaseNumber}? This will update medicine quantities.`)) {
      return;
    }
    try {
      await api.post(`/purchases/${po.id}/receive`);
      showToast(`Stock received for ${po.purchaseNumber}. Inventory updated!`, 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to receive stock'), 'error');
    }
  };

  const handleCancel = async (po) => {
    if (!window.confirm(`Cancel purchase order ${po.purchaseNumber}?`)) return;
    try {
      await api.post(`/purchases/${po.id}/cancel`);
      showToast(`Purchase order ${po.purchaseNumber} cancelled.`, 'info');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to cancel purchase order'), 'error');
    }
  };

  const orderTotalPreview = form.items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitCost) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Purchase Management
          </h2>
          <p className="text-sm text-slate-500">
            Create supplier purchase orders, record received stock, and auto-update inventory
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Purchase Order
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by PO Number, Supplier Invoice #, or Supplier Name..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-sky-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ORDERED">Ordered (Pending Receipt)</option>
          <option value="RECEIVED">Received (In Stock)</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 font-semibold">PO # / Invoice #</th>
                <th className="py-3.5 px-4 font-semibold">Supplier</th>
                <th className="py-3.5 px-4 font-semibold">Order Date</th>
                <th className="py-3.5 px-4 font-semibold">Received Date</th>
                <th className="py-3.5 px-4 font-semibold text-right">Total Cost</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading purchases...
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No purchase orders found.
                  </td>
                </tr>
              ) : (
                purchases.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-xs font-bold text-sky-700">
                        {po.purchaseNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">Inv: {po.invoiceNumber}</p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{po.supplierName}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{formatDate(po.orderDate)}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {formatDate(po.receivedDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                      {formatCurrency(po.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          po.status === 'RECEIVED'
                            ? 'bg-teal-100 text-teal-800'
                            : po.status === 'CANCELLED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setDetailPo(po)}
                          title="View Items"
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {po.status === 'ORDERED' && (
                          <>
                            <button
                              onClick={() => handleReceive(po)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 hover:bg-teal-100 px-2.5 py-1 text-xs font-semibold text-teal-700 cursor-pointer"
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                              Receive Stock
                            </button>
                            <button
                              onClick={() => handleCancel(po)}
                              title="Cancel Order"
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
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

      {/* Create PO Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Purchase Order"
        subtitle="Order medicines from a registered supplier and record supplier invoice"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier *</label>
              <select
                required
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supplier Invoice # *
              </label>
              <input
                type="text"
                required
                value={form.invoiceNumber}
                onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order Date *</label>
              <input
                type="date"
                required
                value={form.orderDate}
                onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Purchase Items
              </label>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200"
                >
                  <select
                    required
                    value={item.medicineId}
                    onChange={(e) => updateItem(idx, 'medicineId', e.target.value)}
                    className="sm:col-span-5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="">Select Medicine</option>
                    {medicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (Stock: {m.quantity})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    required
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="Unit Cost"
                    value={item.unitCost}
                    onChange={(e) => updateItem(idx, 'unitCost', e.target.value)}
                    className="sm:col-span-3 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
                  />
                  <div className="sm:col-span-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      {formatCurrency((Number(item.quantity) || 0) * (Number(item.unitCost) || 0))}
                    </span>
                    <button
                      type="button"
                      disabled={form.items.length <= 1}
                      onClick={() => removeItem(idx)}
                      className="text-rose-500 p-1 rounded disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Batch / delivery notes..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 pt-4">
              <input
                id="receiveNow"
                type="checkbox"
                checked={form.receiveImmediately}
                onChange={(e) => setForm({ ...form, receiveImmediately: e.target.checked })}
                className="w-4 h-4 rounded text-teal-600"
              />
              <label htmlFor="receiveNow" className="text-xs font-semibold text-slate-700">
                Receive stock immediately &amp; update inventory
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <p className="text-sm font-bold text-slate-800">
              Order Total: <span className="text-sky-700">{formatCurrency(orderTotalPreview)}</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Purchase Order
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* PO Detail Modal */}
      <Modal
        open={Boolean(detailPo)}
        onClose={() => setDetailPo(null)}
        title={detailPo ? `Purchase Order ${detailPo.purchaseNumber}` : ''}
        subtitle={detailPo ? `${detailPo.supplierName} • Invoice: ${detailPo.invoiceNumber}` : ''}
      >
        {detailPo && (
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Medicine</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Cost</th>
                    <th className="py-2.5 px-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailPo.items?.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {it.medicineName} ({it.medicineCode})
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">{it.quantity}</td>
                      <td className="py-2.5 px-3 text-right">{formatCurrency(it.unitCost)}</td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        {formatCurrency(it.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span>Status: {detailPo.status}</span>
              <span>Total: {formatCurrency(detailPo.totalAmount)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
