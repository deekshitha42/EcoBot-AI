import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  AdminStats,
  AuthUser,
  ChatMessage,
  DisposalGuide,
  Language,
  RecyclingCentre,
  ReportStatus,
  UserDashboardStats,
  WasteAnalysisResult,
  WasteCategory,
  WasteReport,
} from '../types/eco';

function tsToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function clampStr(val: string | undefined | null, max: number): string {
  return (val || '').trim().slice(0, max);
}

function clampNum(val: number | undefined | null, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export async function ensureUserProfile(fbUser: User, preferredLanguage: Language): Promise<AuthUser> {
  const path = `users/${fbUser.uid}`;
  const ref = doc(db, 'users', fbUser.uid);
  const isBootAdmin =
    fbUser.emailVerified &&
    (fbUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      let isAdminRole = d.role === 'admin' || isBootAdmin;
      if (!isAdminRole && fbUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
          if (adminDoc.exists()) isAdminRole = true;
        } catch {
          // Ignore non-admin lookup failures
        }
      }
      return {
        id: fbUser.uid,
        name: typeof d.name === 'string' && d.name ? d.name : fbUser.displayName || 'EcoBot User',
        email: typeof d.email === 'string' ? d.email : fbUser.email || '',
        role: isAdminRole ? 'admin' : 'user',
        language: d.language === 'kn' || d.language === 'hi' ? d.language : 'en',
        createdAt: tsToIso(d.createdAt),
      };
    }

    const newProfile = {
      uid: fbUser.uid,
      name: clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'EcoBot User', 100),
      email: clampStr(fbUser.email || '', 180),
      role: isBootAdmin ? 'admin' : 'user',
      language: preferredLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      id: fbUser.uid,
      name: newProfile.name,
      email: newProfile.email,
      role: isBootAdmin ? 'admin' : 'user',
      language: preferredLanguage,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWasteScanToFirestore(
  user: AuthUser,
  result: Omit<WasteAnalysisResult, 'id' | 'savedToDatabase' | 'imagePreview' | 'createdAt'>,
  language: Language
): Promise<string> {
  const path = 'waste_scans';
  try {
    const docRef = await addDoc(collection(db, path), {
      userId: user.id,
      userName: clampStr(user.name || 'EcoBot User', 100),
      itemName: clampStr(result.itemName || 'Unidentified item', 200),
      material: clampStr(result.material || 'Unknown', 200),
      category: result.category,
      confidence: result.confidence,
      confidencePercent: clampNum(result.confidencePercent, 0, 100),
      isUnclear: Boolean(result.isUnclear),
      uncertaintyNote: clampStr(result.uncertaintyNote, 600),
      recyclability: result.recyclability,
      recyclabilityLabel: clampStr(result.recyclabilityLabel, 120),
      dustbinColor: clampStr(result.dustbinColor, 120),
      segregationMethod: clampStr(result.segregationMethod, 500),
      estimatedWeightKg: clampNum(result.estimatedWeightKg, 0, 50),
      estimatedCo2SavedKg: clampNum(result.estimatedCo2SavedKg, 0, 100),
      language,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserDashboardFromFirestore(userId: string): Promise<UserDashboardStats> {
  const scanPath = 'waste_scans';
  const reportPath = 'waste_reports';
  try {
    const scansQ = query(
      collection(db, scanPath),
      where('userId', '==', userId),
      limit(200)
    );
    const reportsQ = query(
      collection(db, reportPath),
      where('userId', '==', userId),
      limit(50)
    );

    const [scansSnap, reportsSnap] = await Promise.all([getDocs(scansQ), getDocs(reportsQ)]);

    const catMap = new Map<WasteCategory, number>();
    let recyclableCount = 0;
    let compostableCount = 0;
    let specialDisposalCount = 0;
    let weight = 0;
    let co2 = 0;

    const recentActivity: UserDashboardStats['recentActivity'] = [];
    const sortedScans = scansSnap.docs
      .map((docSnap) => ({ id: docSnap.id, data: docSnap.data(), iso: tsToIso(docSnap.data().createdAt) }))
      .sort((a, b) => Date.parse(b.iso) - Date.parse(a.iso));

    for (const item of sortedScans) {
      const s = item.data;
      const cat = s.category as WasteCategory;
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
      if (s.recyclability === 'recyclable' || s.recyclability === 'reusable') recyclableCount++;
      if (s.recyclability === 'compostable') compostableCount++;
      if (s.recyclability === 'special_disposal') specialDisposalCount++;
      weight += Number(s.estimatedWeightKg) || 0;
      co2 += Number(s.estimatedCo2SavedKg) || 0;

      if (recentActivity.length < 15) {
        recentActivity.push({
          id: item.id,
          itemName: String(s.itemName || 'Item'),
          category: cat,
          recyclability: s.recyclability,
          estimatedCo2SavedKg: Number(s.estimatedCo2SavedKg) || 0,
          createdAt: item.iso,
        });
      }
    }

    const recentReports: UserDashboardStats['recentReports'] = reportsSnap.docs
      .map((docSnap) => {
        const r = docSnap.data();
        return {
          id: docSnap.id,
          locationText: String(r.locationText || ''),
          wasteType: r.wasteType as WasteCategory,
          status: r.status as ReportStatus,
          createdAt: tsToIso(r.createdAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return {
      mongoConnected: true,
      totalScans: scansSnap.size,
      recyclableCount,
      compostableCount,
      specialDisposalCount,
      estimatedWeightDivertedKg: Number(weight.toFixed(2)),
      estimatedCo2SavedKg: Number(co2.toFixed(2)),
      reportsCount: reportsSnap.size,
      categoryBreakdown: Array.from(catMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
      recentActivity,
      recentReports,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, scanPath);
  }
}

export async function compressPhotoThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 480;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      let dataUrl = canvas.toDataURL('image/jpeg', 0.65);
      if (dataUrl.length > 170000) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.4);
      }
      resolve(dataUrl.length <= 179000 ? dataUrl : '');
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('');
    };
    img.src = objectUrl;
  });
}

export async function createWasteReportInFirestore(
  user: AuthUser,
  payload: {
    reporterName: string;
    locationText: string;
    lat?: number;
    lng?: number;
    wasteType: WasteCategory;
    description: string;
    photoThumbnail: string;
  }
): Promise<WasteReport> {
  const path = 'waste_reports';
  try {
    const data: Record<string, unknown> = {
      userId: user.id,
      reporterName: clampStr(payload.reporterName || user.name || 'Community reporter', 100),
      locationText: clampStr(payload.locationText, 300),
      wasteType: payload.wasteType,
      description: clampStr(payload.description, 1200),
      photoThumbnail: payload.photoThumbnail.length <= 180000 ? payload.photoThumbnail : '',
      status: 'pending',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof payload.lat === 'number' && Number.isFinite(payload.lat)) {
      data.lat = clampNum(payload.lat, -90, 90);
    }
    if (typeof payload.lng === 'number' && Number.isFinite(payload.lng)) {
      data.lng = clampNum(payload.lng, -180, 180);
    }

    const ref = await addDoc(collection(db, path), data);
    return {
      id: ref.id,
      userId: user.id,
      reporterName: String(data.reporterName),
      photoDataUrl: String(data.photoThumbnail),
      locationText: String(data.locationText),
      lat: typeof data.lat === 'number' ? data.lat : null,
      lng: typeof data.lng === 'number' ? data.lng : null,
      wasteType: payload.wasteType,
      description: String(data.description),
      status: 'pending',
      adminNotes: '',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadReportsFromFirestore(user: AuthUser): Promise<WasteReport[]> {
  const path = 'waste_reports';
  try {
    const q =
      user.role === 'admin'
        ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
        : query(collection(db, path), where('userId', '==', user.id), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const r = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(r.userId || ''),
          reporterName: String(r.reporterName || 'Community reporter'),
          photoDataUrl: String(r.photoThumbnail || ''),
          locationText: String(r.locationText || ''),
          lat: typeof r.lat === 'number' ? r.lat : null,
          lng: typeof r.lng === 'number' ? r.lng : null,
          wasteType: r.wasteType as WasteCategory,
          description: String(r.description || ''),
          status: r.status as ReportStatus,
          adminNotes: String(r.adminNotes || ''),
          createdAt: tsToIso(r.createdAt),
          updatedAt: tsToIso(r.updatedAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateReportStatusInFirestore(
  reportId: string,
  status: ReportStatus,
  adminNotes: string
): Promise<void> {
  const path = `waste_reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'waste_reports', reportId), {
      status,
      adminNotes: clampStr(adminNotes, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadChatMessagesFromFirestore(userId: string): Promise<ChatMessage[]> {
  const path = 'chat_messages';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const m = d.data();
        return {
          id: d.id,
          role: (m.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
          content: String(m.content || ''),
          language: (m.language === 'kn' || m.language === 'hi' ? m.language : 'en') as Language,
          createdAt: tsToIso(m.createdAt),
        };
      })
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveChatMessageToFirestore(
  userId: string,
  role: 'user' | 'assistant',
  content: string,
  language: Language
): Promise<void> {
  const path = 'chat_messages';
  try {
    await addDoc(collection(db, path), {
      userId,
      role,
      content: clampStr(content, 4000),
      language,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadVerifiedCentresFromFirestore(): Promise<RecyclingCentre[]> {
  const path = 'recycling_centres';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const c = d.data();
      const lat = Number(c.lat);
      const lng = Number(c.lng);
      return {
        id: d.id,
        name: String(c.name || ''),
        address: String(c.address || ''),
        city: String(c.city || ''),
        lat,
        lng,
        acceptedWasteTypes: Array.isArray(c.acceptedWasteTypes) ? c.acceptedWasteTypes : [],
        phone: String(c.phone || ''),
        hours: String(c.hours || ''),
        directionsUrl:
          typeof c.directionsUrl === 'string' && c.directionsUrl.startsWith('http')
            ? c.directionsUrl
            : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
        verificationStatus: c.verificationStatus === 'sample' ? 'sample' : 'verified',
        notes: String(c.notes || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addVerifiedCentreToFirestore(
  adminUid: string,
  payload: {
    name: string;
    address: string;
    city: string;
    lat: number;
    lng: number;
    acceptedWasteTypes: WasteCategory[];
    phone: string;
    hours: string;
  }
): Promise<void> {
  const path = 'recycling_centres';
  try {
    const lat = clampNum(payload.lat, -90, 90);
    const lng = clampNum(payload.lng, -180, 180);
    await addDoc(collection(db, path), {
      name: clampStr(payload.name, 200),
      address: clampStr(payload.address, 350),
      city: clampStr(payload.city, 100),
      lat,
      lng,
      acceptedWasteTypes: payload.acceptedWasteTypes.filter((c) => c !== 'unknown').slice(0, 11),
      phone: clampStr(payload.phone, 80),
      hours: clampStr(payload.hours, 150),
      directionsUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
      verificationStatus: 'verified',
      notes: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteVerifiedCentreFromFirestore(centreId: string): Promise<void> {
  const path = `recycling_centres/${centreId}`;
  try {
    await deleteDoc(doc(db, 'recycling_centres', centreId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCustomGuidesFromFirestore(): Promise<DisposalGuide[]> {
  const path = 'disposal_guides';
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const g = d.data();
      return {
        id: d.id,
        category: g.category as Exclude<WasteCategory, 'unknown'>,
        title: String(g.title || ''),
        binType: String(g.binType || ''),
        binColor: String(g.binColor || ''),
        recyclable: g.recyclable,
        instructions: Array.isArray(g.instructions) ? g.instructions : [],
        reuseIdeas: Array.isArray(g.reuseIdeas) ? g.reuseIdeas : [],
        compostingTips: String(g.compostingTips || ''),
        safetyPrecautions: Array.isArray(g.safetyPrecautions) ? g.safetyPrecautions : [],
        source: 'database',
        updatedAt: tsToIso(g.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomGuideToFirestore(
  adminUid: string,
  guide: {
    category: Exclude<WasteCategory, 'unknown'>;
    title: string;
    binType: string;
    binColor: string;
    recyclable: DisposalGuide['recyclable'];
    instructions: string[];
    reuseIdeas: string[];
    compostingTips: string;
    safetyPrecautions: string[];
  }
): Promise<void> {
  const path = `disposal_guides/${guide.category}`;
  try {
    await setDoc(doc(db, 'disposal_guides', guide.category), {
      category: guide.category,
      title: clampStr(guide.title, 160),
      binType: clampStr(guide.binType, 120),
      binColor: clampStr(guide.binColor, 100),
      recyclable: guide.recyclable,
      instructions: guide.instructions.slice(0, 12),
      reuseIdeas: guide.reuseIdeas.slice(0, 10),
      compostingTips: clampStr(guide.compostingTips, 600),
      safetyPrecautions: guide.safetyPrecautions.slice(0, 10),
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadAdminDataFromFirestore(): Promise<{
  overview: AdminStats;
  users: AuthUser[];
  scans: Array<{
    id: string;
    userName: string;
    itemName: string;
    material: string;
    category: WasteCategory;
    confidence: string;
    recyclability: string;
    estimatedCo2SavedKg: number;
    createdAt: string;
  }>;
  reports: WasteReport[];
  centres: RecyclingCentre[];
}> {
  try {
    const [
      usersCountSnap,
      usersSnap,
      scansSnap,
      reportsSnap,
      centresSnap,
    ] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'waste_scans'), orderBy('createdAt', 'desc'), limit(150))),
      getDocs(query(collection(db, 'waste_reports'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'recycling_centres'), orderBy('createdAt', 'desc'), limit(100))),
    ]);

    const users: AuthUser[] = usersSnap.docs.map((d) => {
      const u = d.data();
      return {
        id: d.id,
        name: String(u.name || ''),
        email: String(u.email || ''),
        role: u.role === 'admin' ? 'admin' : 'user',
        language: (u.language === 'kn' || u.language === 'hi' ? u.language : 'en') as Language,
        createdAt: tsToIso(u.createdAt),
      };
    });

    const catMap = new Map<WasteCategory, number>();
    let co2 = 0;
    let weight = 0;
    const scans = scansSnap.docs.map((d) => {
      const s = d.data();
      const cat = s.category as WasteCategory;
      catMap.set(cat, (catMap.get(cat) || 0) + 1);
      co2 += Number(s.estimatedCo2SavedKg) || 0;
      weight += Number(s.estimatedWeightKg) || 0;
      return {
        id: d.id,
        userName: String(s.userName || 'User'),
        itemName: String(s.itemName || ''),
        material: String(s.material || ''),
        category: cat,
        confidence: String(s.confidence || 'medium'),
        recyclability: String(s.recyclability || ''),
        estimatedCo2SavedKg: Number(s.estimatedCo2SavedKg) || 0,
        createdAt: tsToIso(s.createdAt),
      };
    });

    const statusMap = new Map<ReportStatus, number>([
      ['pending', 0],
      ['reviewing', 0],
      ['resolved', 0],
      ['rejected', 0],
    ]);
    const reports: WasteReport[] = reportsSnap.docs.map((d) => {
      const r = d.data();
      const st = r.status as ReportStatus;
      statusMap.set(st, (statusMap.get(st) || 0) + 1);
      return {
        id: d.id,
        userId: String(r.userId || ''),
        reporterName: String(r.reporterName || 'Community reporter'),
        photoDataUrl: String(r.photoThumbnail || ''),
        locationText: String(r.locationText || ''),
        lat: typeof r.lat === 'number' ? r.lat : null,
        lng: typeof r.lng === 'number' ? r.lng : null,
        wasteType: r.wasteType as WasteCategory,
        description: String(r.description || ''),
        status: st,
        adminNotes: String(r.adminNotes || ''),
        createdAt: tsToIso(r.createdAt),
        updatedAt: tsToIso(r.updatedAt),
      };
    });

    const centres: RecyclingCentre[] = centresSnap.docs.map((d) => {
      const c = d.data();
      const lat = Number(c.lat);
      const lng = Number(c.lng);
      return {
        id: d.id,
        name: String(c.name || ''),
        address: String(c.address || ''),
        city: String(c.city || ''),
        lat,
        lng,
        acceptedWasteTypes: Array.isArray(c.acceptedWasteTypes) ? c.acceptedWasteTypes : [],
        phone: String(c.phone || ''),
        hours: String(c.hours || ''),
        directionsUrl:
          typeof c.directionsUrl === 'string' && c.directionsUrl.startsWith('http')
            ? c.directionsUrl
            : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
        verificationStatus: c.verificationStatus === 'sample' ? 'sample' : 'verified',
        notes: String(c.notes || ''),
      };
    });

    const verifiedCentres = centres.filter((c) => c.verificationStatus === 'verified').length;

    return {
      overview: {
        mongoConnected: true,
        totalUsers: usersCountSnap.data().count,
        totalScans: scans.length,
        totalReports: reports.length,
        pendingReports: statusMap.get('pending') || 0,
        resolvedReports: statusMap.get('resolved') || 0,
        totalCentres: centres.length,
        verifiedCentres,
        estimatedCo2SavedKg: Number(co2.toFixed(2)),
        estimatedWeightDivertedKg: Number(weight.toFixed(2)),
        categoryBreakdown: Array.from(catMap.entries())
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => b.count - a.count),
        reportsByStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      },
      users,
      scans,
      reports,
      centres,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_overview');
  }
}
