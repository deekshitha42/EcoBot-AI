export type Language = 'en' | 'kn' | 'hi';

export type WasteCategory =
  | 'plastic'
  | 'paper'
  | 'cardboard'
  | 'food_waste'
  | 'batteries'
  | 'electronic_waste'
  | 'glass'
  | 'metal'
  | 'clothes'
  | 'medical_waste'
  | 'hazardous_waste'
  | 'unknown';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type RecyclabilityStatus = 'recyclable' | 'compostable' | 'special_disposal' | 'reusable' | 'non_recyclable' | 'uncertain';

export type ReportStatus = 'pending' | 'reviewing' | 'resolved' | 'rejected';

export interface WasteAnalysisResult {
  id?: string;
  itemName: string;
  material: string;
  category: WasteCategory;
  confidence: ConfidenceLevel;
  confidencePercent: number;
  isUnclear: boolean;
  uncertaintyNote: string;
  recyclability: RecyclabilityStatus;
  recyclabilityLabel: string;
  dustbinColor: string;
  segregationMethod: string;
  disposalInstructions: string[];
  recyclingPossibilities: string[];
  reuseIdeas: string[];
  compostingInstructions: string;
  safetyPrecautions: string[];
  localRecommendation: string;
  estimatedCo2SavedKg: number;
  estimatedWeightKg: number;
  savedToDatabase?: boolean;
  imagePreview?: string;
  createdAt?: string;
}

export interface DisposalGuide {
  id: string;
  category: Exclude<WasteCategory, 'unknown'>;
  title: string;
  binType: string;
  binColor: string;
  recyclable: RecyclabilityStatus;
  instructions: string[];
  reuseIdeas: string[];
  compostingTips: string;
  safetyPrecautions: string[];
  source: 'database' | 'reference';
  updatedAt?: string;
}

export interface RecyclingCentre {
  id: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  acceptedWasteTypes: WasteCategory[];
  phone: string;
  hours: string;
  directionsUrl: string;
  verificationStatus: 'verified' | 'sample';
  notes: string;
}

export interface WasteReport {
  id: string;
  reporterName: string;
  userId?: string | null;
  photoDataUrl: string;
  locationText: string;
  lat: number | null;
  lng: number | null;
  wasteType: WasteCategory;
  description: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  language: Language;
  createdAt?: string;
}

export interface SystemStatus {
  mongoConfigured: boolean;
  mongoConnected: boolean;
  mongoError?: string;
  geminiConfigured: boolean;
  adminPasscodeConfigured: boolean;
  adminBootstrapRequired: boolean;
}

export interface UserDashboardStats {
  mongoConnected: boolean;
  totalScans: number;
  recyclableCount: number;
  compostableCount: number;
  specialDisposalCount: number;
  estimatedWeightDivertedKg: number;
  estimatedCo2SavedKg: number;
  reportsCount: number;
  categoryBreakdown: Array<{ category: WasteCategory; count: number }>;
  recentActivity: Array<{
    id: string;
    itemName: string;
    category: WasteCategory;
    recyclability: RecyclabilityStatus;
    estimatedCo2SavedKg: number;
    createdAt: string;
  }>;
  recentReports: Array<{
    id: string;
    locationText: string;
    wasteType: WasteCategory;
    status: ReportStatus;
    createdAt: string;
  }>;
}

export interface AdminStats {
  mongoConnected: boolean;
  totalUsers: number;
  totalScans: number;
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  totalCentres: number;
  verifiedCentres: number;
  estimatedCo2SavedKg: number;
  estimatedWeightDivertedKg: number;
  categoryBreakdown: Array<{ category: WasteCategory; count: number }>;
  reportsByStatus: Array<{ status: ReportStatus; count: number }>;
}

export const WASTE_CATEGORY_META: Record<WasteCategory, { label: string; color: string; shortColor: string }> = {
  plastic: { label: 'Plastic', color: '#2563EB', shortColor: '#DBEAFE' },
  paper: { label: 'Paper', color: '#0891B2', shortColor: '#CFFAFE' },
  cardboard: { label: 'Cardboard', color: '#B45309', shortColor: '#FEF3C7' },
  food_waste: { label: 'Food Waste', color: '#15803D', shortColor: '#DCFCE7' },
  batteries: { label: 'Batteries', color: '#DC2626', shortColor: '#FEE2E2' },
  electronic_waste: { label: 'Electronic Waste', color: '#7C3AED', shortColor: '#EDE9FE' },
  glass: { label: 'Glass', color: '#0D9488', shortColor: '#CCFBF1' },
  metal: { label: 'Metal', color: '#475569', shortColor: '#E2E8F0' },
  clothes: { label: 'Clothes & Textiles', color: '#DB2777', shortColor: '#FCE7F3' },
  medical_waste: { label: 'Medical Waste', color: '#BE123C', shortColor: '#FFE4E6' },
  hazardous_waste: { label: 'Hazardous Waste', color: '#991B1B', shortColor: '#FEE2E2' },
  unknown: { label: 'Unclear / Other', color: '#64748B', shortColor: '#F1F5F9' },
};

export const ALL_WASTE_CATEGORIES: Array<Exclude<WasteCategory, 'unknown'>> = [
  'plastic',
  'paper',
  'cardboard',
  'food_waste',
  'batteries',
  'electronic_waste',
  'glass',
  'metal',
  'clothes',
  'medical_waste',
  'hazardous_waste',
];
