import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  CheckCircle2,
  Sprout,
  Recycle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, ApiError } from '../lib/api';
import { saveWasteScanToFirestore } from '../lib/firestoreStore';
import { WASTE_CATEGORY_META, type WasteAnalysisResult } from '../types/eco';

export const ScannerView: React.FC = () => {
  const {
    language,
    t,
    status,
    user,
    openAuthModal,
    setView,
    setPendingMapFilter,
    setPendingAssistantTab,
    setPendingChatPrompt,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [itemNameHint, setItemNameHint] = useState('');
  const [typedItemName, setTypedItemName] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<WasteAnalysisResult | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const applyFile = (file: File) => {
    setError('');
    setResult(null);
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image is larger than 5 MB. Please upload a smaller photo.');
      return;
    }
    stopCamera();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) applyFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) applyFile(file);
  };

  const startCamera = async () => {
    setCameraError('');
    setError('');
    setResult(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Please upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError('Camera permission was declined or unavailable. You can upload a photo directly.');
    }
  };

  const captureFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], 'captured-waste.jpg', { type: 'image/jpeg' });
        applyFile(file);
      },
      'image/jpeg',
      0.88
    );
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError(t.scanner.noImageError);
      return;
    }
    setAnalyzing(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('language', language);
      if (itemNameHint.trim()) {
        formData.append('itemNameHint', itemNameHint.trim());
      }
      const data = await apiRequest<WasteAnalysisResult>('/api/waste/analyze', {
        method: 'POST',
        body: formData,
      });
      let savedToDatabase = false;
      let savedId = data.id;
      if (user && !data.isUnclear) {
        try {
          savedId = await saveWasteScanToFirestore(user, data, language);
          savedToDatabase = true;
        } catch (saveErr) {
          console.error('Could not save scan to Firestore:', saveErr);
        }
      }
      setResult({ ...data, id: savedId, savedToDatabase });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to identify this image right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleTextIdentify = async (overrideName?: string) => {
    const query = (overrideName ?? typedItemName).trim();
    if (query.length < 2) {
      setError('Please enter a waste item name (for example, plastic bottle or coconut shell).');
      return;
    }
    if (overrideName) {
      setTypedItemName(overrideName);
    }
    setAnalyzing(true);
    setError('');
    setResult(null);

    try {
      const data = await apiRequest<WasteAnalysisResult>('/api/waste/identify-text', {
        method: 'POST',
        body: JSON.stringify({ itemName: query, language }),
      });
      let savedToDatabase = false;
      let savedId = data.id;
      if (user && !data.isUnclear) {
        try {
          savedId = await saveWasteScanToFirestore(user, data, language);
          savedToDatabase = true;
        } catch (saveErr) {
          console.error('Could not save scan to Firestore:', saveErr);
        }
      }
      setResult({ ...data, id: savedId, savedToDatabase });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to look up that item right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetAll = () => {
    stopCamera();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setItemNameHint('');
    setTypedItemName('');
    setResult(null);
    setError('');
    setCameraError('');
  };

  const isHazard =
    result &&
    (result.category === 'batteries' ||
      result.category === 'medical_waste' ||
      result.category === 'hazardous_waste' ||
      result.category === 'electronic_waste');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-settle">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#132217]">
          {t.scanner.title}
        </h1>
        <p className="mt-2 text-base text-[#4B5D50] leading-relaxed">{t.scanner.subtitle}</p>
      </div>

      {!status.geminiConfigured && (
        <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <div className="font-semibold">{t.setup.geminiTitle}</div>
            <p className="mt-0.5 text-xs sm:text-sm">{t.setup.geminiBody}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Mode toggle + Photo upload/camera OR Type Item Name */}
        <div className="lg:col-span-5 bg-white border border-[#DCE4D9] rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-1 p-1 bg-[#F6F8F5] rounded-lg" role="tablist" aria-label="Identification method">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'photo'}
              onClick={() => {
                setMode('photo');
                setError('');
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'photo' ? 'bg-white text-[#132217] shadow-sm' : 'text-[#4B5D50] hover:text-[#132217]'
              }`}
            >
              <Camera className="w-4 h-4" />
              Scan Photo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'text'}
              onClick={() => {
                stopCamera();
                setMode('text');
                setError('');
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'text' ? 'bg-white text-[#132217] shadow-sm' : 'text-[#4B5D50] hover:text-[#132217]'
              }`}
            >
              <Search className="w-4 h-4" />
              Type Item Name
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {mode === 'text' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTextIdentify();
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="typed-waste-name" className="block text-sm font-medium text-[#132217] mb-1.5">
                  Waste item name
                </label>
                <input
                  id="typed-waste-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={typedItemName}
                  onChange={(e) => setTypedItemName(e.target.value)}
                  placeholder="e.g. Plastic bottle, eggshell, coconut shell, AA battery"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46]"
                />
              </div>

              <button
                type="submit"
                disabled={analyzing || !status.geminiConfigured || typedItemName.trim().length < 2}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Looking up guidance...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Get Disposal Guidance
                  </>
                )}
              </button>

              <div className="pt-2 border-t border-[#DCE4D9]">
                <div className="text-xs text-[#4B5D50] mb-2">Common items</div>
                <div className="flex flex-wrap gap-2">
                  {['Plastic bottle', 'Eggshell', 'Coconut shell', 'Seashell', 'AA battery', 'Cardboard box'].map((example) => (
                    <button
                      key={example}
                      type="button"
                      disabled={analyzing || !status.geminiConfigured}
                      onClick={() => handleTextIdentify(example)}
                      className="px-3 py-1.5 text-xs font-medium text-[#132217] bg-[#F6F8F5] border border-[#DCE4D9] rounded-lg hover:border-[#1B6B46] hover:bg-[#E8F2EC]/60 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : cameraActive ? (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden bg-[#132217] aspect-[4/3]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={captureFrame}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="py-2.5 px-4 text-sm font-medium text-[#132217] border border-[#DCE4D9] rounded-lg hover:bg-[#F6F8F5] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : previewUrl ? (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden bg-[#EDF2EC] border border-[#DCE4D9] aspect-[4/3]">
                <img
                  src={previewUrl}
                  alt="Uploaded waste item preview"
                  className="w-full h-full object-contain bg-[#EDF2EC]"
                />
              </div>

              <div>
                <label htmlFor="optional-hint" className="block text-xs font-medium text-[#4B5D50] mb-1">
                  Item name hint (optional)
                </label>
                <input
                  id="optional-hint"
                  type="text"
                  maxLength={120}
                  value={itemNameHint}
                  onChange={(e) => setItemNameHint(e.target.value)}
                  placeholder="Optional — e.g. plastic bottle, coconut shell"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-[#DCE4D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B6B46]/30 focus:border-[#1B6B46]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analyzing || !status.geminiConfigured}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {t.scanner.analyzing}
                    </>
                  ) : (
                    t.scanner.analyzeBtn
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 py-2.5 px-3.5 text-sm font-medium text-[#132217] border border-[#DCE4D9] rounded-lg hover:bg-[#F6F8F5] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t.scanner.retakeBtn}
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                dragOver
                  ? 'border-[#1B6B46] bg-[#E8F2EC]/60'
                  : 'border-[#C8D4C4] bg-[#F6F8F5]'
              }`}
            >
              <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-[#DCE4D9] flex items-center justify-center text-[#1B6B46]">
                <Camera className="w-6 h-6" />
              </div>
              <p className="mt-4 text-sm font-medium text-[#132217]">{t.scanner.dropHint}</p>
              <p className="mt-1.5 text-xs text-[#4B5D50]">{t.scanner.fileHint}</p>

              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {t.scanner.uploadBtn}
                </button>
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-medium text-[#132217] bg-white border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {t.scanner.cameraBtn}
                </button>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              {cameraError}
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right column: Real Gemini Vision recognition output & Smart Disposal Assistant */}
        <div className="lg:col-span-7">
          {analyzing ? (
            <div className="bg-white border border-[#DCE4D9] rounded-2xl p-10 text-center">
              <Loader2 className="w-8 h-8 mx-auto text-[#1B6B46] animate-spin" />
              <p className="mt-4 font-display text-lg font-semibold text-[#132217]">
                {t.scanner.analyzing}
              </p>
              <p className="mt-1 text-sm text-[#4B5D50]">
                Identifying material composition, recyclability, and safe disposal steps...
              </p>
            </div>
          ) : !result ? (
            <div className="bg-white border border-[#DCE4D9] rounded-2xl p-8 sm:p-10">
              <h2 className="font-display text-xl font-semibold text-[#132217]">
                What EcoBot AI detects from your photo
              </h2>
              <div className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-4 text-sm text-[#4B5D50]">
                <div className="pb-3 border-b border-[#DCE4D9]">
                  <div className="font-medium text-[#132217]">Item & material</div>
                  <p className="mt-0.5">Recognises plastic, paper, cardboard, food, e-waste, glass, metal, clothes, batteries, medical, and hazardous waste.</p>
                </div>
                <div className="pb-3 border-b border-[#DCE4D9]">
                  <div className="font-medium text-[#132217]">Honest confidence check</div>
                  <p className="mt-0.5">If lighting is poor or the object is ambiguous, EcoBot asks for a clearer image instead of guessing.</p>
                </div>
                <div className="pb-3 border-b border-[#DCE4D9]">
                  <div className="font-medium text-[#132217]">Safe disposal & bin guide</div>
                  <p className="mt-0.5">Recommends the right dustbin, reuse possibilities, and composting rules where appropriate.</p>
                </div>
                <div className="pb-3 border-b border-[#DCE4D9]">
                  <div className="font-medium text-[#132217]">Hazard protection</div>
                  <p className="mt-0.5">Never advises putting batteries, chemicals, or medical sharps in regular household bins or drains.</p>
                </div>
              </div>
            </div>
          ) : result.isUnclear ? (
            <div className="bg-white border border-amber-200 rounded-2xl p-7 sm:p-8 space-y-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#132217]">
                    {t.scanner.unclearTitle}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#4B5D50] leading-relaxed">
                    {result.uncertaintyNote ||
                      'We could not reliably identify a waste item in this photo. Please upload a clearer, well-lit close-up against a plain background.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {t.scanner.uploadAnother}
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE4D9] rounded-2xl p-6 sm:p-8 space-y-7">
              {/* Primary identification header — zero-pill metadata line */}
              <div className="pb-6 border-b border-[#DCE4D9]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4B5D50]">
                  <span>{WASTE_CATEGORY_META[result.category]?.label || result.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{result.confidence} confidence</span>
                  <span className="font-mono tabular-nums">({result.confidencePercent}%)</span>
                  <span aria-hidden="true">·</span>
                  <span className={isHazard ? 'text-[#B91C1C]' : 'text-[#1B6B46]'}>
                    {result.recyclabilityLabel}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#132217]">
                  {result.itemName}
                </h2>
                <p className="mt-1 text-sm text-[#4B5D50]">
                  {t.scanner.materialLabel}: <span className="text-[#132217] font-medium">{result.material}</span>
                </p>

                {result.uncertaintyNote && (
                  <p className="mt-3 text-xs sm:text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                    {result.uncertaintyNote}
                  </p>
                )}

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#DCE4D9]">
                  <div>
                    <div className="text-xs text-[#4B5D50]">{t.scanner.binLabel}</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#132217]">{result.dustbinColor}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#4B5D50]">Est. item weight</div>
                    <div className="mt-0.5 font-mono text-sm font-medium text-[#132217] tabular-nums">
                      {result.estimatedWeightKg} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#4B5D50]">Est. CO₂ avoided</div>
                    <div className="mt-0.5 font-mono text-sm font-medium text-[#1B6B46] tabular-nums">
                      {result.estimatedCo2SavedKg} kg
                    </div>
                  </div>
                </div>
              </div>

              {/* Mandatory prominent safety warning for batteries / e-waste / medical / hazardous */}
              {result.safetyPrecautions.length > 0 && (
                <div
                  className={`p-4 sm:p-5 rounded-xl border ${
                    isHazard
                      ? 'bg-[#FDF6F6] border-[#F1D5D5] text-[#7F1D1D]'
                      : 'bg-[#F6F8F5] border-[#DCE4D9] text-[#132217]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <ShieldAlert className={`w-4 h-4 ${isHazard ? 'text-[#B91C1C]' : 'text-[#4B5D50]'}`} />
                    {t.scanner.safetyTitle}
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed list-disc pl-5">
                    {result.safetyPrecautions.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Segregation method & step-by-step disposal */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#132217]">
                    {t.scanner.segregationTitle}
                  </h3>
                  <p className="mt-1 text-sm text-[#4B5D50] leading-relaxed">{result.segregationMethod}</p>
                </div>

                {result.disposalInstructions.length > 0 && (
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#132217]">
                      {t.scanner.disposalTitle}
                    </h3>
                    <ol className="mt-2 space-y-2 text-sm text-[#4B5D50] leading-relaxed list-decimal pl-5">
                      {result.disposalInstructions.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Recycling, reuse, composting */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#DCE4D9]">
                {result.recyclingPossibilities.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
                      <Recycle className="w-4 h-4 text-[#1B6B46]" />
                      {t.scanner.recyclingTitle}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#4B5D50] list-disc pl-5">
                      {result.recyclingPossibilities.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.reuseIdeas.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
                      <RefreshCw className="w-4 h-4 text-[#1B6B46]" />
                      {t.scanner.reuseTitle}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#4B5D50] list-disc pl-5">
                      {result.reuseIdeas.map((idea, idx) => (
                        <li key={idx}>{idea}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {result.compostingInstructions && (
                <div className="pt-5 border-t border-[#DCE4D9]">
                  <div className="flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
                    <Sprout className="w-4 h-4 text-[#1B6B46]" />
                    {t.scanner.compostingTitle}
                  </div>
                  <p className="mt-1.5 text-sm text-[#4B5D50] leading-relaxed">
                    {result.compostingInstructions}
                  </p>
                </div>
              )}

              {/* Local recommendation & follow-up actions */}
              <div className="pt-5 border-t border-[#DCE4D9] space-y-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#4B5D50]">{t.scanner.localTitle}</h3>
                  <p className="mt-1 text-sm text-[#132217] leading-relaxed">{result.localRecommendation}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingMapFilter(result.category);
                      setView('centres');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    {t.scanner.findCentresBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingChatPrompt(
                        `Tell me more about safely disposing of or reusing "${result.itemName}" (${result.material}).`
                      );
                      setPendingAssistantTab('chat');
                      setView('assistant');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#132217] bg-[#F6F8F5] border border-[#DCE4D9] rounded-lg hover:bg-[#EDF2EC] cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {t.scanner.askChatbotBtn}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D50]">
                  <CheckCircle2 className={`w-3.5 h-3.5 ${result.savedToDatabase ? 'text-[#1B6B46]' : 'text-[#4B5D50]'}`} />
                  <span>{result.savedToDatabase ? t.scanner.savedNote : t.scanner.notSavedNote}</span>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => openAuthModal('signin')}
                      className="font-semibold text-[#1B6B46] hover:underline cursor-pointer"
                    >
                      {t.nav.signIn}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
