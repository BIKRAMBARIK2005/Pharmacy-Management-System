import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  PackagePlus,
  Layers,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ShieldAlert,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import Modal from '../components/Modal';

const emptyForm = {
  medicineCode: '',
  name: '',
  genericName: '',
  manufacturer: '',
  categoryId: '',
  batchNumber: '',
  quantity: 0,
  price: '',
  expiryDate: '',
  reorderLevel: 15,
  prescriptionRequired: false,
};

export default function MedicinesPage({ onAlertsRefresh }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'PHARMACIST';

  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [stockModalMed, setStockModalMed] = useState(null);
  const [newStockQty, setNewStockQty] = useState(0);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ id: null, name: '', description: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [medRes, catRes, alertRes] = await Promise.all([
        api.get('/medicines', {
          params: {
            keyword: keyword.trim() || undefined,
            categoryId: categoryId || undefined,
          },
        }),
        api.get('/categories'),
        api.get('/medicines/alerts'),
      ]);
      setMedicines(medRes.data);
      setCategories(catRes.data);
      const alertTotal =
        (alertRes.data.lowStockMedicines?.length || 0) +
        (alertRes.data.expiredMedicines?.length || 0) +
        (alertRes.data.nearExpiryMedicines?.length || 0);
      onAlertsRefresh?.(alertTotal);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load medicines'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryId]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filteredMedicines = medicines.filter((m) => {
    if (statusFilter === 'LOW_STOCK') return m.lowStock;
    if (statusFilter === 'EXPIRED') return m.expired;
    if (statusFilter === 'NEAR_EXPIRY') return m.nearExpiry;
    if (statusFilter === 'AVAILABLE') return m.available;
    return true;
  });

  const openAddModal = () => {
    setEditingMed(null);
    setForm({
      ...emptyForm,
      categoryId: categories[0]?.id ? String(categories[0].id) : '',
    });
    setMedModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingMed(med);
    setForm({
      medicineCode: med.medicineCode || '',
      name: med.name,
      genericName: med.genericName || '',
      manufacturer: med.manufacturer || '',
      categoryId: String(med.categoryId),
      batchNumber: med.batchNumber,
      quantity: med.quantity,
      price: med.price,
      expiryDate: med.expiryDate,
      reorderLevel: med.reorderLevel,
      prescriptionRequired: med.prescriptionRequired,
    });
    setMedModalOpen(true);
  };

  const handleSaveMedicine = async (e) => {
    e.preventDefault();
    if (Number(form.quantity) < 0 || Number(form.price) < 0 || Number(form.reorderLevel) < 0) {
      showToast('Quantity, price, and reorder level cannot be negative.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: Number(form.categoryId),
        quantity: Number(form.quantity),
        price: Number(form.price),
        reorderLevel: Number(form.reorderLevel),
      };
      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, payload);
        showToast('Medicine updated successfully.', 'success');
      } else {
        await api.post('/medicines', payload);
        showToast('New medicine added to inventory.', 'success');
      }
      setMedModalOpen(false);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save medicine'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStock = async (e) => {
    e.preventDefault();
    if (Number(newStockQty) < 0) {
      showToast('Stock quantity cannot be negative.', 'error');
      return;
    }
    try {
      await api.patch(`/medicines/${stockModalMed.id}/stock`, { quantity: Number(newStockQty) });
      showToast(`Stock updated for ${stockModalMed.name}.`, 'success');
      setStockModalMed(null);
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update stock'), 'error');
    }
  };

  const handleDeleteMedicine = async (med) => {
    if (!window.confirm(`Delete "${med.name}" (${med.batchNumber})?`)) return;
    try {
      await api.delete(`/medicines/${med.id}`);
      showToast('Medicine deleted from inventory.', 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to delete medicine'), 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (catForm.id) {
        await api.put(`/categories/${catForm.id}`, {
          name: catForm.name,
          description: catForm.description,
        });
        showToast('Category updated.', 'success');
      } else {
        await api.post('/categories', {
          name: catForm.name,
          description: catForm.description,
        });
        showToast('Category added.', 'success');
      }
      setCatForm({ id: null, name: '', description: '' });
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save category'), 'error');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat.id}`);
      showToast('Category deleted.', 'success');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to delete category'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Medicine Inventory
          </h2>
          <p className="text-sm text-slate-500">
            Search, filter, monitor expiry &amp; low-stock alerts, and manage pharmacy stock
          </p>
        </div>

        {isStaff && (
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                setCatForm({ id: null, name: '', description: '' });
                setCatModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-sky-600" />
              Categories ({categories.length})
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Medicine
            </button>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by Medicine Name, ID, Code (MED-...), Generic Name, or Batch..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:border-sky-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: `All (${medicines.length})` },
            { key: 'AVAILABLE', label: 'Available to Sell' },
            { key: 'LOW_STOCK', label: `Low Stock (${medicines.filter((m) => m.lowStock).length})` },
            { key: 'NEAR_EXPIRY', label: `Near Expiry (${medicines.filter((m) => m.nearExpiry).length})` },
            { key: 'EXPIRED', label: `Expired (${medicines.filter((m) => m.expired).length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4 font-semibold">ID / Code</th>
                <th className="py-3.5 px-4 font-semibold">Medicine &amp; Batch</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold text-right">Stock</th>
                <th className="py-3.5 px-4 font-semibold text-right">Price</th>
                <th className="py-3.5 px-4 font-semibold">Expiry Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                {isStaff && <th className="py-3.5 px-4 font-semibold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={isStaff ? 8 : 7} className="py-12 text-center text-slate-400">
                    Loading medicines...
                  </td>
                </tr>
              ) : filteredMedicines.length === 0 ? (
                <tr>
                  <td colSpan={isStaff ? 8 : 7} className="py-12 text-center text-slate-500">
                    No medicines match the current search or filter.
                  </td>
                </tr>
              ) : (
                filteredMedicines.map((med) => (
                  <tr key={med.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-bold text-sky-700">
                        {med.medicineCode}
                      </span>
                      <p className="text-[11px] text-slate-400">#{med.id}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{med.name}</span>
                        {med.prescriptionRequired && (
                          <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Rx
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {med.genericName || '—'} • Batch:{' '}
                        <span className="font-mono">{med.batchNumber}</span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{med.categoryName}</td>
                    <td className="py-3.5 px-4 text-right">
                      <span
                        className={`font-bold ${
                          med.quantity === 0
                            ? 'text-rose-600'
                            : med.lowStock
                            ? 'text-amber-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {med.quantity}
                      </span>
                      <p className="text-[10px] text-slate-400">Min: {med.reorderLevel}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                      {formatCurrency(med.price)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={
                          med.expired
                            ? 'font-bold text-rose-600'
                            : med.nearExpiry
                            ? 'font-semibold text-orange-600'
                            : 'text-slate-600'
                        }
                      >
                        {formatDate(med.expiryDate)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {med.expired ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                            <XCircle className="w-3 h-3" /> Expired
                          </span>
                        ) : med.available ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                            <CheckCircle2 className="w-3 h-3" /> In Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            Out of Stock
                          </span>
                        )}
                        {med.lowStock && !med.expired && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            <AlertTriangle className="w-3 h-3" /> Low
                          </span>
                        )}
                        {med.nearExpiry && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-800">
                            <ShieldAlert className="w-3 h-3" /> Expiring Soon
                          </span>
                        )}
                      </div>
                    </td>
                    {isStaff && (
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            title="Update Stock"
                            onClick={() => {
                              setStockModalMed(med);
                              setNewStockQty(med.quantity);
                            }}
                            className="rounded-lg p-1.5 text-teal-600 hover:bg-teal-50 transition cursor-pointer"
                          >
                            <PackagePlus className="w-4 h-4" />
                          </button>
                          <button
                            title="Edit Medicine"
                            onClick={() => openEditModal(med)}
                            className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-50 transition cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            title="Delete Medicine"
                            onClick={() => handleDeleteMedicine(med)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Medicine Modal */}
      <Modal
        open={medModalOpen}
        onClose={() => setMedModalOpen(false)}
        title={editingMed ? 'Update Medicine' : 'Add New Medicine'}
        subtitle="All validations (positive quantity/price, unique batch) enforced by backend"
      >
        <form onSubmit={handleSaveMedicine} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Medicine Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Medicine Code (optional)
            </label>
            <input
              type="text"
              value={form.medicineCode}
              onChange={(e) => setForm({ ...form, medicineCode: e.target.value })}
              placeholder="Auto-generated if blank"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Generic Name</label>
            <input
              type="text"
              value={form.genericName}
              onChange={(e) => setForm({ ...form, genericName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Manufacturer</label>
            <input
              type="text"
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm bg-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Batch Number *
            </label>
            <input
              type="text"
              required
              value={form.batchNumber}
              onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
            <input
              type="number"
              min={0}
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unit Price (INR) *
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date *</label>
            <input
              type="date"
              required
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reorder Level *
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.reorderLevel}
              onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
            <input
              id="rxRequired"
              type="checkbox"
              checked={form.prescriptionRequired}
              onChange={(e) => setForm({ ...form, prescriptionRequired: e.target.checked })}
              className="w-4 h-4 rounded text-sky-600"
            />
            <label htmlFor="rxRequired" className="text-sm font-medium text-slate-700">
              Prescription Required (cannot be sold in POS without a pharmacist-verified Rx)
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setMedModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-sky-600 hover:bg-sky-700 px-5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingMed ? 'Save Changes' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Stock Update Modal */}
      <Modal
        open={Boolean(stockModalMed)}
        onClose={() => setStockModalMed(null)}
        title="Update Stock Quantity"
        subtitle={stockModalMed ? `${stockModalMed.name} (${stockModalMed.batchNumber})` : ''}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateStock} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Quantity in Stock
            </label>
            <input
              type="number"
              min={0}
              required
              value={newStockQty}
              onChange={(e) => setNewStockQty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStockModalMed(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 hover:bg-teal-700 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Update Stock
            </button>
          </div>
        </form>
      </Modal>

      {/* Categories Manager Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Manage Medicine Categories"
        subtitle="Organize inventory by therapeutic class"
      >
        <div className="space-y-5">
          <form onSubmit={handleSaveCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              placeholder="Category name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {catForm.id ? 'Update Category' : 'Add Category'}
            </button>
          </form>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-2.5 bg-white">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.description || '—'}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCatForm({ id: c.id, name: c.name, description: c.description || '' })}
                    className="rounded-lg p-1.5 text-sky-600 hover:bg-sky-50 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}
