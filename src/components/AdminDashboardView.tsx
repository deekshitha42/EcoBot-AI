import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import {
  addVerifiedCentreToFirestore,
  deleteVerifiedCentreFromFirestore,
  loadAdminDataFromFirestore,
  loadCustomGuidesFromFirestore,
  saveCustomGuideToFirestore,
  updateReportStatusInFirestore,
} from '../lib/firestoreStore';
import {
  ALL_WASTE_CATEGORIES,
  WASTE_CATEGORY_META,
  type AdminStats,
  type AuthUser,
  type DisposalGuide,
  type RecyclingCentre,
  type ReportStatus,
  type WasteCategory,
  type WasteReport,
} from '../types/eco';

type AdminTab = 'overview' | 'users' | 'scans' | 'centres' | 'guides' | 'reports';

interface AdminScanRow {
  id: string;
  userName: string;
  itemName: string;
  material: string;
  category: WasteCategory;
  confidence: string;
  recyclability: string;
  estimatedCo2SavedKg: number;
  createdAt: string;
}

export const AdminDashboardView: React.FC = () => {
  const { user, t, openAuthModal } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [scans, setScans] = useState<AdminScanRow[]>([]);
  const [centres, setCentres] = useState<RecyclingCentre[]>([]);
  const [guides, setGuides] = useState<DisposalGuide[]>([]);
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Add centre form state
  const [cName, setCName] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cCity, setCCity] = useState('');
  const [cLat, setCLat] = useState('');
  const [cLng, setCLng] = useState('');
  const [cHours, setCHours] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cTypes, setCTypes] = useState<WasteCategory[]>(['plastic', 'paper']);

  // Edit guide state
  const [editCat, setEditCat] = useState<Exclude<WasteCategory, 'unknown'>>('plastic');
  const [gTitle, setGTitle] = useState('');
  const [gBinType, setGBinType] = useState('');
  const [gBinColor, setGBinColor] = useState('');
  const [gInstructions, setGInstructions] = useState('');
  const [gSafety, setGSafety] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adminData, refGuidesRes, customGuides, sampleCentresRes] = await Promise.all([
        loadAdminDataFromFirestore(),
        apiRequest<{ guides: DisposalGuide[] }>('/api/guides').catch(() => ({ guides: [] as DisposalGuide[] })),
        loadCustomGuidesFromFirestore().catch(() => [] as DisposalGuide[]),
        apiRequest<{ centres: RecyclingCentre[] }>('/api/centres').catch(() => ({ centres: [] as RecyclingCentre[] })),
      ]);

      setOverview(adminData.overview);
      setUsers(adminData.users);
      setScans(adminData.scans);
      setReports(adminData.reports);

      const dbIds = new Set(adminData.centres.map((c) => c.id));
      const sampleExtras = sampleCentresRes.centres.filter((c) => !dbIds.has(c.id));
      setCentres([...adminData.centres, ...sampleExtras]);

      const customMap = new Map(customGuides.map((g) => [g.category, g]));
      const mergedGuides = refGuidesRes.guides.map((ref) => customMap.get(ref.category) || ref);
      setGuides(mergedGuides);
    } catch {
      setError('Unable to load admin console data. Verify your admin Google account and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, loadAll]);

  useEffect(() => {
    const g = guides.find((item) => item.category === editCat);
    if (g) {
      setGTitle(g.title);
      setGBinType(g.binType);
      setGBinColor(g.binColor);
      setGInstructions(g.instructions.join('\n'));
      setGSafety(g.safetyPrecautions.join('\n'));
    }
  }, [editCat, guides]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#132217]">{t.admin.title}</h1>
        <p className="mt-3 text-sm text-[#4B5D50]">
          Sign in with an authorized administrator Google account to access management tools.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('admin')}
          className="mt-6 px-6 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
        >
          {t.auth.adminTitle}
        </button>
      </div>
    );
  }

  const toggleCentreType = (cat: WasteCategory) => {
    setCTypes((prev) => (prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]));
  };

  const handleAddCentre = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const latNum = Number(cLat);
    const lngNum = Number(cLng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setError('Please enter valid numeric latitude and longitude values.');
      return;
    }
    try {
      await addVerifiedCentreToFirestore(user.id, {
        name: cName.trim(),
        address: cAddress.trim(),
        city: cCity.trim(),
        lat: latNum,
        lng: lngNum,
        hours: cHours.trim(),
        phone: cPhone.trim(),
        acceptedWasteTypes: cTypes,
      });
      setCName('');
      setCAddress('');
      setCCity('');
      setCLat('');
      setCLng('');
      setCHours('');
      setCPhone('');
      setFeedback('Verified recycling centre added.');
      loadAll();
    } catch {
      setError('Failed to add recycling centre.');
    }
  };

  const handleDeleteCentre = async (id: string) => {
    setError('');
    setFeedback('');
    try {
      await deleteVerifiedCentreFromFirestore(id);
      setFeedback('Recycling centre removed.');
      loadAll();
    } catch {
      setError('Failed to remove centre.');
    }
  };

  const handleSaveGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const current = guides.find((g) => g.category === editCat);
    try {
      await saveCustomGuideToFirestore(user.id, {
        category: editCat,
        title: gTitle.trim(),
        binType: gBinType.trim(),
        binColor: gBinColor.trim(),
        recyclable: current?.recyclable || 'recyclable',
        instructions: gInstructions.split('\n').map((s) => s.trim()).filter(Boolean),
        reuseIdeas: current?.reuseIdeas || [],
        compostingTips: current?.compostingTips || '',
        safetyPrecautions: gSafety.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      setFeedback(`Updated disposal guide for ${WASTE_CATEGORY_META[editCat].label}.`);
      loadAll();
    } catch {
      setError('Failed to update guide.');
    }
  };

  const handleUpdateReport = async (id: string, nextStatus: ReportStatus, notes: string) => {
    setError('');
    setFeedback('');
    try {
      await updateReportStatusInFirestore(id, nextStatus, notes);
      setFeedback('Report status updated.');
      loadAll();
    } catch {
      setError('Failed to update report.');
    }
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: t.admin.overviewTab },
    { id: 'users', label: t.admin.usersTab },
    { id: 'scans', label: t.admin.scansTab },
    { id: 'centres', label: t.admin.centresTab },
    { id: 'guides', label: t.admin.guidesTab },
    { id: 'reports', label: t.admin.reportsTab },
  ];

  const catChartData = (overview?.categoryBreakdown || []).map((row) => ({
    name: WASTE_CATEGORY_META[row.category]?.label || row.category,
    count: row.count,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
          {t.admin.title}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#4B5D50]">{t.admin.subtitle}</p>
      </div>

      {/* Segmented tab navigation */}
      <div className="mb-6 flex flex-wrap gap-1 p-1 bg-white border border-[#DCE4D9] rounded-xl">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setFeedback('');
              setError('');
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id ? 'bg-[#1B6B46] text-white' : 'text-[#4B5D50] hover:text-[#132217]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mb-5 flex items-center gap-2 p-3 rounded-lg bg-[#E8F2EC] border border-[#C6DFCF] text-[#132217] text-sm">
          <CheckCircle2 className="w-4 h-4 text-[#1B6B46]" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
          <AlertTriangle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: t.admin.totalUsers, value: overview?.totalUsers ?? 0 },
              { label: t.admin.totalScans, value: overview?.totalScans ?? 0 },
              { label: t.admin.pendingReports, value: overview?.pendingReports ?? 0 },
              { label: t.admin.verifiedCentres, value: overview?.verifiedCentres ?? 0 },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-[#DCE4D9] rounded-xl p-5">
                <div className="text-xs text-[#4B5D50]">{stat.label}</div>
                <div className="mt-2 font-mono text-2xl font-medium text-[#132217] tabular-nums">
                  {loading ? '—' : stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#DCE4D9] rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#132217] mb-5">
              Identifications by waste category
            </h2>
            {catChartData.length === 0 ? (
              <p className="text-sm text-[#4B5D50] py-8 text-center">
                No waste scan records stored yet.
              </p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={catChartData} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8DF" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4B5D50' }} angle={-20} textAnchor="end" height={55} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4B5D50' }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1B6B46" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden">
          {users.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D50]">No registered users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4D9] bg-[#F6F8F5] text-xs font-medium text-[#4B5D50]">
                    <th className="py-3 px-6">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Language</th>
                    <th className="py-3 px-6 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4D9] text-sm">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-6 font-medium text-[#132217]">{u.name}</td>
                      <td className="py-3 px-4 text-[#4B5D50]">{u.email}</td>
                      <td className="py-3 px-4 capitalize text-[#1B6B46] font-medium">{u.role}</td>
                      <td className="py-3 px-4 uppercase text-xs text-[#4B5D50]">{u.language}</td>
                      <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-[#4B5D50]">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'scans' && (
        <div className="bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden">
          {scans.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D50]">No scans recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4D9] bg-[#F6F8F5] text-xs font-medium text-[#4B5D50]">
                    <th className="py-3 px-6">User</th>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-6 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4D9] text-sm">
                  {scans.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-6 text-[#4B5D50]">{s.userName}</td>
                      <td className="py-3 px-4 font-medium text-[#132217]">{s.itemName}</td>
                      <td className="py-3 px-4 text-[#4B5D50]">
                        {WASTE_CATEGORY_META[s.category]?.label || s.category}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#4B5D50]">{s.confidence}</td>
                      <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-[#4B5D50]">
                        {new Date(s.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'centres' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddCentre} className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#132217]">
              {t.admin.addCentreBtn}
            </h2>
            <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Centre name" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
            <input required value={cAddress} onChange={(e) => setCAddress(e.target.value)} placeholder="Full address" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
            <div className="grid grid-cols-2 gap-3">
              <input value={cCity} onChange={(e) => setCCity(e.target.value)} placeholder="City" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
              <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Phone" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required type="number" step="any" value={cLat} onChange={(e) => setCLat(e.target.value)} placeholder="Latitude (e.g. 12.97)" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg font-mono" />
              <input required type="number" step="any" value={cLng} onChange={(e) => setCLng(e.target.value)} placeholder="Longitude (e.g. 77.64)" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg font-mono" />
            </div>
            <input value={cHours} onChange={(e) => setCHours(e.target.value)} placeholder="Hours (e.g. Mon–Sat 9am–5pm)" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
            <div>
              <div className="text-xs font-medium text-[#4B5D50] mb-2">Accepted waste types</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_WASTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCentreType(cat)}
                    className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                      cTypes.includes(cat)
                        ? 'bg-[#1B6B46] text-white border-[#1B6B46]'
                        : 'bg-[#F6F8F5] text-[#4B5D50] border-[#DCE4D9]'
                    }`}
                  >
                    {WASTE_CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={cTypes.length === 0}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] disabled:opacity-50 cursor-pointer"
            >
              {t.admin.addCentreBtn}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#DCE4D9] rounded-2xl divide-y divide-[#DCE4D9]">
            {centres.map((c) => (
              <div key={c.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium">
                    <span className={c.verificationStatus === 'verified' ? 'text-[#1B6B46]' : 'text-[#B45309]'}>
                      {c.verificationStatus === 'verified' ? 'Verified' : 'Sample data'}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#132217] mt-0.5">{c.name}</div>
                  <div className="text-xs text-[#4B5D50] mt-0.5">{c.address}</div>
                </div>
                {c.verificationStatus === 'verified' && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCentre(c.id)}
                    className="p-2 text-[#B91C1C] hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label={t.admin.deleteBtn}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'guides' && (
        <form onSubmit={handleSaveGuide} className="max-w-3xl bg-white border border-[#DCE4D9] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#132217]">
              Edit category disposal instructions
            </h2>
            <select
              value={editCat}
              onChange={(e) => setEditCat(e.target.value as Exclude<WasteCategory, 'unknown'>)}
              className="px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg bg-white"
            >
              {ALL_WASTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{WASTE_CATEGORY_META[cat].label}</option>
              ))}
            </select>
          </div>
          <input required value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Guide title" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
          <div className="grid sm:grid-cols-2 gap-3">
            <input required value={gBinType} onChange={(e) => setGBinType(e.target.value)} placeholder="Bin type" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
            <input required value={gBinColor} onChange={(e) => setGBinColor(e.target.value)} placeholder="Bin colour" className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4B5D50] mb-1">Disposal instructions (one per line)</label>
            <textarea required rows={5} value={gInstructions} onChange={(e) => setGInstructions(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4B5D50] mb-1">Safety precautions (one per line)</label>
            <textarea rows={3} value={gSafety} onChange={(e) => setGSafety(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-[#DCE4D9] rounded-lg" />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
          >
            {t.admin.saveGuideBtn}
          </button>
        </form>
      )}

      {tab === 'reports' && (
        <div className="bg-white border border-[#DCE4D9] rounded-2xl divide-y divide-[#DCE4D9]">
          {reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5D50]">No illegal dumping reports submitted yet.</div>
          ) : (
            reports.map((r) => (
              <AdminReportRow key={r.id} report={r} onSave={handleUpdateReport} />
            ))
          )}
        </div>
      )}
    </div>
  );
};

const AdminReportRow: React.FC<{
  report: WasteReport;
  onSave: (id: string, status: ReportStatus, notes: string) => void;
}> = ({ report, onSave }) => {
  const [nextStatus, setNextStatus] = useState<ReportStatus>(report.status);
  const [notes, setNotes] = useState(report.adminNotes || '');

  return (
    <div className="p-5 flex flex-col md:flex-row gap-5">
      {report.photoDataUrl && report.photoDataUrl.startsWith('data:image/') && (
        <img
          src={report.photoDataUrl}
          alt={report.locationText}
          className="w-28 h-24 rounded-lg object-cover border border-[#DCE4D9] shrink-0"
        />
      )}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D50]">
          <span>{report.reporterName}</span>
          <span aria-hidden="true">·</span>
          <span>{WASTE_CATEGORY_META[report.wasteType]?.label || report.wasteType}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{new Date(report.createdAt).toLocaleDateString()}</span>
        </div>
        <div className="font-semibold text-sm text-[#132217]">{report.locationText}</div>
        <p className="text-xs text-[#4B5D50] leading-relaxed">{report.description}</p>
      </div>
      <div className="w-full md:w-64 space-y-2 shrink-0">
        <select
          value={nextStatus}
          onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
          className="w-full px-3 py-1.5 text-sm border border-[#DCE4D9] rounded-lg bg-white"
        >
          <option value="pending">Pending</option>
          <option value="reviewing">Reviewing</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Moderator note..."
          className="w-full px-3 py-1.5 text-xs border border-[#DCE4D9] rounded-lg"
        />
        <button
          type="button"
          onClick={() => onSave(report.id, nextStatus, notes)}
          className="w-full py-1.5 text-xs font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
        >
          Update Status
        </button>
      </div>
    </div>
  );
};
