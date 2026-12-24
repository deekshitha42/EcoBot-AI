import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  UserModel,
  WasteScanModel,
  RecyclingCentreModel,
  WasteReportModel,
  ChatMessageModel,
  DisposalGuideModel,
} from './server/models.ts';
import { REFERENCE_DISPOSAL_GUIDES, SAMPLE_RECYCLING_CENTRES } from './server/referenceData.ts';
import {
  analyzeWasteImageWithGemini,
  chatWithEcoBot,
  identifyWasteByNameWithGemini,
  isGeminiConfigured,
} from './server/gemini.ts';
import {
  createRateLimiter,
  detectImageMimeFromMagicBytes,
  hashPassword,
  isSafeHttpUrl,
  isValidObjectId,
  safeEqualString,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type SessionPayload,
} from './server/security.ts';
import type { Language, WasteCategory } from './src/types/eco.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_CATEGORIES = [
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
  'unknown',
] as const;

const ALLOWED_LANGUAGES = ['en', 'kn', 'hi'] as const;

let mongoConfigured = false;
let mongoConnected = false;
let mongoError = '';

function sanitizeMongoUri(raw: string): string {
  let cleaned = raw.trim();
  // Strip accidental "MONGODB_URI=" prefix if pasted directly from a snippet
  if (/^MONGODB_URI\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^MONGODB_URI\s*=\s*/i, '').trim();
  }
  // Strip matching surrounding single or double quotes
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

async function connectMongo(): Promise<void> {
  const rawUri = process.env.MONGODB_URI?.trim();
  if (!rawUri) {
    mongoConfigured = false;
    mongoConnected = false;
    mongoError = '';
    return;
  }

  const uri = sanitizeMongoUri(rawUri);
  mongoConfigured = true;

  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    mongoConnected = false;
    mongoError = '';
    return;
  }

  if (uri.includes('<db_password>') || uri.includes('<password>') || uri.includes('<username>')) {
    mongoConnected = false;
    mongoError = '';
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = mongoose.connection.readyState === 1;
    mongoError = '';
    mongoose.connection.on('connected', () => {
      mongoConnected = true;
      mongoError = '';
    });
    mongoose.connection.on('disconnected', () => {
      mongoConnected = false;
    });
    mongoose.connection.on('error', () => {
      mongoConnected = false;
    });
  } catch {
    mongoConnected = false;
    mongoError = '';
  }
}

interface AuthedRequest extends Request {
  auth?: SessionPayload | null;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    req.auth = verifySessionToken(token);
  } else {
    req.auth = null;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({ error: 'Admin access is required.' });
    return;
  }
  next();
}

function requireMongo(_req: Request, res: Response, next: NextFunction): void {
  if (!mongoConnected) {
    res.status(503).json({
      error:
        mongoError ||
        (mongoConfigured
          ? 'MongoDB is configured but currently unreachable. Please verify MONGODB_URI and database connectivity.'
          : 'MongoDB is not configured yet. Add MONGODB_URI in Settings > Secrets to enable persistent accounts, history, reports, and admin management.'),
      code: 'MONGODB_NOT_READY',
    });
    return;
  }
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  language: z.enum(ALLOWED_LANGUAGES).optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
});

const adminPasscodeSchema = z.object({
  passcode: z.string().min(1).max(128),
});

const identifyTextSchema = z.object({
  itemName: z.string().trim().min(2).max(140),
  language: z.enum(ALLOWED_LANGUAGES).optional().default('en'),
});

const chatSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  sessionId: z.string().trim().min(1).max(120).optional().default('default'),
  language: z.enum(ALLOWED_LANGUAGES).optional().default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

const centreSchema = z.object({
  name: z.string().trim().min(2).max(200),
  address: z.string().trim().min(4).max(350),
  city: z.string().trim().max(100).optional().default(''),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  acceptedWasteTypes: z.array(z.enum(ALLOWED_CATEGORIES)).min(1).max(12),
  phone: z.string().trim().max(80).optional().default(''),
  hours: z.string().trim().max(150).optional().default(''),
  directionsUrl: z.string().trim().max(400).optional().default(''),
  verificationStatus: z.enum(['verified', 'sample']).optional().default('verified'),
  notes: z.string().trim().max(500).optional().default(''),
});

const guideSchema = z.object({
  category: z.enum(ALLOWED_CATEGORIES).refine((c) => c !== 'unknown', 'Select a valid category'),
  title: z.string().trim().min(2).max(160),
  binType: z.string().trim().min(2).max(120),
  binColor: z.string().trim().min(2).max(100),
  recyclable: z.enum(['recyclable', 'compostable', 'special_disposal', 'reusable', 'non_recyclable', 'uncertain']),
  instructions: z.array(z.string().trim().min(1).max(400)).min(1).max(12),
  reuseIdeas: z.array(z.string().trim().min(1).max(300)).max(10).optional().default([]),
  compostingTips: z.string().trim().max(600).optional().default(''),
  safetyPrecautions: z.array(z.string().trim().min(1).max(400)).max(10).optional().default([]),
});

const reportStatusSchema = z.object({
  status: z.enum(['pending', 'reviewing', 'resolved', 'rejected']),
  adminNotes: z.string().trim().max(600).optional().default(''),
});

function formatCentreDoc(doc: {
  _id: unknown;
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
}) {
  return {
    id: String(doc._id),
    name: doc.name,
    address: doc.address,
    city: doc.city || '',
    lat: doc.lat,
    lng: doc.lng,
    acceptedWasteTypes: doc.acceptedWasteTypes as WasteCategory[],
    phone: doc.phone || '',
    hours: doc.hours || '',
    directionsUrl:
      doc.directionsUrl && isSafeHttpUrl(doc.directionsUrl)
        ? doc.directionsUrl
        : `https://www.openstreetmap.org/?mlat=${doc.lat}&mlon=${doc.lng}#map=16/${doc.lat}/${doc.lng}`,
    verificationStatus: doc.verificationStatus,
    notes: doc.notes || '',
  };
}

async function getAdminBootstrapState() {
  const adminPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  let adminCount = 0;
  if (mongoConnected) {
    adminCount = await UserModel.countDocuments({ role: 'admin' });
  }
  return {
    adminPasscodeConfigured,
    adminBootstrapRequired: mongoConnected && !adminPasscodeConfigured && adminCount === 0,
  };
}

async function startServer() {
  await connectMongo();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(attachAuth);

  // Basic security headers (compatible with AI Studio iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // System health / integration readiness
  app.get('/api/status', async (_req, res) => {
    try {
      const adminState = await getAdminBootstrapState();
      res.json({
        mongoConfigured,
        mongoConnected,
        mongoError: mongoError || undefined,
        geminiConfigured: isGeminiConfigured(),
        ...adminState,
      });
    } catch {
      res.status(500).json({ error: 'Unable to check server status.' });
    }
  });

  // Auth routes
  app.post('/api/auth/register', createRateLimiter(20, 15 * 60 * 1000), requireMongo, async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid name, email, and password (8+ characters).' });
      return;
    }
    try {
      const existing = await UserModel.findOne({ email: parsed.data.email.toLowerCase() }).lean();
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      const { hash, salt } = hashPassword(parsed.data.password);
      const user = await UserModel.create({
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        passwordHash: hash,
        passwordSalt: salt,
        role: 'user',
        language: parsed.data.language,
      });
      const token = signSessionToken({
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
      });
      res.status(201).json({
        token,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          language: user.language,
          createdAt: user.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  app.post('/api/auth/login', createRateLimiter(30, 15 * 60 * 1000), requireMongo, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter both a valid email address and password.' });
      return;
    }
    try {
      const user = await UserModel.findOne({ email: parsed.data.email.toLowerCase() });
      if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)) {
        res.status(401).json({ error: 'Incorrect email or password.' });
        return;
      }
      const token = signSessionToken({
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: user.role,
      });
      res.json({
        token,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          language: user.language,
          createdAt: user.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  // One-time first-run admin bootstrap when ADMIN_PASSCODE is unset and no admin exists yet
  app.post('/api/auth/admin-bootstrap', createRateLimiter(10, 15 * 60 * 1000), requireMongo, async (req, res) => {
    const adminPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (adminPasscode) {
      res.status(403).json({ error: 'Admin access is managed by the server passcode.' });
      return;
    }
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid admin name, email, and password (8+ characters).' });
      return;
    }
    try {
      const existingAdmin = await UserModel.findOne({ role: 'admin' }).lean();
      if (existingAdmin) {
        res.status(409).json({ error: 'An admin account has already been set up. Please sign in normally.' });
        return;
      }
      const existingEmail = await UserModel.findOne({ email: parsed.data.email.toLowerCase() });
      const { hash, salt } = hashPassword(parsed.data.password);
      let user;
      if (existingEmail) {
        existingEmail.role = 'admin';
        existingEmail.passwordHash = hash;
        existingEmail.passwordSalt = salt;
        existingEmail.name = parsed.data.name;
        user = await existingEmail.save();
      } else {
        user = await UserModel.create({
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          passwordHash: hash,
          passwordSalt: salt,
          role: 'admin',
          language: parsed.data.language,
        });
      }
      const token = signSessionToken({
        userId: String(user._id),
        email: user.email,
        name: user.name,
        role: 'admin',
      });
      res.status(201).json({
        token,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: 'admin',
          language: user.language,
          createdAt: user.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Unable to claim admin access right now.' });
    }
  });

  // Passcode admin sign-in (only active when ADMIN_PASSCODE is configured in env)
  app.post('/api/auth/admin-passcode', createRateLimiter(15, 15 * 60 * 1000), async (req, res) => {
    const serverPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (!serverPasscode) {
      res.status(400).json({ error: 'ADMIN_PASSCODE is not configured on the server.' });
      return;
    }
    const parsed = adminPasscodeSchema.safeParse(req.body);
    if (!parsed.success || !safeEqualString(parsed.data.passcode, serverPasscode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = signSessionToken({
      userId: 'env-admin',
      email: 'admin@ecobot.local',
      name: 'Administrator',
      role: 'admin',
    });
    res.json({
      token,
      user: {
        id: 'env-admin',
        name: 'Administrator',
        email: 'admin@ecobot.local',
        role: 'admin',
        language: 'en',
      },
    });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Not signed in.' });
      return;
    }
    if (req.auth.userId === 'env-admin' || !mongoConnected) {
      res.json({
        user: {
          id: req.auth.userId,
          name: req.auth.name,
          email: req.auth.email,
          role: req.auth.role,
          language: 'en',
        },
      });
      return;
    }
    try {
      const user = await UserModel.findById(req.auth.userId).select('-passwordHash -passwordSalt').lean();
      if (!user) {
        res.status(401).json({ error: 'Account not found.' });
        return;
      }
      res.json({
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          language: user.language,
          createdAt: user.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to load profile.' });
    }
  });

  // Real Gemini Vision waste analysis (optional itemNameHint supported)
  app.post(
    '/api/waste/analyze',
    createRateLimiter(60, 10 * 60 * 1000),
    (req, res, next) => {
      upload.single('image')(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'Image is too large. Please upload a photo under 5 MB.' });
            return;
          }
          res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP image file.' });
          return;
        }
        next();
      });
    },
    async (req: AuthedRequest, res) => {
      if (!isGeminiConfigured()) {
        res.status(503).json({
          error: 'Gemini Vision API is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
          code: 'GEMINI_NOT_CONFIGURED',
        });
        return;
      }
      if (!req.file || !req.file.buffer?.length) {
        res.status(400).json({ error: 'Please upload or capture a photograph of the waste item.' });
        return;
      }

      const detectedMime = detectImageMimeFromMagicBytes(req.file.buffer);
      if (!detectedMime) {
        res.status(400).json({ error: 'Unsupported or corrupted image file. Use a clear JPEG, PNG, or WebP image.' });
        return;
      }

      const langRaw = String(req.body?.language || 'en');
      const language: Language = langRaw === 'kn' || langRaw === 'hi' ? langRaw : 'en';
      const itemNameHint = typeof req.body?.itemNameHint === 'string' ? req.body.itemNameHint.trim().slice(0, 120) : '';

      try {
        const base64Data = req.file.buffer.toString('base64');
        const result = await analyzeWasteImageWithGemini(base64Data, detectedMime, language, itemNameHint);

        let localRecommendation = result.localRecommendation;
        if (mongoConnected && result.category !== 'unknown') {
          const verifiedMatch = await RecyclingCentreModel.findOne({
            verificationStatus: 'verified',
            acceptedWasteTypes: result.category,
          }).lean();
          if (verifiedMatch) {
            localRecommendation = `Verified local drop-off available: ${verifiedMatch.name}, ${verifiedMatch.address}${verifiedMatch.hours ? ` (${verifiedMatch.hours})` : ''}.`;
          }
        }

        const imagePreview =
          req.file.buffer.length <= 900 * 1024 ? `data:${detectedMime};base64,${base64Data}` : '';

        let savedId: string | undefined;
        let savedToDatabase = false;
        let createdAt = new Date().toISOString();

        if (mongoConnected) {
          const validUserId =
            req.auth && req.auth.userId !== 'env-admin' && isValidObjectId(req.auth.userId)
              ? new mongoose.Types.ObjectId(req.auth.userId)
              : null;

          const doc = await WasteScanModel.create({
            userId: validUserId,
            userName: req.auth?.name || 'Guest',
            imagePreview,
            itemName: result.itemName,
            material: result.material,
            category: result.category,
            confidence: result.confidence,
            confidencePercent: result.confidencePercent,
            isUnclear: result.isUnclear,
            uncertaintyNote: result.uncertaintyNote,
            recyclability: result.recyclability,
            recyclabilityLabel: result.recyclabilityLabel,
            dustbinColor: result.dustbinColor,
            segregationMethod: result.segregationMethod,
            disposalInstructions: result.disposalInstructions,
            recyclingPossibilities: result.recyclingPossibilities,
            reuseIdeas: result.reuseIdeas,
            compostingInstructions: result.compostingInstructions,
            safetyPrecautions: result.safetyPrecautions,
            localRecommendation,
            estimatedCo2SavedKg: result.estimatedCo2SavedKg,
            estimatedWeightKg: result.estimatedWeightKg,
            language,
          });
          savedId = String(doc._id);
          savedToDatabase = true;
          createdAt = doc.createdAt.toISOString();
        }

        res.json({
          ...result,
          localRecommendation,
          id: savedId,
          savedToDatabase,
          createdAt,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        console.error('Gemini analyze error:', msg);
        if (msg === 'GEMINI_NOT_CONFIGURED') {
          res.status(503).json({ error: 'Gemini Vision API is not configured. Check Settings > Secrets.' });
          return;
        }
        if (msg.includes('403') || msg.toLowerCase().includes('permission_denied') || msg.toLowerCase().includes('api_key_invalid')) {
          res.status(502).json({ error: 'Gemini API rejected the key. Please verify GEMINI_API_KEY in Settings > Secrets.' });
          return;
        }
        if (msg.includes('429') || msg.toLowerCase().includes('resource_exhausted') || msg.toLowerCase().includes('quota')) {
          res.status(429).json({ error: 'The Gemini API quota is temporarily exhausted. Please try again in a minute or switch to Type Item Name / Disposal Guides.' });
          return;
        }
        if (msg.includes('503') || msg.toLowerCase().includes('high demand') || msg.toLowerCase().includes('unavailable')) {
          res.status(503).json({ error: 'The Gemini Vision service is temporarily busy. Please try again in a few seconds.' });
          return;
        }
        res.status(502).json({ error: 'Could not analyze the image right now. Please try uploading a clear photo again.' });
      }
    }
  );

  // Type waste item name directly for instant disposal guidance
  app.post('/api/waste/identify-text', createRateLimiter(60, 10 * 60 * 1000), async (req: AuthedRequest, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Gemini AI is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }
    const parsed = identifyTextSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a waste item name (at least 2 characters).' });
      return;
    }

    try {
      const result = await identifyWasteByNameWithGemini(parsed.data.itemName, parsed.data.language);

      let localRecommendation = result.localRecommendation;
      if (mongoConnected && result.category !== 'unknown') {
        const verifiedMatch = await RecyclingCentreModel.findOne({
          verificationStatus: 'verified',
          acceptedWasteTypes: result.category,
        }).lean();
        if (verifiedMatch) {
          localRecommendation = `Verified local drop-off available: ${verifiedMatch.name}, ${verifiedMatch.address}${verifiedMatch.hours ? ` (${verifiedMatch.hours})` : ''}.`;
        }
      }

      let savedId: string | undefined;
      let savedToDatabase = false;
      let createdAt = new Date().toISOString();

      if (mongoConnected && !result.isUnclear) {
        const validUserId =
          req.auth && req.auth.userId !== 'env-admin' && isValidObjectId(req.auth.userId)
            ? new mongoose.Types.ObjectId(req.auth.userId)
            : null;
        const doc = await WasteScanModel.create({
          userId: validUserId,
          userName: req.auth?.name || 'Guest',
          imagePreview: '',
          itemName: result.itemName,
          material: result.material,
          category: result.category,
          confidence: result.confidence,
          confidencePercent: result.confidencePercent,
          isUnclear: result.isUnclear,
          uncertaintyNote: result.uncertaintyNote,
          recyclability: result.recyclability,
          recyclabilityLabel: result.recyclabilityLabel,
          dustbinColor: result.dustbinColor,
          segregationMethod: result.segregationMethod,
          disposalInstructions: result.disposalInstructions,
          recyclingPossibilities: result.recyclingPossibilities,
          reuseIdeas: result.reuseIdeas,
          compostingInstructions: result.compostingInstructions,
          safetyPrecautions: result.safetyPrecautions,
          localRecommendation,
          estimatedCo2SavedKg: result.estimatedCo2SavedKg,
          estimatedWeightKg: result.estimatedWeightKg,
          language: parsed.data.language,
        });
        savedId = String(doc._id);
        savedToDatabase = true;
        createdAt = doc.createdAt.toISOString();
      }

      res.json({
        ...result,
        localRecommendation,
        id: savedId,
        savedToDatabase,
        createdAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      console.error('Gemini text identify error:', msg);
      if (msg.includes('429') || msg.toLowerCase().includes('resource_exhausted') || msg.toLowerCase().includes('quota')) {
        res.status(429).json({ error: 'The Gemini API quota is temporarily exhausted. Please try again in a minute.' });
        return;
      }
      res.status(502).json({ error: 'Could not look up that waste item right now. Please try again.' });
    }
  });

  // User waste identification history
  app.get('/api/waste/history', requireAuth, requireMongo, async (req: AuthedRequest, res) => {
    try {
      const filter =
        req.auth?.role === 'admin' && req.query.scope === 'all'
          ? {}
          : req.auth?.userId === 'env-admin'
            ? {}
            : { userId: new mongoose.Types.ObjectId(req.auth!.userId) };

      const scans = await WasteScanModel.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .select('-imagePreview')
        .lean();

      res.json({
        items: scans.map((s) => ({
          id: String(s._id),
          userName: s.userName,
          itemName: s.itemName,
          material: s.material,
          category: s.category,
          confidence: s.confidence,
          confidencePercent: s.confidencePercent,
          isUnclear: s.isUnclear,
          uncertaintyNote: s.uncertaintyNote,
          recyclability: s.recyclability,
          recyclabilityLabel: s.recyclabilityLabel,
          dustbinColor: s.dustbinColor,
          segregationMethod: s.segregationMethod,
          disposalInstructions: s.disposalInstructions,
          recyclingPossibilities: s.recyclingPossibilities,
          reuseIdeas: s.reuseIdeas,
          compostingInstructions: s.compostingInstructions,
          safetyPrecautions: s.safetyPrecautions,
          localRecommendation: s.localRecommendation,
          estimatedCo2SavedKg: s.estimatedCo2SavedKg,
          estimatedWeightKg: s.estimatedWeightKg,
          language: s.language,
          createdAt: s.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load waste scan history.' });
    }
  });

  // Disposal guides (DB overrides merged over clearly labelled reference guides)
  app.get('/api/guides', async (_req, res) => {
    try {
      if (!mongoConnected) {
        res.json({ guides: REFERENCE_DISPOSAL_GUIDES, source: 'reference' });
        return;
      }
      const dbGuides = await DisposalGuideModel.find().lean();
      const dbByCat = new Map(dbGuides.map((g) => [g.category, g]));
      const merged = REFERENCE_DISPOSAL_GUIDES.map((ref) => {
        const custom = dbByCat.get(ref.category);
        if (!custom) return ref;
        return {
          id: String(custom._id),
          category: custom.category as Exclude<WasteCategory, 'unknown'>,
          title: custom.title,
          binType: custom.binType,
          binColor: custom.binColor,
          recyclable: custom.recyclable as typeof ref.recyclable,
          instructions: custom.instructions,
          reuseIdeas: custom.reuseIdeas,
          compostingTips: custom.compostingTips,
          safetyPrecautions: custom.safetyPrecautions,
          source: 'database' as const,
          updatedAt: custom.updatedAt ? new Date(custom.updatedAt).toISOString() : undefined,
        };
      });
      res.json({ guides: merged, source: dbGuides.length > 0 ? 'mixed' : 'reference' });
    } catch {
      res.json({ guides: REFERENCE_DISPOSAL_GUIDES, source: 'reference' });
    }
  });

  // Nearby recycling centres (clearly distinguishes verified MongoDB centres vs sample listings)
  app.get('/api/centres', async (_req, res) => {
    try {
      if (!mongoConnected) {
        res.json({ centres: SAMPLE_RECYCLING_CENTRES, includesSample: true, mongoConnected: false });
        return;
      }
      const dbCentres = await RecyclingCentreModel.find().sort({ verificationStatus: -1, createdAt: -1 }).lean();
      if (dbCentres.length === 0) {
        res.json({ centres: SAMPLE_RECYCLING_CENTRES, includesSample: true, mongoConnected: true });
        return;
      }
      const formatted = dbCentres.map((c) => formatCentreDoc(c));
      const includesSample = formatted.some((c) => c.verificationStatus === 'sample');
      res.json({ centres: formatted, includesSample, mongoConnected: true });
    } catch {
      res.status(500).json({ error: 'Unable to load recycling centres.' });
    }
  });

  // Illegal dumping reports
  app.get('/api/reports', async (req: AuthedRequest, res) => {
    if (!mongoConnected) {
      res.json({ reports: [], mongoConnected: false });
      return;
    }
    try {
      const isAdmin = req.auth?.role === 'admin';
      const hasUserId = Boolean(req.auth && req.auth.userId !== 'env-admin' && isValidObjectId(req.auth.userId));
      const reports = await WasteReportModel.find(
        isAdmin
          ? {}
          : hasUserId
            ? { userId: new mongoose.Types.ObjectId(req.auth!.userId) }
            : {}
      )
        .sort({ createdAt: -1 })
        .limit(isAdmin ? 200 : 40)
        .lean();

      res.json({
        reports: reports.map((r) => {
          const isOwner = hasUserId && r.userId && String(r.userId) === req.auth!.userId;
          return {
            id: String(r._id),
            reporterName: isAdmin || isOwner ? r.reporterName : 'Community reporter',
            photoDataUrl: r.photoDataUrl || '',
            locationText: r.locationText,
            lat: r.lat,
            lng: r.lng,
            wasteType: r.wasteType,
            description: r.description,
            status: r.status,
            adminNotes: r.adminNotes || '',
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
          };
        }),
        mongoConnected: true,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load waste reports.' });
    }
  });

  app.post(
    '/api/reports',
    createRateLimiter(15, 15 * 60 * 1000),
    requireMongo,
    (req, res, next) => {
      upload.single('photo')(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'Photo is too large. Please keep uploads under 5 MB.' });
            return;
          }
          res.status(400).json({ error: 'Invalid photo format. Use JPEG, PNG, or WebP.' });
          return;
        }
        next();
      });
    },
    async (req: AuthedRequest, res) => {
      const locationText = typeof req.body?.locationText === 'string' ? req.body.locationText.trim() : '';
      const wasteType = typeof req.body?.wasteType === 'string' ? req.body.wasteType.trim() : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const reporterNameInput = typeof req.body?.reporterName === 'string' ? req.body.reporterName.trim() : '';
      const latRaw = req.body?.lat !== undefined && req.body?.lat !== '' ? Number(req.body.lat) : null;
      const lngRaw = req.body?.lng !== undefined && req.body?.lng !== '' ? Number(req.body.lng) : null;

      if (!locationText || locationText.length < 3 || locationText.length > 300) {
        res.status(400).json({ error: 'Please enter a valid location (3–300 characters).' });
        return;
      }
      if (!ALLOWED_CATEGORIES.includes(wasteType as (typeof ALLOWED_CATEGORIES)[number])) {
        res.status(400).json({ error: 'Please select a valid waste type.' });
        return;
      }
      if (!description || description.length < 10 || description.length > 1200) {
        res.status(400).json({ error: 'Please describe the dumping incident (at least 10 characters).' });
        return;
      }

      let photoDataUrl = '';
      if (req.file?.buffer?.length) {
        const mime = detectImageMimeFromMagicBytes(req.file.buffer);
        if (!mime) {
          res.status(400).json({ error: 'Uploaded photo appears invalid. Use JPEG, PNG, or WebP.' });
          return;
        }
        if (req.file.buffer.length > 2.5 * 1024 * 1024) {
          res.status(413).json({ error: 'Please compress the report photo under 2.5 MB.' });
          return;
        }
        photoDataUrl = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
      }

      const lat = latRaw !== null && Number.isFinite(latRaw) && latRaw >= -90 && latRaw <= 90 ? latRaw : null;
      const lng = lngRaw !== null && Number.isFinite(lngRaw) && lngRaw >= -180 && lngRaw <= 180 ? lngRaw : null;

      try {
        const validUserId =
          req.auth && req.auth.userId !== 'env-admin' && isValidObjectId(req.auth.userId)
            ? new mongoose.Types.ObjectId(req.auth.userId)
            : null;
        const report = await WasteReportModel.create({
          userId: validUserId,
          reporterName: (req.auth?.name || reporterNameInput || 'Community reporter').slice(0, 100),
          photoDataUrl,
          locationText,
          lat,
          lng,
          wasteType,
          description,
          status: 'pending',
        });

        res.status(201).json({
          report: {
            id: String(report._id),
            reporterName: report.reporterName,
            photoDataUrl: report.photoDataUrl,
            locationText: report.locationText,
            lat: report.lat,
            lng: report.lng,
            wasteType: report.wasteType,
            description: report.description,
            status: report.status,
            adminNotes: report.adminNotes,
            createdAt: report.createdAt,
          },
        });
      } catch {
        res.status(500).json({ error: 'Unable to submit report right now.' });
      }
    }
  );

  // EcoBot AI Chatbot
  app.get('/api/chat/history', requireAuth, requireMongo, async (req: AuthedRequest, res) => {
    try {
      if (req.auth!.userId === 'env-admin' || !isValidObjectId(req.auth!.userId)) {
        res.json({ messages: [] });
        return;
      }
      const messages = await ChatMessageModel.find({
        userId: new mongoose.Types.ObjectId(req.auth!.userId),
      })
        .sort({ createdAt: 1 })
        .limit(60)
        .lean();

      res.json({
        messages: messages.map((m) => ({
          id: String(m._id),
          role: m.role,
          content: m.content,
          language: m.language,
          createdAt: m.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load chat history.' });
    }
  });

  app.post('/api/chat', createRateLimiter(35, 10 * 60 * 1000), async (req: AuthedRequest, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'Gemini AI chatbot is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid message (up to 1,200 characters).' });
      return;
    }
    try {
      const reply = await chatWithEcoBot(parsed.data.history, parsed.data.message, parsed.data.language);
      let saved = false;
      if (mongoConnected && req.auth && req.auth.userId !== 'env-admin' && isValidObjectId(req.auth.userId)) {
        const uid = new mongoose.Types.ObjectId(req.auth.userId);
        await ChatMessageModel.insertMany([
          {
            userId: uid,
            sessionId: parsed.data.sessionId,
            role: 'user',
            content: parsed.data.message,
            language: parsed.data.language,
          },
          {
            userId: uid,
            sessionId: parsed.data.sessionId,
            role: 'assistant',
            content: reply,
            language: parsed.data.language,
          },
        ]);
        saved = true;
      }
      res.json({ reply, saved });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      console.error('EcoBot chat error:', msg);
      if (msg.includes('403') || msg.toLowerCase().includes('api_key_invalid')) {
        res.status(502).json({ error: 'Gemini API rejected the key. Verify GEMINI_API_KEY in Settings > Secrets.' });
        return;
      }
      res.status(502).json({ error: 'EcoBot could not reply right now. Please try again.' });
    }
  });

  // User Dashboard stats (strictly real data from MongoDB — never fabricated!)
  app.get('/api/dashboard/user', requireAuth, async (req: AuthedRequest, res) => {
    if (!mongoConnected) {
      res.json({
        mongoConnected: false,
        totalScans: 0,
        recyclableCount: 0,
        compostableCount: 0,
        specialDisposalCount: 0,
        estimatedWeightDivertedKg: 0,
        estimatedCo2SavedKg: 0,
        reportsCount: 0,
        categoryBreakdown: [],
        recentActivity: [],
        recentReports: [],
      });
      return;
    }

    try {
      const isEnvAdmin = req.auth!.userId === 'env-admin';
      const scanFilter = isEnvAdmin ? {} : { userId: new mongoose.Types.ObjectId(req.auth!.userId) };
      const reportFilter = isEnvAdmin ? {} : { userId: new mongoose.Types.ObjectId(req.auth!.userId) };

      const [scans, reports] = await Promise.all([
        WasteScanModel.find(scanFilter).sort({ createdAt: -1 }).select('-imagePreview').lean(),
        WasteReportModel.find(reportFilter).sort({ createdAt: -1 }).select('-photoDataUrl').limit(10).lean(),
      ]);

      const catMap = new Map<string, number>();
      let recyclableCount = 0;
      let compostableCount = 0;
      let specialDisposalCount = 0;
      let totalWeight = 0;
      let totalCo2 = 0;

      for (const s of scans) {
        catMap.set(s.category, (catMap.get(s.category) || 0) + 1);
        if (s.recyclability === 'recyclable' || s.recyclability === 'reusable') recyclableCount++;
        if (s.recyclability === 'compostable') compostableCount++;
        if (s.recyclability === 'special_disposal') specialDisposalCount++;
        totalWeight += Number(s.estimatedWeightKg) || 0;
        totalCo2 += Number(s.estimatedCo2SavedKg) || 0;
      }

      res.json({
        mongoConnected: true,
        totalScans: scans.length,
        recyclableCount,
        compostableCount,
        specialDisposalCount,
        estimatedWeightDivertedKg: Number(totalWeight.toFixed(2)),
        estimatedCo2SavedKg: Number(totalCo2.toFixed(2)),
        reportsCount: reports.length,
        categoryBreakdown: Array.from(catMap.entries())
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => b.count - a.count),
        recentActivity: scans.slice(0, 12).map((s) => ({
          id: String(s._id),
          itemName: s.itemName,
          category: s.category,
          recyclability: s.recyclability,
          estimatedCo2SavedKg: Number(s.estimatedCo2SavedKg) || 0,
          createdAt: s.createdAt,
        })),
        recentReports: reports.map((r) => ({
          id: String(r._id),
          locationText: r.locationText,
          wasteType: r.wasteType,
          status: r.status,
          createdAt: r.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load dashboard metrics.' });
    }
  });

  // Admin routes
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    if (!mongoConnected) {
      res.json({
        mongoConnected: false,
        totalUsers: 0,
        totalScans: 0,
        totalReports: 0,
        pendingReports: 0,
        resolvedReports: 0,
        totalCentres: 0,
        verifiedCentres: 0,
        estimatedCo2SavedKg: 0,
        estimatedWeightDivertedKg: 0,
        categoryBreakdown: [],
        reportsByStatus: [],
      });
      return;
    }
    try {
      const [totalUsers, scans, reports, totalCentres, verifiedCentres] = await Promise.all([
        UserModel.countDocuments(),
        WasteScanModel.find().select('category estimatedCo2SavedKg estimatedWeightKg').lean(),
        WasteReportModel.find().select('status').lean(),
        RecyclingCentreModel.countDocuments(),
        RecyclingCentreModel.countDocuments({ verificationStatus: 'verified' }),
      ]);

      const catMap = new Map<string, number>();
      let co2 = 0;
      let weight = 0;
      for (const s of scans) {
        catMap.set(s.category, (catMap.get(s.category) || 0) + 1);
        co2 += Number(s.estimatedCo2SavedKg) || 0;
        weight += Number(s.estimatedWeightKg) || 0;
      }

      const statusMap = new Map<string, number>([
        ['pending', 0],
        ['reviewing', 0],
        ['resolved', 0],
        ['rejected', 0],
      ]);
      for (const r of reports) {
        statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1);
      }

      res.json({
        mongoConnected: true,
        totalUsers,
        totalScans: scans.length,
        totalReports: reports.length,
        pendingReports: statusMap.get('pending') || 0,
        resolvedReports: statusMap.get('resolved') || 0,
        totalCentres,
        verifiedCentres,
        estimatedCo2SavedKg: Number(co2.toFixed(2)),
        estimatedWeightDivertedKg: Number(weight.toFixed(2)),
        categoryBreakdown: Array.from(catMap.entries())
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => b.count - a.count),
        reportsByStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load admin statistics.' });
    }
  });

  app.get('/api/admin/users', requireAdmin, requireMongo, async (_req, res) => {
    try {
      const users = await UserModel.find().select('-passwordHash -passwordSalt').sort({ createdAt: -1 }).limit(200).lean();
      res.json({
        users: users.map((u) => ({
          id: String(u._id),
          name: u.name,
          email: u.email,
          role: u.role,
          language: u.language,
          createdAt: u.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load registered users.' });
    }
  });

  app.get('/api/admin/scans', requireAdmin, requireMongo, async (_req, res) => {
    try {
      const scans = await WasteScanModel.find().select('-imagePreview').sort({ createdAt: -1 }).limit(200).lean();
      res.json({
        scans: scans.map((s) => ({
          id: String(s._id),
          userName: s.userName,
          itemName: s.itemName,
          material: s.material,
          category: s.category,
          confidence: s.confidence,
          recyclability: s.recyclability,
          estimatedCo2SavedKg: s.estimatedCo2SavedKg,
          createdAt: s.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load identification history.' });
    }
  });

  app.post('/api/admin/centres', requireAdmin, requireMongo, async (req, res) => {
    const parsed = centreSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please fill in valid centre name, address, coordinates, and accepted waste types.' });
      return;
    }
    if (parsed.data.directionsUrl && !isSafeHttpUrl(parsed.data.directionsUrl)) {
      res.status(400).json({ error: 'Directions URL must start with https:// or http://.' });
      return;
    }
    try {
      const created = await RecyclingCentreModel.create(parsed.data);
      res.status(201).json({ centre: formatCentreDoc(created) });
    } catch {
      res.status(500).json({ error: 'Failed to save recycling centre.' });
    }
  });

  app.delete('/api/admin/centres/:id', requireAdmin, requireMongo, async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      res.status(400).json({ error: 'Invalid recycling centre ID.' });
      return;
    }
    try {
      await RecyclingCentreModel.findByIdAndDelete(req.params.id);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete recycling centre.' });
    }
  });

  app.put('/api/admin/guides/:category', requireAdmin, requireMongo, async (req, res) => {
    const parsed = guideSchema.safeParse({ ...req.body, category: req.params.category });
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid disposal guide fields.' });
      return;
    }
    try {
      const updated = await DisposalGuideModel.findOneAndUpdate(
        { category: parsed.data.category },
        { $set: parsed.data },
        { new: true, upsert: true }
      ).lean();
      res.json({
        guide: {
          id: String(updated._id),
          category: updated.category,
          title: updated.title,
          binType: updated.binType,
          binColor: updated.binColor,
          recyclable: updated.recyclable,
          instructions: updated.instructions,
          reuseIdeas: updated.reuseIdeas,
          compostingTips: updated.compostingTips,
          safetyPrecautions: updated.safetyPrecautions,
          source: 'database',
          updatedAt: updated.updatedAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to update disposal guide.' });
    }
  });

  app.patch('/api/admin/reports/:id', requireAdmin, requireMongo, async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
      res.status(400).json({ error: 'Invalid report ID.' });
      return;
    }
    const parsed = reportStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status update payload.' });
      return;
    }
    try {
      const updated = await WasteReportModel.findByIdAndUpdate(
        req.params.id,
        { $set: { status: parsed.data.status, adminNotes: parsed.data.adminNotes } },
        { new: true }
      ).lean();
      if (!updated) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }
      res.json({
        report: {
          id: String(updated._id),
          status: updated.status,
          adminNotes: updated.adminNotes,
          updatedAt: updated.updatedAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to update report status.' });
    }
  });

  // Unknown API route fallback
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoBot AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
