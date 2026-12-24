import mongoose, { Schema, type Model, type Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: 'user' | 'admin';
  language: 'en' | 'kn' | 'hi';
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    language: { type: String, enum: ['en', 'kn', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

export interface IWasteScan extends Document {
  userId?: mongoose.Types.ObjectId | null;
  userName: string;
  imagePreview: string;
  itemName: string;
  material: string;
  category: string;
  confidence: 'high' | 'medium' | 'low';
  confidencePercent: number;
  isUnclear: boolean;
  uncertaintyNote: string;
  recyclability: string;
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
  language: 'en' | 'kn' | 'hi';
  createdAt: Date;
}

const WasteScanSchema = new Schema<IWasteScan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    userName: { type: String, default: 'Guest', maxlength: 100 },
    imagePreview: { type: String, default: '' },
    itemName: { type: String, required: true, maxlength: 200 },
    material: { type: String, default: 'Unknown', maxlength: 200 },
    category: { type: String, required: true, index: true },
    confidence: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    confidencePercent: { type: Number, default: 0, min: 0, max: 100 },
    isUnclear: { type: Boolean, default: false },
    uncertaintyNote: { type: String, default: '' },
    recyclability: { type: String, default: 'uncertain' },
    recyclabilityLabel: { type: String, default: '' },
    dustbinColor: { type: String, default: '' },
    segregationMethod: { type: String, default: '' },
    disposalInstructions: { type: [String], default: [] },
    recyclingPossibilities: { type: [String], default: [] },
    reuseIdeas: { type: [String], default: [] },
    compostingInstructions: { type: String, default: '' },
    safetyPrecautions: { type: [String], default: [] },
    localRecommendation: { type: String, default: '' },
    estimatedCo2SavedKg: { type: Number, default: 0, min: 0 },
    estimatedWeightKg: { type: Number, default: 0, min: 0 },
    language: { type: String, enum: ['en', 'kn', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

export interface IRecyclingCentre extends Document {
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  acceptedWasteTypes: string[];
  phone: string;
  hours: string;
  directionsUrl: string;
  verificationStatus: 'verified' | 'sample';
  notes: string;
  createdAt: Date;
}

const RecyclingCentreSchema = new Schema<IRecyclingCentre>(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    address: { type: String, required: true, trim: true, maxlength: 350 },
    city: { type: String, default: '', trim: true, maxlength: 100 },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    acceptedWasteTypes: { type: [String], default: [] },
    phone: { type: String, default: '', maxlength: 80 },
    hours: { type: String, default: '', maxlength: 150 },
    directionsUrl: { type: String, default: '', maxlength: 400 },
    verificationStatus: { type: String, enum: ['verified', 'sample'], default: 'verified' },
    notes: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

export interface IWasteReport extends Document {
  userId?: mongoose.Types.ObjectId | null;
  reporterName: string;
  photoDataUrl: string;
  locationText: string;
  lat: number | null;
  lng: number | null;
  wasteType: string;
  description: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'rejected';
  adminNotes: string;
  createdAt: Date;
  updatedAt: Date;
}

const WasteReportSchema = new Schema<IWasteReport>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    reporterName: { type: String, default: 'Anonymous resident', maxlength: 100 },
    photoDataUrl: { type: String, default: '' },
    locationText: { type: String, required: true, maxlength: 300 },
    lat: { type: Number, default: null, min: -90, max: 90 },
    lng: { type: Number, default: null, min: -180, max: 180 },
    wasteType: { type: String, required: true },
    description: { type: String, required: true, maxlength: 1200 },
    status: { type: String, enum: ['pending', 'reviewing', 'resolved', 'rejected'], default: 'pending', index: true },
    adminNotes: { type: String, default: '', maxlength: 600 },
  },
  { timestamps: true }
);

export interface IChatMessage extends Document {
  userId?: mongoose.Types.ObjectId | null;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  language: 'en' | 'kn' | 'hi';
  createdAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    sessionId: { type: String, required: true, index: true, maxlength: 120 },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    language: { type: String, enum: ['en', 'kn', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

export interface IDisposalGuide extends Document {
  category: string;
  title: string;
  binType: string;
  binColor: string;
  recyclable: string;
  instructions: string[];
  reuseIdeas: string[];
  compostingTips: string;
  safetyPrecautions: string[];
  updatedAt: Date;
}

const DisposalGuideSchema = new Schema<IDisposalGuide>(
  {
    category: { type: String, required: true, unique: true },
    title: { type: String, required: true, maxlength: 160 },
    binType: { type: String, required: true, maxlength: 120 },
    binColor: { type: String, required: true, maxlength: 100 },
    recyclable: { type: String, required: true },
    instructions: { type: [String], default: [] },
    reuseIdeas: { type: [String], default: [] },
    compostingTips: { type: String, default: '' },
    safetyPrecautions: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const UserModel: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const WasteScanModel: Model<IWasteScan> = mongoose.models.WasteScan || mongoose.model<IWasteScan>('WasteScan', WasteScanSchema);
export const RecyclingCentreModel: Model<IRecyclingCentre> =
  mongoose.models.RecyclingCentre || mongoose.model<IRecyclingCentre>('RecyclingCentre', RecyclingCentreSchema);
export const WasteReportModel: Model<IWasteReport> =
  mongoose.models.WasteReport || mongoose.model<IWasteReport>('WasteReport', WasteReportSchema);
export const ChatMessageModel: Model<IChatMessage> =
  mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);
export const DisposalGuideModel: Model<IDisposalGuide> =
  mongoose.models.DisposalGuide || mongoose.model<IDisposalGuide>('DisposalGuide', DisposalGuideSchema);
