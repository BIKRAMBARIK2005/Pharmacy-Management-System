import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Pill,
  Layers,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  CalendarX2,
  Clock,
  FileCheck2,
  ArrowUpRight,
  Receipt,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';
import InvoiceModal from '../components/InvoiceModal';

export default function DashboardPage({ onAlertCountChange }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertTab, setAlertTab] = useState('lowStock');
  const [selectedBill, setSelectedBill] = useState(null);

  // Customer-specific view state
  const [customerRx, setCustomerRx] = useState([]);
  const [customerBills, setCustomerBills] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data: dash } = await api.get('/dashboard');
        setData(dash);
        const totalAlerts = (dash.lowStockCount || 0) + (dash.expiredCount || 0) + (dash.nearExpiryCount || 0);
        onAlertCountChange?.(totalAlerts);

        if (user?.role === 'CUSTOMER') {
          const [rxRes, billsRes] = await Promise.all([
            api.get('/prescriptions'),
            api.get('/bills'),
          ]);
          setCustomerRx(rxRes.data);
          setCustomerBills(billsRes.data);
        }
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load dashboard metrics'), 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.role]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl bg-slate-200/70" />
          <div className="h-80 rounded-2xl bg-slate-200/70" />
        </div>
      </div>
    );
  }

  if (user?.role === 'CUSTOMER') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-sky-700 via-sky-600 to-teal-600 p-6 sm:p-8 text-white shadow-lg">
          <h2 className="text-2xl font-extrabold">Welcome, {user.fullName}</h2>
          <p className="text-sm text-sky-100 mt-1">
            Browse medicine availability, submit doctor prescriptions for pharmacist verification,
            and download your pharmacy invoices.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/medicines')}
              className="rounded-xl bg-white text-sky-800 px-4 py-2 text-xs font-bold shadow-xs hover:bg-sky-50 transition cursor-pointer"
            >
              Browse Medicine Catalog
            </button>
            <button
              onClick={() => navigate('/prescriptions')}
              className="rounded-xl bg-teal-500/30 border border-white/30 text-white px-4 py-2 text-xs font-bold hover:bg-teal-500/40 transition cursor-pointer"
            >
              Submit New Prescription
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Available Medicines"
            value={data?.totalMedicines ?? 0}
            sub={`${data?.totalCategories ?? 0} categories`}
            icon={Pill}
            tone="sky"
          />
          <StatCard
            title="My Prescriptions"
            value={customerRx.length}
            sub={`${customerRx.filter((r) => r.status === 'VERIFIED').length} verified`}
            icon={FileCheck2}
            tone="teal"
          />
          <StatCard
            title="My Invoices"
            value={customerBills.length}
            sub="Printable digital receipts"
            icon={Receipt}
            tone="indigo"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Recent Prescriptions</h3>
              <button
                onClick={() => navigate('/prescriptions')}
                className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>
            {customerRx.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No prescriptions submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {customerRx.slice(0, 5).map((rx) => (
                  <div
                    key={rx.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{rx.prescriptionCode}</p>
                      <p className="text-xs text-slate-500">
                        {rx.doctorName} • {formatDate(rx.issueDate)}
                      </p>
                    </div>
                    <StatusPill status={rx.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">My Recent Invoices</h3>
              <button
                onClick={() => navigate('/invoices')}
                className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>
            {customerBills.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No invoices found.</p>
            ) : (
              <div className="space-y-3">
                {customerBills.slice(0, 5).map((bill) => (
                  <div
                    key={bill.id}
                    onClick={() => setSelectedBill(bill)}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-sky-50/50 px-4 py-3 cursor-pointer transition"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{bill.invoiceNumber}</p>
                      <p className="text-xs text-slate-500">{formatDateTime(bill.billedAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-sky-700">
                        {formatCurrency(bill.totalAmount)}
                      </p>
                      <p className="text-[11px] text-slate-500">{bill.paymentMode}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <InvoiceModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
      </div>
    );
  }

  const alertList =
    alertTab === 'lowStock'
      ? data?.lowStockMedicines || []
      : alertTab === 'nearExpiry'
      ? data?.nearExpiryMedicines || []
      : data?.expiredMedicines || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Pharmacy Operations Dashboard
          </h2>
          <p className="text-sm text-slate-500">
            Real-time inventory, clinical alerts, and billing metrics from MySQL
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/pos')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
          >
            New POS Sale
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Medicines"
          value={data?.totalMedicines ?? 0}
          sub={`${data?.totalCategories ?? 0} active categories`}
          icon={Pill}
          tone="sky"
        />
        <StatCard
          title="Total Categories"
          value={data?.totalCategories ?? 0}
          sub="Therapeutic classifications"
          icon={Layers}
          tone="indigo"
        />
        <StatCard
          title="Total Sales"
          value={data?.totalSalesCount ?? 0}
          sub={`Revenue: ${formatCurrency(data?.totalRevenue)}`}
          icon={ShoppingBag}
          tone="teal"
        />
        <StatCard
          title="Today's Revenue"
          value={formatCurrency(data?.todayRevenue)}
          sub={`${data?.todaySalesCount ?? 0} bills generated today`}
          icon={IndianRupee}
          tone="emerald"
        />
      </div>

      {/* Alert Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AlertMiniCard
          title="Low-Stock Medicines"
          count={data?.lowStockCount ?? 0}
          icon={AlertTriangle}
          color="amber"
          onClick={() => setAlertTab('lowStock')}
        />
        <AlertMiniCard
          title="Expired Medicines"
          count={data?.expiredCount ?? 0}
          icon={CalendarX2}
          color="rose"
          onClick={() => setAlertTab('expired')}
        />
        <AlertMiniCard
          title="Near-Expiry (≤30d)"
          count={data?.nearExpiryCount ?? 0}
          icon={Clock}
          color="orange"
          onClick={() => setAlertTab('nearExpiry')}
        />
        <AlertMiniCard
          title="Pending Prescriptions"
          count={data?.pendingPrescriptionsCount ?? 0}
          icon={FileCheck2}
          color="sky"
          onClick={() => navigate('/prescriptions')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Sales Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Monthly Sales Revenue</h3>
              <p className="text-xs text-slate-500">Last 6 months sales trend (INR)</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlySales || []}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Revenue']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  fill="url(#salesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Inventory Overview</h3>
              <p className="text-xs text-slate-500">Available stock units per category</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.inventoryOverview || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={55}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="totalUnits" name="Stock Units" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Alerts Panel + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock & Expiry Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-slate-900">Stock &amp; Expiry Alerts</h3>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              {[
                { key: 'lowStock', label: `Low Stock (${data?.lowStockCount ?? 0})` },
                { key: 'nearExpiry', label: `Near Expiry (${data?.nearExpiryCount ?? 0})` },
                { key: 'expired', label: `Expired (${data?.expiredCount ?? 0})` },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setAlertTab(t.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    alertTab === t.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {alertList.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No medicines in this alert category.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {alertList.map((med) => (
                <div
                  key={med.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {med.name}{' '}
                      <span className="text-xs font-mono text-slate-400">({med.batchNumber})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {med.categoryName} • Exp: {formatDate(med.expiryDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        med.expired
                          ? 'bg-rose-100 text-rose-700'
                          : med.nearExpiry
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {med.expired
                        ? 'EXPIRED'
                        : `Qty: ${med.quantity} / Min ${med.reorderLevel}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Click any row to view printable invoice</p>
            </div>
            <button
              onClick={() => navigate('/invoices')}
              className="text-xs font-semibold text-sky-600 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 font-semibold">Invoice</th>
                  <th className="pb-2.5 font-semibold">Customer</th>
                  <th className="pb-2.5 font-semibold">Mode</th>
                  <th className="pb-2.5 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentTransactions || []).map((bill) => (
                  <tr
                    key={bill.id}
                    onClick={() => setSelectedBill(bill)}
                    className="hover:bg-sky-50/50 cursor-pointer transition"
                  >
                    <td className="py-2.5">
                      <p className="font-semibold text-sky-700">{bill.invoiceNumber}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(bill.billedAt)}</p>
                    </td>
                    <td className="py-2.5 font-medium text-slate-800">{bill.customerName}</td>
                    <td className="py-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {bill.paymentMode}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold text-slate-900">
                      {formatCurrency(bill.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <InvoiceModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
    </div>
  );
}

function StatCard({ title, value, sub, icon: Icon, tone }) {
  const palette = {
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    teal: 'bg-teal-50 text-teal-600 border-teal-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  }[tone];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{value}</p>
          <p className="text-xs text-slate-500 mt-1">{sub}</p>
        </div>
        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${palette}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function AlertMiniCard({ title, count, icon: Icon, color, onClick }) {
  const palette = {
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
    rose: 'bg-rose-50 border-rose-200 text-rose-800',
    orange: 'bg-orange-50 border-orange-200 text-orange-800',
    sky: 'bg-sky-50 border-sky-200 text-sky-800',
  }[color];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border p-4 flex items-center justify-between hover:opacity-90 transition cursor-pointer ${palette}`}
    >
      <div>
        <p className="text-xs font-semibold opacity-80">{title}</p>
        <p className="text-xl font-extrabold mt-0.5">{count}</p>
      </div>
      <Icon className="w-6 h-6 opacity-75" />
    </button>
  );
}

function StatusPill({ status }) {
  const cls =
    status === 'VERIFIED'
      ? 'bg-teal-100 text-teal-800'
      : status === 'REJECTED'
      ? 'bg-rose-100 text-rose-800'
      : 'bg-amber-100 text-amber-800';
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>{status}</span>;
}
