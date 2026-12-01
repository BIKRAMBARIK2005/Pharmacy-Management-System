import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldAlert,
  CheckCircle2,
  Receipt,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import InvoiceModal from '../components/InvoiceModal';

export default function PosPage() {
  const { showToast } = useToast();

  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [verifiedPrescriptions, setVerifiedPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [prescriptionId, setPrescriptionId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(5);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);

  const [generatedBill, setGeneratedBill] = useState(null);
  const [lastBill, setLastBill] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [medRes, catRes, rxRes] = await Promise.all([
        api.get('/medicines'),
        api.get('/categories'),
        api.get('/prescriptions', { params: { status: 'VERIFIED' } }),
      ]);
      setMedicines(medRes.data);
      setCategories(catRes.data);
      setVerifiedPrescriptions(rxRes.data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load POS catalog'), 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCatalog = medicines.filter((m) => {
    const matchesCat = !categoryId || String(m.categoryId) === String(categoryId);
    const q = keyword.trim().toLowerCase();
    const matchesQuery =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.medicineCode.toLowerCase().includes(q) ||
      (m.genericName || '').toLowerCase().includes(q) ||
      m.batchNumber.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const addToCart = (med) => {
    if (med.expired) {
      showToast(`Cannot add expired medicine: ${med.name}`, 'error');
      return;
    }
    if (med.quantity <= 0) {
      showToast(`${med.name} is currently out of stock.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.medicine.id === med.id);
      if (existing) {
        if (existing.quantity >= med.quantity) {
          showToast(`Only ${med.quantity} units available for ${med.name}.`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.medicine.id === med.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { medicine: med, quantity: 1 }];
    });
  };

  const updateCartQty = (medicineId, nextQty) => {
    const qty = Number(nextQty);
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.medicine.id !== medicineId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.medicine.id !== medicineId) return item;
        if (qty > item.medicine.quantity) {
          showToast(`Maximum available stock is ${item.medicine.quantity}.`, 'error');
          return item;
        }
        return { ...item, quantity: qty };
      })
    );
  };

  const removeFromCart = (medicineId) => {
    setCart((prev) => prev.filter((item) => item.medicine.id !== medicineId));
  };

  const requiresPrescription = cart.some((item) => item.medicine.prescriptionRequired);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.medicine.price) * item.quantity, 0);
  const discVal = Math.max(0, Number(discount) || 0);
  const taxable = Math.max(0, subtotal - discVal);
  const taxAmount = (taxable * (Number(taxPercent) || 0)) / 100;
  const grandTotal = taxable + taxAmount;

  const handleSelectPrescription = (rxId) => {
    setPrescriptionId(rxId);
    const rx = verifiedPrescriptions.find((r) => String(r.id) === String(rxId));
    if (rx) {
      setCustomerName(rx.customerName);
      if (rx.customerPhone) setCustomerPhone(rx.customerPhone);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Add at least one medicine to the cart.', 'error');
      return;
    }
    if (requiresPrescription && !prescriptionId) {
      showToast('Select a verified prescription for Rx-required medicines.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim() || null,
        prescriptionId: prescriptionId ? Number(prescriptionId) : null,
        discount: discVal,
        taxPercent: Number(taxPercent) || 0,
        paymentMode,
        items: cart.map((item) => ({
          medicineId: item.medicine.id,
          quantity: item.quantity,
        })),
      };
      const { data: createdBill } = await api.post('/bills', payload);
      showToast(
        `Payment (${paymentMode}) completed! Invoice ${createdBill.invoiceNumber} generated.`,
        'success'
      );
      setGeneratedBill(createdBill);
      setLastBill(createdBill);
      setCart([]);
      setDiscount(0);
      setPrescriptionId('');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Checkout failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Point of Sale (POS) &amp; Billing
        </h2>
        <p className="text-sm text-slate-500">
          Search medicines, verify stock &amp; prescriptions, process simulated payment, and print
          invoices
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Catalog */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search medicine name, code, or batch..."
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-sky-500 focus:outline-none"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
              Loading medicine catalog...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[68vh] overflow-y-auto pr-1">
              {filteredCatalog.map((med) => {
                const disabled = med.expired || med.quantity <= 0;
                return (
                  <div
                    key={med.id}
                    className={`rounded-2xl border bg-white p-4 shadow-xs flex flex-col justify-between transition ${
                      disabled ? 'border-rose-200/80 bg-rose-50/20 opacity-80' : 'border-slate-200/80 hover:border-sky-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-mono font-bold text-sky-700">
                            {med.medicineCode}
                          </span>
                          <h4 className="font-bold text-slate-900 leading-snug">{med.name}</h4>
                          <p className="text-xs text-slate-500">
                            {med.genericName || med.categoryName} • {med.batchNumber}
                          </p>
                        </div>
                        {med.prescriptionRequired && (
                          <span className="shrink-0 rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Rx Req
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-slate-500">Exp: {formatDate(med.expiryDate)}</span>
                        <span
                          className={`font-bold ${
                            med.expired
                              ? 'text-rose-600'
                              : med.quantity <= med.reorderLevel
                              ? 'text-amber-600'
                              : 'text-teal-700'
                          }`}
                        >
                          {med.expired ? 'EXPIRED' : `Stock: ${med.quantity}`}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-900">
                        {formatCurrency(med.price)}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => addToCart(med)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {med.expired ? 'Blocked' : med.quantity <= 0 ? 'Out' : 'Add'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Cart & Checkout */}
        <form
          onSubmit={handleCheckout}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4 sticky top-20"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-sky-600" />
              <h3 className="text-base font-bold text-slate-900">Current Bill Cart</h3>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
              {cart.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          {/* Cart Items */}
          {cart.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
              Select medicines from the catalog to start billing
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.medicine.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-100 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {item.medicine.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatCurrency(item.medicine.price)} each
                      {item.medicine.prescriptionRequired ? ' • Rx' : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.medicine.id, item.quantity - 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.medicine.id, item.quantity + 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="text-right min-w-[70px]">
                    <p className="text-xs font-bold text-slate-900">
                      {formatCurrency(Number(item.medicine.price) * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.medicine.id)}
                    className="text-rose-500 hover:bg-rose-50 p-1 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Prescription Alert & Selector */}
          {requiresPrescription && (
            <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-800">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Verified Prescription Required</span>
              </div>
              <select
                required
                value={prescriptionId}
                onChange={(e) => handleSelectPrescription(e.target.value)}
                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="">Select Pharmacist-Verified Prescription...</option>
                {verifiedPrescriptions.map((rx) => (
                  <option key={rx.id} value={rx.id}>
                    {rx.prescriptionCode} — {rx.customerName} (
                    {rx.items?.map((i) => i.medicineName).join(', ')})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Phone (optional)
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91-..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Discount & Tax */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Discount (INR)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                GST / Tax (%)
              </label>
              <select
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
              >
                <option value={0}>0% (Exempt)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
              </select>
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
              Payment Mode (Simulated)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'CASH', label: 'Cash', icon: Banknote },
                { key: 'UPI', label: 'UPI', icon: Smartphone },
                { key: 'CARD', label: 'Card', icon: CreditCard },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setPaymentMode(m.key)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Totals Box */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span className="font-semibold text-teal-600">-{formatCurrency(discVal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST ({taxPercent}%)</span>
              <span className="font-semibold">{formatCurrency(taxAmount)}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-extrabold text-slate-900">
              <span>Grand Total</span>
              <span className="text-sky-700">{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 disabled:opacity-50 py-3 text-sm font-bold text-white shadow-md transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Processing Bill...' : 'Complete Payment & Generate Invoice'}
          </button>

          {lastBill && (
            <button
              type="button"
              onClick={() => setGeneratedBill(lastBill)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 py-2 text-xs font-semibold text-teal-800 cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              Re-open Last Invoice ({lastBill.invoiceNumber})
            </button>
          )}
        </form>
      </div>

      <InvoiceModal bill={generatedBill} onClose={() => setGeneratedBill(null)} />
    </div>
  );
}
