import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.join(__dirname, 'dist');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const VALID_STATUSES = ['pending', 'in_progress', 'delivered', 'revision', 'completed'];

function hashPassword(plain) {
  return crypto
    .createHash('sha256')
    .update(`aivideohub_v1_salt::${String(plain || '')}`, 'utf8')
    .digest('hex');
}

function defaultClients() {
  const now = new Date().toISOString();
  return [
    {
      id: 'cli_kim',
      name: 'Chị Kim',
      color: '#C99B32',
      styleNotes:
        'Editorial Sand / Split-Panel Magazine (Kimmy Bùi): bảng màu cát ấm #D4A84F/#C9A65C, nền kem giấy #EFE5CC, chữ nâu đen #2B2118; thẻ Editorial 3–5s nối Push/Slide 0.35s, tranh AI màu nước khung Polaroid, sub Grandlux 3–5 từ trượt vị trí y 0.62 ↔ 0.91.',
      voiceStyle: '1080x1920 @ 30fps · -14.0 đến -15.5 LUFS · True Peak -1.0 dBFS',
      defaultDriveFolder: '',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2B & 5) + /video-skill-studio. Kho SFX thật tại /Users/khakhokhan/Documents/tài nguyên edit/ trộn êm -22 đến -18 dB (Paper Slide 03, paper flip, Ease_01, Shutter Click, pop, Multimedia Chime 35).',
      active: true,
      createdAt: now,
    },
    {
      id: 'cli_mai',
      name: 'Chị Mai',
      color: '#D97706',
      styleNotes:
        'BIMAT Fitness (Nguyễn Mai): Hook 3s Montserrat/Be Vietnam Pro Black (2 dòng trắng + dòng cuối vàng phóng to 1.4x). 2 chế độ: Workout Tutorial (giữ toàn thân sạch + text kỹ thuật vàng & mũi tên đỏ chỉ form ✓/✗) hoặc Talking-head (sub giữa ngực từ khóa vàng + B-roll full 9:16).',
      voiceStyle: '1080x1920 @ 30fps · -14.1 LUFS',
      defaultDriveFolder: '',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 4 — Chị Mai BIMAT Fitness). Không chèn sub che dáng tập ở video workout.',
      active: true,
      createdAt: now,
    },
    {
      id: 'cli_thanh',
      name: 'Chị Thanh',
      color: '#E11D48',
      styleNotes:
        'Storytelling Motion & AI Graphics (Thanh Phan): Chapter Pill góc trên trái, Sub Karaoke 78–82%, Polaroid nghiêng né mặt, Chữ 3D chìm sau đầu, Sticky note & Quote kính mờ.',
      voiceStyle: '1080x1920 @ 30fps · -14.5 LUFS',
      defaultDriveFolder: '',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2A — Phong cách A Storytelling Motion).',
      active: true,
      createdAt: now,
    },
    {
      id: 'cli_thu',
      name: 'Chị Thu',
      color: '#4F46E5',
      styleNotes:
        'Chuyên gia chia sẻ kiến thức, tông sạch sẽ hiện đại, nhấn chữ khóa quan trọng & B-roll minh họa.',
      voiceStyle: '1080x1920 @ 30fps · -14.0 LUFS',
      defaultDriveFolder: '',
      internalNotes: 'Ưu tiên bố cục thoáng mắt, cảnh trám B-roll sắc nét.',
      active: true,
      createdAt: now,
    },
  ];
}

function defaultSettings() {
  return {
    auth_secret: process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex'),
    monthly_target_videos: '120',
    monthly_budget_vnd: '6500000',
    worker_username: 'emkha',
    worker_password_hash: hashPassword('kha12345'),
    worker_display_name: 'Em Kha',
    partner_username: 'anhhieu',
    partner_password_hash: hashPassword('hieu12345'),
    partner_display_name: 'Anh Hiếu',
    telegram_enabled: 'false',
    telegram_bot_token: '',
    telegram_worker_chat_id: '',
    telegram_partner_chat_id: '',
    telegram_notify_new_job: 'true',
    telegram_notify_revision: 'true',
    telegram_notify_delivery: 'true',
    gemini_api_key: '',
    gemini_model: 'gemini-2.5-flash',
    custom_prompt_template: '',
  };
}

/* ============================================================================
 * STORAGE LAYER (PostgreSQL when DATABASE_URL is set, local JSON file fallback)
 * ============================================================================ */

class Store {
  constructor() {
    this.usePg = Boolean(process.env.DATABASE_URL);
    this.pool = this.usePg
      ? new pg.Pool({
          connectionString: process.env.DATABASE_URL,
          ssl:
            process.env.DATABASE_URL?.includes('railway.internal') ||
            process.env.DATABASE_URL?.includes('localhost')
              ? false
              : { rejectUnauthorized: false },
        })
      : null;
    this.fileState = null;
  }

  async init() {
    if (this.usePg) {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS jobs (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS clients (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL DEFAULT ''
        );
      `);

      const { rows: sRows } = await this.pool.query('SELECT COUNT(*)::int AS cnt FROM settings');
      if (sRows[0].cnt === 0) {
        const defs = defaultSettings();
        for (const [k, v] of Object.entries(defs)) {
          await this.pool.query(
            'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING',
            [k, String(v)]
          );
        }
      }

      const { rows: cRows } = await this.pool.query('SELECT COUNT(*)::int AS cnt FROM clients');
      if (cRows[0].cnt === 0) {
        for (const c of defaultClients()) {
          await this.pool.query(
            'INSERT INTO clients (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING',
            [c.id, JSON.stringify(c)]
          );
        }
      }
      console.log('[DB] PostgreSQL connected & initialized.');
    } else {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      if (fs.existsSync(DB_FILE)) {
        this.fileState = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      } else {
        this.fileState = {
          jobs: [],
          clients: defaultClients(),
          settings: defaultSettings(),
        };
        this.persistFile();
      }
      console.log(`[DB] Local JSON database ready at ${DB_FILE}`);
    }
  }

  persistFile() {
    if (this.usePg) return;
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.fileState, null, 2), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  async getSettings() {
    if (this.usePg) {
      const { rows } = await this.pool.query('SELECT key, value FROM settings');
      const map = {};
      for (const r of rows) map[r.key] = r.value;
      return { ...defaultSettings(), ...map };
    }
    return { ...defaultSettings(), ...(this.fileState.settings || {}) };
  }

  async setSettings(updates) {
    if (this.usePg) {
      for (const [k, v] of Object.entries(updates)) {
        await this.pool.query(
          'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
          [k, String(v ?? '')]
        );
      }
      return;
    }
    this.fileState.settings = { ...(this.fileState.settings || {}), ...updates };
    this.persistFile();
  }

  async listClients(includeInternal) {
    let list;
    if (this.usePg) {
      const { rows } = await this.pool.query('SELECT data FROM clients ORDER BY created_at ASC');
      list = rows.map((r) => r.data);
    } else {
      list = [...(this.fileState.clients || [])];
    }
    return list
      .filter((c) => c && c.active !== false)
      .map((c) => (includeInternal ? c : { ...c, internalNotes: '' }));
  }

  async upsertClient(client) {
    if (this.usePg) {
      await this.pool.query(
        'INSERT INTO clients (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data',
        [client.id, JSON.stringify(client)]
      );
      return client;
    }
    const idx = this.fileState.clients.findIndex((c) => c.id === client.id);
    if (idx !== -1) this.fileState.clients[idx] = client;
    else this.fileState.clients.push(client);
    this.persistFile();
    return client;
  }

  async softDeleteClient(id) {
    if (this.usePg) {
      const { rows } = await this.pool.query('SELECT data FROM clients WHERE id = $1', [id]);
      if (!rows[0]) throw new Error('Không tìm thấy thẻ khách hàng.');
      const updated = { ...rows[0].data, active: false };
      await this.pool.query('UPDATE clients SET data = $2::jsonb WHERE id = $1', [
        id,
        JSON.stringify(updated),
      ]);
      return;
    }
    const c = this.fileState.clients.find((x) => x.id === id);
    if (!c) throw new Error('Không tìm thấy thẻ khách hàng.');
    c.active = false;
    this.persistFile();
  }

  async listJobs() {
    let list;
    if (this.usePg) {
      const { rows } = await this.pool.query('SELECT data FROM jobs ORDER BY created_at DESC');
      list = rows.map((r) => r.data);
    } else {
      list = [...(this.fileState.jobs || [])];
    }
    list.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    return list;
  }

  async getJob(id) {
    if (this.usePg) {
      const { rows } = await this.pool.query('SELECT data FROM jobs WHERE id = $1', [id]);
      return rows[0]?.data || null;
    }
    return this.fileState.jobs.find((j) => j.id === id) || null;
  }

  async upsertJob(job) {
    if (this.usePg) {
      await this.pool.query(
        `INSERT INTO jobs (id, data, created_at, updated_at)
         VALUES ($1, $2::jsonb, $3::timestamptz, NOW())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [job.id, JSON.stringify(job), job.createdAt || new Date().toISOString()]
      );
      return job;
    }
    const idx = this.fileState.jobs.findIndex((j) => j.id === job.id);
    if (idx !== -1) this.fileState.jobs[idx] = job;
    else this.fileState.jobs.unshift(job);
    this.persistFile();
    return job;
  }

  async deleteJob(id) {
    if (this.usePg) {
      await this.pool.query('DELETE FROM jobs WHERE id = $1', [id]);
      return;
    }
    this.fileState.jobs = this.fileState.jobs.filter((j) => j.id !== id);
    this.persistFile();
  }
}

const store = new Store();

/* ============================================================================
 * AUTH & HELPERS
 * ============================================================================ */

function b64urlEncode(buf) {
  return Buffer.from(buf).toString('base64url');
}

function signToken(payloadObj, secret) {
  const b64Payload = b64urlEncode(JSON.stringify(payloadObj));
  const sig = crypto.createHmac('sha256', secret).update(b64Payload).digest('base64url');
  return `${b64Payload}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [b64Payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', secret).update(b64Payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(b64Payload, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    if (data.role !== 'worker' && data.role !== 'partner') return null;
    return data;
  } catch {
    return null;
  }
}

function normalizeUrlString(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(drive\.google\.com|docs\.google\.com|www\.|youtu\.be|youtube\.com|tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com|facebook\.com|fb\.watch|canva\.com|dropbox\.com)/i.test(s)) {
    return `https://${s}`;
  }
  return s;
}

function sanitizeLinks(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => {
      if (!item) return null;
      if (typeof item === 'string') {
        const url = normalizeUrlString(item);
        return url ? { id: crypto.randomBytes(4).toString('hex'), label: '', url } : null;
      }
      const rawUrl = String(item.url || '').trim();
      const rawLabel = String(item.label || '').trim();
      // Rescue case: if someone ever put a link/text in label while url is empty, keep it instead of dropping!
      const finalUrl = normalizeUrlString(rawUrl || rawLabel);
      if (!finalUrl) return null;
      return {
        id: String(item.id || crypto.randomBytes(4).toString('hex')),
        label: rawUrl ? rawLabel : '',
        url: finalUrl,
      };
    })
    .filter(Boolean);
}

function getMonthKeyNow() {
  const d = new Date(Date.now() + 7 * 3600 * 1000); // GMT+7 Vietnam
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function nextJobCode(jobs) {
  let maxNum = 0;
  for (const j of jobs) {
    const m = String(j.code || '').match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return `JOB-${String(maxNum + 1).padStart(3, '0')}`;
}

function requireRole(user, role) {
  if (!user || user.role !== role) {
    throw new Error('Bạn không có quyền thực hiện thao tác này.');
  }
}

/* ============================================================================
 * TELEGRAM NOTIFICATIONS
 * ============================================================================ */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function priorityLabel(p) {
  if (p === 'urgent') return '🔥 HỎA TỐC';
  if (p === 'high') return '⚡ GẤP';
  return 'Bình thường';
}

async function sendTelegram(botToken, chatId, htmlText) {
  if (!botToken || !chatId) return { sent: false, reason: 'Thiếu Bot Token hoặc Chat ID' };
  try {
    const resp = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      }
    );
    const data = await resp.json();
    return { sent: resp.ok && data.ok === true, response: data };
  } catch (e) {
    return { sent: false, reason: e.message };
  }
}

async function notifyNewJob(job) {
  const s = await store.getSettings();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_new_job === 'false') return;
  if (!s.telegram_bot_token || !s.telegram_worker_chat_id) return;
  const linkSummary = [
    `🎬 Video: ${(job.videoLinks || []).length}`,
    `🖼 Ảnh: ${(job.imageLinks || []).length}`,
    `🎞 Cảnh trám: ${(job.brollLinks || []).length}`,
    `✨ Mẫu: ${(job.referenceLinks || []).length}`,
    `🧩 Yếu tố: ${(job.elementLinks || []).length}`,
  ].join(' | ');
  const text =
    `🆕 <b>JOB MỚI [${escapeHtml(job.code)}]</b>\n` +
    `👤 <b>Khách:</b> ${escapeHtml(job.clientName)}\n` +
    `📌 <b>Tiêu đề:</b> ${escapeHtml(job.title)}\n` +
    `🎞 <b>Số lượng:</b> ${job.videoCount} video (${escapeHtml(job.aspectRatio || '9:16')})\n` +
    `⏰ <b>Ưu tiên:</b> ${priorityLabel(job.priority)}${job.deadline ? ` | <b>Hạn:</b> ${escapeHtml(job.deadline)}` : ''}\n` +
    `📂 ${linkSummary}` +
    (job.requirements ? `\n📝 <b>Yêu cầu:</b> ${escapeHtml(job.requirements.slice(0, 320))}` : '');
  sendTelegram(s.telegram_bot_token, s.telegram_worker_chat_id, text).catch(() => {});
}

async function notifyRevision(job, rev) {
  const s = await store.getSettings();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_revision === 'false') return;
  if (!s.telegram_bot_token || !s.telegram_worker_chat_id) return;
  const text =
    `🛠 <b>YÊU CẦU SỬA (Vòng #${rev.round}) — [${escapeHtml(job.code)}]</b>\n` +
    `👤 <b>Khách:</b> ${escapeHtml(job.clientName)}\n` +
    `📌 <b>Job:</b> ${escapeHtml(job.title)}\n` +
    `💬 <b>Nội dung cần sửa:</b>\n${escapeHtml(rev.note)}`;
  sendTelegram(s.telegram_bot_token, s.telegram_worker_chat_id, text).catch(() => {});
}

async function notifyDelivery(job, delivery) {
  const s = await store.getSettings();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_delivery === 'false') return;
  if (!s.telegram_bot_token || !s.telegram_partner_chat_id) return;
  const linksHtml = (delivery.links || [])
    .map((l, i) => `• <a href="${escapeHtml(l.url)}">${escapeHtml(l.label || `Thành phẩm #${i + 1}`)}</a>`)
    .join('\n');
  const text =
    `✅ <b>ĐÃ TRẢ BÀI ${escapeHtml(delivery.version)} — [${escapeHtml(job.code)}]</b>\n` +
    `👤 <b>Khách:</b> ${escapeHtml(job.clientName)}\n` +
    `📌 <b>Job:</b> ${escapeHtml(job.title)} (${job.videoCount} video)\n` +
    (delivery.note ? `📝 <b>Ghi chú:</b> ${escapeHtml(delivery.note)}\n` : '') +
    `🔗 <b>Link thành phẩm:</b>\n${linksHtml}`;
  sendTelegram(s.telegram_bot_token, s.telegram_partner_chat_id, text).catch(() => {});
}

async function notifyApproved(job) {
  const s = await store.getSettings();
  if (s.telegram_enabled !== 'true' || !s.telegram_bot_token || !s.telegram_worker_chat_id) return;
  const text =
    `🎉 <b>ĐỐI TÁC ĐÃ DUYỆT HOÀN THÀNH [${escapeHtml(job.code)}]</b>\n` +
    `👤 <b>Khách:</b> ${escapeHtml(job.clientName)} (+${job.videoCount} video vào KPI)\n` +
    `📌 ${escapeHtml(job.title)}`;
  sendTelegram(s.telegram_bot_token, s.telegram_worker_chat_id, text).catch(() => {});
}

/* ============================================================================
 * EXPRESS APP
 * ============================================================================ */

const app = express();
app.use(express.json({ limit: '5mb' }));
app.use(express.text({ type: 'text/plain', limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mode: 'server',
    db: store.usePg ? 'postgres' : 'file',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api', async (req, res) => {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const action = body.action || '';
    const token = body.token || '';
    const payload = body.payload || {};

    if (action === 'ping') {
      return res.json({ ok: true, pong: true, time: new Date().toISOString() });
    }

    const settings = await store.getSettings();

    if (action === 'login') {
      const username = String(payload.username || '').trim().toLowerCase();
      const password = String(payload.password || '');
      const hashed = hashPassword(password);
      const workerUser = String(settings.worker_username || 'emkha').trim().toLowerCase();
      const partnerUser = String(settings.partner_username || 'anhhieu').trim().toLowerCase();

      let role = null;
      let displayName = '';
      if (username === workerUser && hashed === settings.worker_password_hash) {
        role = 'worker';
        displayName = settings.worker_display_name || 'Em Kha';
      } else if (username === partnerUser && hashed === settings.partner_password_hash) {
        role = 'partner';
        displayName = settings.partner_display_name || 'Anh Hiếu';
      } else {
        return res.json({
          ok: false,
          error: 'Sai tên đăng nhập hoặc mật khẩu. Vui lòng kiểm tra lại.',
        });
      }

      const signed = signToken(
        {
          role,
          username,
          displayName,
          exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
        },
        settings.auth_secret
      );
      return res.json({
        ok: true,
        session: { token: signed, role, username, displayName },
      });
    }

    const user = verifyToken(token, settings.auth_secret);
    if (!user) {
      return res.json({
        ok: false,
        code: 'UNAUTHORIZED',
        error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }

    if (action === 'bootstrap') {
      const jobs = await store.listJobs();
      const clients = await store.listClients(user.role === 'worker');
      const publicSettings = {
        monthlyTargetVideos: Number(settings.monthly_target_videos || 120),
        monthlyBudgetVnd: Number(settings.monthly_budget_vnd || 6500000),
        partnerDisplayName: settings.partner_display_name || 'Đối tác giao Job',
        workerDisplayName: settings.worker_display_name || 'Admin / Editor AI',
      };
      const workerSettings =
        user.role === 'worker'
          ? {
              ...publicSettings,
              workerUsername: settings.worker_username || 'admin',
              partnerUsername: settings.partner_username || 'doitac',
              telegramEnabled: settings.telegram_enabled === 'true',
              telegramBotToken: settings.telegram_bot_token || '',
              telegramWorkerChatId: settings.telegram_worker_chat_id || '',
              telegramPartnerChatId: settings.telegram_partner_chat_id || '',
              telegramNotifyNewJob: settings.telegram_notify_new_job !== 'false',
              telegramNotifyRevision: settings.telegram_notify_revision !== 'false',
              telegramNotifyDelivery: settings.telegram_notify_delivery !== 'false',
              hasGeminiApiKey: Boolean(settings.gemini_api_key?.trim()),
              geminiModel: settings.gemini_model || 'gemini-2.5-flash',
              customPromptTemplate: settings.custom_prompt_template || '',
            }
          : publicSettings;
      return res.json({ ok: true, jobs, clients, settings: workerSettings });
    }

    if (action === 'createJob') {
      const jobs = await store.listJobs();
      const clients = await store.listClients(true);
      const client = clients.find((c) => c.id === payload.clientId);
      const now = new Date().toISOString();
      const job = {
        id: `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        code: nextJobCode(jobs),
        monthKey:
          payload.monthKey ||
          (payload.deadline ? String(payload.deadline).slice(0, 7) : getMonthKeyNow()),
        clientId: payload.clientId || '',
        clientName: payload.clientName || client?.name || 'Chưa phân loại',
        title: String(payload.title || '').trim() || 'Job Video AI mới',
        videoCount: Math.max(1, Number(payload.videoCount || 1)),
        status: 'pending',
        priority: payload.priority || 'normal',
        deadline: String(payload.deadline || ''),
        aspectRatio: String(payload.aspectRatio || '9:16'),
        duration: String(payload.duration || ''),
        aiTool: String(payload.aiTool || ''),
        requirements: String(payload.requirements || '').trim(),
        latestOutputLink: '',
        videoLinks: sanitizeLinks(payload.videoLinks),
        imageLinks: sanitizeLinks(payload.imageLinks),
        brollLinks: sanitizeLinks(payload.brollLinks),
        referenceLinks: sanitizeLinks(payload.referenceLinks),
        elementLinks: sanitizeLinks(payload.elementLinks),
        deliveries: [],
        revisions: [],
        createdAt: now,
        updatedAt: now,
        acceptedAt: '',
        completedAt: '',
        createdBy: user.displayName || user.username,
        seenBy: {
          [user.role]: now,
        },
      };
      await store.upsertJob(job);
      notifyNewJob(job);
      return res.json({ ok: true, job });
    }

    if (action === 'updateJob') {
      const existing = await store.getJob(payload.id);
      if (!existing) throw new Error('Không tìm thấy Job này.');
      const clients = await store.listClients(true);
      const client = clients.find((c) => c.id === (payload.clientId ?? existing.clientId));
      const updated = {
        ...existing,
        title: payload.title !== undefined ? String(payload.title).trim() : existing.title,
        clientId: payload.clientId !== undefined ? String(payload.clientId) : existing.clientId,
        clientName: payload.clientName || client?.name || existing.clientName,
        videoCount:
          payload.videoCount !== undefined
            ? Math.max(1, Number(payload.videoCount))
            : existing.videoCount,
        priority: payload.priority || existing.priority,
        deadline: payload.deadline !== undefined ? String(payload.deadline) : existing.deadline,
        monthKey: payload.monthKey || existing.monthKey,
        aspectRatio:
          payload.aspectRatio !== undefined ? String(payload.aspectRatio) : existing.aspectRatio,
        duration: payload.duration !== undefined ? String(payload.duration) : existing.duration,
        aiTool: payload.aiTool !== undefined ? String(payload.aiTool) : existing.aiTool,
        requirements:
          payload.requirements !== undefined
            ? String(payload.requirements).trim()
            : existing.requirements,
        videoLinks:
          payload.videoLinks !== undefined
            ? sanitizeLinks(payload.videoLinks)
            : existing.videoLinks,
        imageLinks:
          payload.imageLinks !== undefined
            ? sanitizeLinks(payload.imageLinks)
            : existing.imageLinks,
        brollLinks:
          payload.brollLinks !== undefined
            ? sanitizeLinks(payload.brollLinks)
            : existing.brollLinks,
        referenceLinks:
          payload.referenceLinks !== undefined
            ? sanitizeLinks(payload.referenceLinks)
            : existing.referenceLinks,
        elementLinks:
          payload.elementLinks !== undefined
            ? sanitizeLinks(payload.elementLinks)
            : existing.elementLinks,
        updatedAt: new Date().toISOString(),
      };
      await store.upsertJob(updated);
      return res.json({ ok: true, job: updated });
    }

    if (action === 'deleteJob') {
      requireRole(user, 'worker');
      await store.deleteJob(payload.id);
      return res.json({ ok: true, id: payload.id });
    }

    if (action === 'acceptJob') {
      requireRole(user, 'worker');
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      job.status = 'in_progress';
      if (!job.acceptedAt) job.acceptedAt = now;
      job.updatedAt = now;
      await store.upsertJob(job);
      return res.json({ ok: true, job });
    }

    if (action === 'updateStatus') {
      if (!VALID_STATUSES.includes(payload.status)) {
        throw new Error('Trạng thái không hợp lệ.');
      }
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      job.status = payload.status;
      if (job.status === 'in_progress' && !job.acceptedAt) job.acceptedAt = now;
      if (job.status === 'completed') {
        if (!job.completedAt) job.completedAt = now;
        if (!job.acceptedAt) job.acceptedAt = now;
      } else {
        job.completedAt = '';
      }
      job.updatedAt = now;
      await store.upsertJob(job);
      return res.json({ ok: true, job });
    }

    if (action === 'submitDelivery') {
      requireRole(user, 'worker');
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const links = sanitizeLinks(payload.links);
      if (links.length === 0) throw new Error('Vui lòng dán ít nhất 1 link Drive thành phẩm.');
      const now = new Date().toISOString();
      const delivery = {
        id: `del_${Date.now()}`,
        version: `V${(job.deliveries?.length || 0) + 1}`,
        links,
        note: String(payload.note || '').trim(),
        submittedAt: now,
        submittedBy: user.displayName || user.username,
      };
      job.deliveries = [...(job.deliveries || []), delivery];
      job.latestOutputLink = links[0].url;
      job.status = 'delivered';
      if (!job.acceptedAt) job.acceptedAt = now;
      job.updatedAt = now;
      job.seenBy = {
        ...(job.seenBy || {}),
        worker: now,
        partner: '',
      };
      await store.upsertJob(job);
      notifyDelivery(job, delivery);
      return res.json({ ok: true, job });
    }

    if (action === 'approveJob') {
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      job.status = 'completed';
      job.completedAt = now;
      job.updatedAt = now;
      await store.upsertJob(job);
      notifyApproved(job);
      return res.json({ ok: true, job });
    }

    if (action === 'toggleComplete') {
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      const willComplete = job.status !== 'completed';
      if (willComplete) {
        job.status = 'completed';
        job.completedAt = now;
        if (!job.acceptedAt) job.acceptedAt = now;
      } else {
        job.status = 'in_progress';
        job.completedAt = '';
        if (!job.acceptedAt) job.acceptedAt = now;
      }
      job.updatedAt = now;
      await store.upsertJob(job);
      if (willComplete) notifyApproved(job);
      return res.json({ ok: true, job });
    }

    if (action === 'requestRevision') {
      const note = String(payload.note || '').trim();
      if (!note) throw new Error('Vui lòng nhập nội dung cần sửa.');
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      const rev = {
        id: `rev_${Date.now()}`,
        round: (job.revisions?.length || 0) + 1,
        note,
        requestedAt: now,
        requestedBy: user.displayName || user.username,
      };
      job.revisions = [...(job.revisions || []), rev];
      job.status = 'revision';
      job.updatedAt = now;
      job.seenBy = {
        ...(job.seenBy || {}),
        partner: now,
        worker: '',
      };
      await store.upsertJob(job);
      notifyRevision(job, rev);
      return res.json({ ok: true, job });
    }

    if (action === 'markJobSeen') {
      const job = await store.getJob(payload.id);
      if (!job) throw new Error('Không tìm thấy Job.');
      const now = new Date().toISOString();
      const baseSeen = job.seenBy
        ? { ...job.seenBy }
        : {
            worker: job.acceptedAt || '',
            partner: job.status !== 'delivered' ? job.createdAt || now : '',
          };
      baseSeen[user.role] = now;
      job.seenBy = baseSeen;
      await store.upsertJob(job);
      return res.json({ ok: true, job });
    }

    if (action === 'saveClient') {
      const name = String(payload.name || '').trim();
      if (!name) throw new Error('Tên khách hàng không được để trống.');
      const all = await store.listClients(true);
      const isWorker = user.role === 'worker';
      if (payload.id) {
        if (!isWorker) throw new Error('Chỉ Admin mới sửa được hồ sơ khách hàng.');
        const prev = all.find((c) => c.id === payload.id);
        if (!prev) throw new Error('Không tìm thấy khách hàng.');
        const updated = {
          ...prev,
          name,
          color: payload.color || prev.color,
          styleNotes: payload.styleNotes ?? prev.styleNotes,
          voiceStyle: payload.voiceStyle ?? prev.voiceStyle,
          defaultDriveFolder: payload.defaultDriveFolder ?? prev.defaultDriveFolder,
          internalNotes: payload.internalNotes ?? prev.internalNotes,
        };
        await store.upsertClient(updated);
        return res.json({ ok: true, client: updated });
      }
      const created = {
        id: `cli_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        name,
        color: payload.color || '#4F46E5',
        styleNotes: String(payload.styleNotes || ''),
        voiceStyle: String(payload.voiceStyle || ''),
        defaultDriveFolder: String(payload.defaultDriveFolder || ''),
        internalNotes: isWorker ? String(payload.internalNotes || '') : '',
        active: true,
        createdAt: new Date().toISOString(),
      };
      await store.upsertClient(created);
      return res.json({ ok: true, client: created });
    }

    if (action === 'deleteClient') {
      requireRole(user, 'worker');
      await store.softDeleteClient(payload.id);
      return res.json({ ok: true, id: payload.id });
    }

    if (action === 'saveSettings') {
      requireRole(user, 'worker');
      const updates = {};
      if (payload.monthlyTargetVideos !== undefined)
        updates.monthly_target_videos = String(Math.max(1, Number(payload.monthlyTargetVideos || 120)));
      if (payload.monthlyBudgetVnd !== undefined)
        updates.monthly_budget_vnd = String(Math.max(0, Number(payload.monthlyBudgetVnd || 6500000)));
      if (payload.workerUsername)
        updates.worker_username = String(payload.workerUsername).trim().toLowerCase();
      if (payload.workerDisplayName)
        updates.worker_display_name = String(payload.workerDisplayName).trim();
      if (payload.workerNewPassword && String(payload.workerNewPassword).trim().length >= 4)
        updates.worker_password_hash = hashPassword(String(payload.workerNewPassword).trim());
      if (payload.partnerUsername)
        updates.partner_username = String(payload.partnerUsername).trim().toLowerCase();
      if (payload.partnerDisplayName)
        updates.partner_display_name = String(payload.partnerDisplayName).trim();
      if (payload.partnerNewPassword && String(payload.partnerNewPassword).trim().length >= 4)
        updates.partner_password_hash = hashPassword(String(payload.partnerNewPassword).trim());
      if (payload.telegramEnabled !== undefined)
        updates.telegram_enabled = payload.telegramEnabled ? 'true' : 'false';
      if (payload.telegramBotToken !== undefined)
        updates.telegram_bot_token = String(payload.telegramBotToken).trim();
      if (payload.telegramWorkerChatId !== undefined)
        updates.telegram_worker_chat_id = String(payload.telegramWorkerChatId).trim();
      if (payload.telegramPartnerChatId !== undefined)
        updates.telegram_partner_chat_id = String(payload.telegramPartnerChatId).trim();
      if (payload.telegramNotifyNewJob !== undefined)
        updates.telegram_notify_new_job = payload.telegramNotifyNewJob ? 'true' : 'false';
      if (payload.telegramNotifyRevision !== undefined)
        updates.telegram_notify_revision = payload.telegramNotifyRevision ? 'true' : 'false';
      if (payload.telegramNotifyDelivery !== undefined)
        updates.telegram_notify_delivery = payload.telegramNotifyDelivery ? 'true' : 'false';
      if (payload.geminiApiKey !== undefined && payload.geminiApiKey !== '__KEEP__')
        updates.gemini_api_key = String(payload.geminiApiKey).trim();
      if (payload.geminiModel) updates.gemini_model = String(payload.geminiModel).trim();
      if (payload.customPromptTemplate !== undefined)
        updates.custom_prompt_template = String(payload.customPromptTemplate);

      await store.setSettings(updates);
      return res.json({ ok: true });
    }

    if (action === 'testTelegram') {
      requireRole(user, 'worker');
      const tokenTg = payload.telegramBotToken || settings.telegram_bot_token;
      const chatId = payload.chatId || settings.telegram_worker_chat_id;
      const result = await sendTelegram(
        tokenTg,
        chatId,
        '🚀 <b>AI Video Job Hub</b> kết nối Telegram Bot thành công!'
      );
      if (!result.sent) {
        throw new Error(`Gửi Telegram thất bại: ${JSON.stringify(result.response || result.reason)}`);
      }
      return res.json({ ok: true, message: 'Đã gửi tin nhắn thử tới Telegram thành công!' });
    }

    if (action === 'generateAiPrompt') {
      requireRole(user, 'worker');
      const apiKey = String(settings.gemini_api_key || '').trim();
      if (!apiKey) {
        throw new Error('Chưa nhập Gemini API Key trong Cài đặt → Prompt Antigravity & AI.');
      }
      const model = String(payload.model || settings.gemini_model || 'gemini-2.5-flash').trim();
      const instruction =
        `Bạn là chuyên gia Prompt Engineer cho Google Antigravity và sản xuất Video AI.\n` +
        `Viết lại thông tin Job sau thành 1 bản Prompt hoàn chỉnh để dán thẳng vào Antigravity (${payload.presetLabel || 'Video AI'}). ` +
        `Giữ nguyên 100% mọi link Google Drive (Video gốc, Hình ảnh, Cảnh trám B-roll, Link mẫu, Link yếu tố), chia phân cảnh Hook → Thân bài → Điểm chèn cảnh trám → CTA và checklist QC.\n\n` +
        String(payload.basePrompt || '');

      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: instruction }] }],
            generationConfig: { temperature: 0.55, maxOutputTokens: 2048 },
          }),
        }
      );
      const gData = await gRes.json();
      if (!gRes.ok) {
        throw new Error(gData?.error?.message || `Gemini API lỗi HTTP ${gRes.status}`);
      }
      const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini không trả về nội dung.');
      return res.json({ ok: true, prompt: String(text).trim() });
    }

    return res.json({ ok: false, error: `Action không hỗ trợ: ${action}` });
  } catch (err) {
    return res.json({ ok: false, error: err?.message || String(err) });
  }
});

// Serve built frontend static files
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

store
  .init()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 AI Video Job Hub server listening on http://0.0.0.0:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
