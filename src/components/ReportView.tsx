import React, { useCallback, useEffect, useState } from 'react';
import { LocateFixed, Upload, CheckCircle2, AlertTriangle, Loader2, LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  compressPhotoThumbnail,
  createWasteReportInFirestore,
  loadReportsFromFirestore,
} from '../lib/firestoreStore';
import {
  ALL_WASTE_CATEGORIES,
  WASTE_CATEGORY_META,
  type ReportStatus,
  type WasteCategory,
  type WasteReport,
} from '../types/eco';

const STATUS_STYLE: Record<ReportStatus, string> = {
  pending: 'text-amber-800',
  reviewing: 'text-blue-800',
  resolved: 'text-[#1B6B46]',
  rejected: 'text-[#B91C1C]',
};

export const ReportView: React.FC = () => {
  const { t, user, openAuthModal } = useApp();
  const [reports, setReports] = useState<WasteReport[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const [locationText, setLocationText] = useState('');
  const [lat, setLat] = useState<string>('');
  const [lng, setLng] = useState<string>('');
  const [wasteType, setWasteType] = useState<Exclude<WasteCategory, 'unknown'>>('plastic');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState(user?.name || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReports = useCallback(() => {
    if (!user) {
      setReports([]);
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    loadReportsFromFirestore(user)
      .then((list) => setReports(list))
      .catch(() => {
        setError('Unable to load your submitted reports right now.');
      })
      .finally(() => setLoadingList(false));
  }, [user]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (user?.name) setReporterName(user.name);
  }, [user?.name]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        if (!locationText.trim()) {
          setLocationText(`GPS ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        }
      },
      () => {
        setError('Unable to access location. Please type the address or landmark manually.');
      }
    );
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Report photo must be under 5 MB.');
      return;
    }
    if (photoPreview && photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSubmitting(true);
    try {
      let photoThumbnail = '';
      if (photoFile) {
        photoThumbnail = await compressPhotoThumbnail(photoFile);
      }
      const parsedLat = lat ? Number(lat) : undefined;
      const parsedLng = lng ? Number(lng) : undefined;

      await createWasteReportInFirestore(user, {
        reporterName: reporterName.trim() || user.name || 'Community reporter',
        locationText: locationText.trim(),
        lat: parsedLat !== undefined && Number.isFinite(parsedLat) ? parsedLat : undefined,
        lng: parsedLng !== undefined && Number.isFinite(parsedLng) ? parsedLng : undefined,
        wasteType,
        description: description.trim(),
        photoThumbnail,
      });

      setSuccess(t.report.successMsg);
      setLocationText('');
      setDescription('');
      setLat('');
      setLng('');
      setPhotoFile(null);
      if (photoPreview && photoPreview.startsWith('blob:')) URL.revokeObjectURL(photoPreview);
      setPhotoPreview('');
      loadReports();
    } catch {
      setError('Unable to submit report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
          {t.report.title}
        </h1>
        <p className="mt-2 text-base text-[#4B5D50] leading-relaxed">{t.report.subtitle}</p>
      </div>

      {!user && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#E8F2EC] border border-[#C6DFCF] text-[#132217] text-sm">
          <span>Sign in with Google to submit illegal dumping reports and track moderator updates.</span>
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {t.nav.signIn}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-[#DCE4D9] rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="report-location" className="text-sm font-medium text-[#132217]">
                {t.report.locationLabel}
              </label>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B6B46] hover:text-[#145336] cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {t.report.useGpsBtn}
              </button>
            </div>
            <input
              id="report-location"
              type="text"
              required
              minLength={3}
              maxLength={300}
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder={t.report.locationPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46]"
            />
            {(lat || lng) && (
              <p className="mt-1 font-mono text-xs text-[#4B5D50] tabular-nums">
                Coordinates: {lat}, {lng}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="report-type" className="block text-sm font-medium text-[#132217] mb-1.5">
                {t.report.wasteTypeLabel}
              </label>
              <select
                id="report-type"
                value={wasteType}
                onChange={(e) => setWasteType(e.target.value as Exclude<WasteCategory, 'unknown'>)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46]"
              >
                {ALL_WASTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {WASTE_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-name" className="block text-sm font-medium text-[#132217] mb-1.5">
                {t.report.nameLabel}
              </label>
              <input
                id="report-name"
                type="text"
                maxLength={100}
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder={t.report.namePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-desc" className="block text-sm font-medium text-[#132217] mb-1.5">
              {t.report.descLabel}
            </label>
            <textarea
              id="report-desc"
              required
              minLength={10}
              maxLength={1200}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.report.descPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46] resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#132217] mb-1.5">
              {t.report.photoLabel}
            </label>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#132217] bg-[#F6F8F5] border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] cursor-pointer">
                <Upload className="w-4 h-4 text-[#1B6B46]" />
                {photoFile ? 'Change Photo' : 'Attach Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-[#4B5D50]">{photoFile ? photoFile.name : t.report.photoHint}</span>
            </div>
            {photoPreview && (
              <div className="mt-3 w-40 h-28 rounded-lg overflow-hidden border border-[#DCE4D9] bg-[#EDF2EC]">
                <img src={photoPreview} alt="Report preview" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[#E8F2EC] border border-[#C6DFCF] text-[#132217] text-xs sm:text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#1B6B46]" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {!user ? t.nav.signIn : submitting ? t.report.submitting : t.report.submitBtn}
          </button>
        </form>

        {/* Recent reports list */}
        <div className="lg:col-span-6 bg-white border border-[#DCE4D9] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4D9] flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#132217]">
              {user?.role === 'admin' ? 'All Submitted Reports' : t.report.recentTitle}
            </h2>
            <span className="font-mono text-xs text-[#4B5D50] tabular-nums">{reports.length}</span>
          </div>

          {!user ? (
            <div className="p-10 text-center">
              <p className="font-medium text-sm text-[#132217]">Sign in to view your reports</p>
              <p className="mt-1 text-xs text-[#4B5D50]">
                Your submitted illegal dumping reports and moderator notes appear securely here.
              </p>
            </div>
          ) : loadingList ? (
            <div className="p-8 text-center text-sm text-[#4B5D50]">Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium text-sm text-[#132217]">{t.report.emptyTitle}</p>
              <p className="mt-1 text-xs text-[#4B5D50]">
                Submitted reports will appear here with live review status.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#DCE4D9] max-h-[600px] overflow-y-auto">
              {reports.map((r) => (
                <div key={r.id} className="p-5 flex gap-4">
                  {r.photoDataUrl && r.photoDataUrl.startsWith('data:image/') && (
                    <img
                      src={r.photoDataUrl}
                      alt={`Illegal dumping at ${r.locationText}`}
                      className="w-20 h-20 rounded-lg object-cover border border-[#DCE4D9] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D50]">
                      <span>{WASTE_CATEGORY_META[r.wasteType]?.label || r.wasteType}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold capitalize ${STATUS_STYLE[r.status]}`}>
                        {r.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="mt-1 font-medium text-sm text-[#132217] truncate">
                      {r.locationText}
                    </h3>
                    <p className="mt-1 text-xs text-[#4B5D50] leading-relaxed">{r.description}</p>
                    {r.adminNotes && (
                      <p className="mt-2 text-xs text-[#1B6B46] bg-[#E8F2EC] rounded-md px-2.5 py-1.5">
                        Moderator note: {r.adminNotes}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
