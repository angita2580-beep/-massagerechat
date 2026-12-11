import { GoogleGenAI, Type } from '@google/genai';
import type { Express, NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_BOOTSTRAP_EMAIL = 'angita2580@gmail.com';
export const ADMIN_AI_MODEL = 'gemini-4-hydrogen';

interface FirebaseConfigFile {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

let cachedFirebaseConfig: FirebaseConfigFile | null = null;
function getFirebaseConfig(): FirebaseConfigFile {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  const cfgPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf-8');
  cachedFirebaseConfig = JSON.parse(raw) as FirebaseConfigFile;
  return cachedFirebaseConfig;
}

export interface VerifiedAdminRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
  };
}

export async function requireAdminAuth(
  req: VerifiedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Bearer authorization token.' });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken || idToken.length > 8192) {
      res.status(401).json({ error: 'Invalid authorization token.' });
      return;
    }

    const cfg = getFirebaseConfig();
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Session verification failed. Please sign in again.' });
      return;
    }

    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = lookupData.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) {
      res.status(403).json({ error: 'Verified administrator email required.' });
      return;
    }

    let authorized = user.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
    if (!authorized) {
      const dbId = cfg.firestoreDatabaseId || '(default)';
      const adminDocRes = await fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          cfg.projectId
        )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(
          user.localId
        )}`,
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );
      authorized = adminDocRes.ok;
    }

    if (!authorized) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }

    req.adminUser = { uid: user.localId, email: user.email };
    next();
  } catch (err) {
    console.error('Admin auth verification error:', err);
    res.status(500).json({ error: 'Unable to verify administrator credentials.' });
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const taskRunSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description: 'Concise 1-3 sentence operational summary of findings from this run.',
    },
    scannedCount: {
      type: Type.INTEGER,
      description: 'Number of records analyzed.',
    },
    decisions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetType: {
            type: Type.STRING,
            description:
              'One of: profile, review, report, verification, cityRequest, upgradeRequest, siteSettings, agency',
          },
          targetId: {
            type: Type.STRING,
            description: 'Exact ID of the record (or "main" for siteSettings).',
          },
          targetLabel: {
            type: Type.STRING,
            description: 'Human-readable title or name of the record.',
          },
          riskLevel: {
            type: Type.STRING,
            description: 'One of: low, medium, high, critical',
          },
          recommendedAction: {
            type: Type.STRING,
            description:
              'One of: publish, pause, suspend, verify, feature, approve_review, reject_review, takedown_resolve, resolve_report, dismiss_report, approve_verification, reject_verification, approve_city_request, dismiss_city_request, approve_upgrade, dismiss_upgrade, update_seo, update_profile_copy, no_action',
          },
          confidence: {
            type: Type.INTEGER,
            description: 'Confidence score from 0 to 100.',
          },
          reason: {
            type: Type.STRING,
            description: 'Clear explanation for the recommendation and any red flags found.',
          },
          safeToAutoApply: {
            type: Type.BOOLEAN,
            description:
              'True only when confidence >= 85 and the action is clearly compliant with adult consenting directory policies (never auto-approve unverified minors or ambiguous severe risks).',
          },
          suggestedPayload: {
            type: Type.OBJECT,
            description: 'Optional suggested copy or metadata fields when applicable.',
            properties: {
              headline: { type: Type.STRING },
              description: { type: Type.STRING },
              reviewerNote: { type: Type.STRING },
              heroTitle: { type: Type.STRING },
              heroSubtitle: { type: Type.STRING },
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              safetyNotice: { type: Type.STRING },
              citySummary: { type: Type.STRING },
              countryRegion: { type: Type.STRING },
            },
          },
        },
        required: [
          'targetType',
          'targetId',
          'targetLabel',
          'riskLevel',
          'recommendedAction',
          'confidence',
          'reason',
          'safeToAutoApply',
        ],
      },
    },
  },
  required: ['executiveSummary', 'scannedCount', 'decisions'],
};

export function registerAdminAiRoutes(app: Express): void {
  app.get('/api/admin/ai/status', requireAdminAuth, (_req: VerifiedAdminRequest, res: Response) => {
    const ai = getGeminiClient();
    res.json({
      configured: Boolean(ai),
      model: ADMIN_AI_MODEL,
    });
  });

  app.post(
    '/api/admin/ai/run-task',
    requireAdminAuth,
    async (req: VerifiedAdminRequest, res: Response) => {
      try {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error:
              'GEMINI_API_KEY is not configured on the server. Add it in AI Studio Secrets to activate live AI governance.',
          });
          return;
        }

        const taskType = typeof req.body?.taskType === 'string' ? req.body.taskType.trim() : '';
        const taskTitle = typeof req.body?.taskTitle === 'string' ? req.body.taskTitle.trim() : taskType;
        const directive = typeof req.body?.directive === 'string' ? req.body.directive.trim() : '';
        const payload = req.body?.payload;

        if (!taskType || !payload || typeof payload !== 'object') {
          res.status(400).json({ error: 'taskType and structured payload are required.' });
          return;
        }

        // Guard against oversized payloads
        const serializedPayload = JSON.stringify(payload);
        if (serializedPayload.length > 180_000) {
          res.status(413).json({ error: 'Batch payload too large. Analyze fewer items per run.' });
          return;
        }

        const systemInstruction = `You are the Senior Trust, Safety & Operations AI Moderator for SereneSpace, an 18+ consenting adult hospitality, dance, wellness, and companionship directory.
Your job is to execute assigned admin tasks accurately on real directory records and return strict structured JSON matching the schema.

Core Governance Rules:
1. ZERO TOLERANCE for underage indicators (anyone under 18, "teen", "schoolgirl", missing age confirmation), non-consensual activity, trafficking coercion, or illegal services -> immediately flag riskLevel="critical" and recommendedAction="suspend" (or "takedown_resolve" for reports).
2. Spam / Scam detection: reject reviews or flag profiles containing external Telegram/WhatsApp phishing links, gibberish, duplicate bot spam, or abusive harassment.
3. Quality & Compliance: A profile ready to publish must have 18+ confirmation, consent confirmation, a clear respectful headline (>=5 chars), meaningful description (>=20 chars), valid city/country, and no policy violations. If copy is weak/truncated, recommend "update_profile_copy" with polished suggestedPayload.headline and suggestedPayload.description.
4. Accuracy: Only reference exact targetId values present in the provided input records. Do not invent fake IDs.
5. If an item already looks clean and requires no status change, use recommendedAction="no_action" OR omit clean already-published items so the admin queue stays focused on actionable items (include up to 25 most important decisions).
6. For seo_optimizer, return one decision with targetType="siteSettings", targetId="main", targetLabel="Homepage & SEO Settings", recommendedAction="update_seo", and fill suggestedPayload (heroTitle, heroSubtitle, seoTitle, seoDescription, safetyNotice) keeping within strict character limits (heroTitle <=150, heroSubtitle <=340, seoTitle <=95, seoDescription <=210, safetyNotice <=380).`;

        const userPrompt = `Task Title: ${taskTitle}
Task Type: ${taskType}
Admin Directive: ${directive || 'Follow standard governance & safety audit criteria.'}
Admin Operator: ${req.adminUser?.email ?? 'admin'}

Directory Records Batch (JSON):
${serializedPayload}`;

        const response = await ai.models.generateContent({
          model: ADMIN_AI_MODEL,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: taskRunSchema,
          },
        });

        const text = response.text;
        if (!text) {
          res.status(502).json({ error: 'AI returned an empty response.' });
          return;
        }

        const parsed = JSON.parse(text);
        res.json({
          ok: true,
          model: ADMIN_AI_MODEL,
          executedAt: new Date().toISOString(),
          result: parsed,
        });
      } catch (err) {
        console.error('Admin AI run-task error:', err);
        const msg = err instanceof Error ? err.message : 'AI task execution failed.';
        res.status(502).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/ai/chat',
    requireAdminAuth,
    async (req: VerifiedAdminRequest, res: Response) => {
      try {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error:
              'GEMINI_API_KEY is not configured on the server. Add it in AI Studio Secrets to chat with Admin Copilot.',
          });
          return;
        }

        const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
        const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
        const snapshot = req.body?.snapshot ?? {};

        if (!message || message.length > 4000) {
          res.status(400).json({ error: 'Provide a message between 1 and 4000 characters.' });
          return;
        }

        const historyBlock = history
          .map((m: { role?: string; text?: string }) =>
            `${m.role === 'assistant' ? 'AI' : 'Admin'}: ${String(m.text || '').slice(0, 1200)}`
          )
          .join('\n');

        const prompt = `Live Directory Snapshot:
${JSON.stringify(snapshot).slice(0, 40000)}

Recent Conversation:
${historyBlock || '(none)'}

Admin Message:
${message}`;

        const response = await ai.models.generateContent({
          model: ADMIN_AI_MODEL,
          contents: prompt,
          config: {
            systemInstruction: `You are the Chief Operations & Safety AI Copilot inside SereneSpace's Admin Control Center.
Respond in the same language or script the administrator uses (English, Hinglish, Hindi, or Urdu) clearly, concisely, and practically.
Use real numbers and entity names from the Live Directory Snapshot provided. Never invent fake profiles, reports, or revenue figures.
When advising on moderation, prioritize 18+ safety, consent compliance, spam filtering, and growth opportunities across high-value cities.`,
          },
        });

        res.json({
          ok: true,
          model: ADMIN_AI_MODEL,
          reply: response.text || 'No response generated.',
          executedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error('Admin AI chat error:', err);
        const msg = err instanceof Error ? err.message : 'AI copilot request failed.';
        res.status(502).json({ error: msg });
      }
    }
  );
}
