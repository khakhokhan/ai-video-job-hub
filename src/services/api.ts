import {
  AppSettings,
  ClientProfile,
  Job,
  JobDraft,
  JobStatus,
  LinkItem,
  Role,
  SessionUser,
  SettingsUpdatePayload,
} from '../types';
import { getCurrentMonthKey, uid } from '../utils/helpers';

const STORAGE_KEYS = {
  GAS_URL: 'aivideohub_gas_url',
  SESSION: 'aivideohub_session_v1',
  DEMO_DB: 'aivideohub_demo_db_v3',
};

interface DemoDatabase {
  jobs: Job[];
  clients: ClientProfile[];
  settings: AppSettings & {
    workerPassword: string;
    partnerPassword: string;
    geminiApiKey: string;
  };
}

export type BackendMode = 'server' | 'sheets' | 'demo';

let detectedServerMode: boolean | null = null;

export async function detectBackendMode(): Promise<BackendMode> {
  if (detectedServerMode === null) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const res = await fetch('/api/health', { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        detectedServerMode = Boolean(data?.ok && data?.mode === 'server');
      } else {
        detectedServerMode = false;
      }
    } catch {
      detectedServerMode = false;
    }
  }
  return getBackendMode();
}

export function getBackendMode(): BackendMode {
  if (detectedServerMode) return 'server';
  if (getConfiguredGasUrl()) return 'sheets';
  return 'demo';
}

export function isServerMode(): boolean {
  return detectedServerMode === true;
}

export function getConfiguredGasUrl(): string {
  const fromStorage = localStorage.getItem(STORAGE_KEYS.GAS_URL)?.trim();
  if (fromStorage) return fromStorage;
  const fromEnv = (import.meta.env.VITE_GAS_URL || '').trim();
  return fromEnv;
}

export function setConfiguredGasUrl(url: string): void {
  const clean = url.trim();
  if (clean) {
    localStorage.setItem(STORAGE_KEYS.GAS_URL, clean);
  } else {
    localStorage.removeItem(STORAGE_KEYS.GAS_URL);
  }
}

export function isLiveGoogleSheetsMode(): boolean {
  return Boolean(detectedServerMode) || Boolean(getConfiguredGasUrl());
}

export function loadSavedSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed?.token || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: SessionUser | null): void {
  if (session) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

/* ============================================================================
 * DEMO DATABASE SEED (USED WHEN NO GOOGLE APPS SCRIPT URL IS SET YET)
 * ============================================================================ */

function buildSeedDemoDb(): DemoDatabase {
  const monthKey = getCurrentMonthKey();
  const now = new Date();
  const isoAgo = (hours: number) => new Date(now.getTime() - hours * 3600 * 1000).toISOString();
  const isoAhead = (hours: number) => {
    const d = new Date(now.getTime() + hours * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  };

  const clients: ClientProfile[] = [
    {
      id: 'cli_kim',
      name: 'Chị Kim',
      color: '#C99B32',
      styleNotes:
        'Editorial Sand / Split-Panel Magazine (Kimmy Bùi): bảng màu cát ấm #D4A84F/#C9A65C, nền kem giấy #EFE5CC, chữ nâu đen #2B2118; thẻ Editorial 3–5s nối Push/Slide 0.35s, tranh AI màu nước khung Polaroid, sub Grandlux 3–5 từ trượt vị trí y 0.62 ↔ 0.91.',
      voiceStyle: '1080x1920 @ 30fps · -14.0 đến -15.5 LUFS · True Peak -1.0 dBFS · LRA 1.7–3.8 LU',
      defaultDriveFolder: 'https://drive.google.com/drive/folders/1ChiKim_KhoNguyenLieu_Demo',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2B & 5) + skill /video-skill-studio. Kho SFX thật tại /Users/khakhokhan/Documents/tài nguyên edit/ trộn êm -22 đến -18 dB (Paper Slide 03, paper flip, Ease_01, Shutter Click, pop, Multimedia Chime 35) + ambient -28 dB.',
      active: true,
      createdAt: isoAgo(240),
    },
    {
      id: 'cli_mai',
      name: 'Chị Mai',
      color: '#D97706',
      styleNotes:
        'BIMAT Fitness (Nguyễn Mai): Hook 3s Montserrat/Be Vietnam Pro Black (2 dòng trắng + dòng cuối vàng phóng to 1.4x). 2 chế độ: Workout Tutorial (giữ toàn thân sạch + text kỹ thuật vàng & đồ họa mũi tên đỏ chỉ form ✓/✗) hoặc Talking-head (sub giữa ngực từ khóa vàng + jump-zoom + B-roll full 9:16).',
      voiceStyle: '1080x1920 @ 30fps · -14.1 LUFS · năng lượng rõ nhịp',
      defaultDriveFolder: 'https://drive.google.com/drive/folders/1ChiMai_KhoNguyenLieu_Demo',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 4 — Chị Mai BIMAT Fitness). Không chèn sub tràn lan che dáng tập ở video hướng dẫn workout.',
      active: true,
      createdAt: isoAgo(230),
    },
    {
      id: 'cli_thanh',
      name: 'Chị Thanh',
      color: '#E11D48',
      styleNotes:
        'Storytelling Motion & AI Graphics (Thanh Phan): Chapter Pill góc trên trái (nền đen mờ, số vàng + tên trắng), Sub Karaoke 78–82%, Polaroid nghiêng né mặt, Chữ 3D chìm sau đầu, Sticky note & Quote kính mờ.',
      voiceStyle: '1080x1920 @ 30fps · -14.5 LUFS · ấm áp cảm xúc',
      defaultDriveFolder: 'https://drive.google.com/drive/folders/1ChiThanh_KhoNguyenLieu_Demo',
      internalNotes:
        'Tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2A — Phong cách A Storytelling Motion).',
      active: true,
      createdAt: isoAgo(225),
    },
    {
      id: 'cli_thu',
      name: 'Chị Thu',
      color: '#4F46E5',
      styleNotes: 'Chuyên gia chia sẻ kiến thức, tông sạch sẽ hiện đại, nhấn chữ khóa quan trọng & B-roll minh họa.',
      voiceStyle: '1080x1920 @ 30fps · -14.0 LUFS · giọng điềm đạm rõ chữ',
      defaultDriveFolder: 'https://drive.google.com/drive/folders/1ChiThu_KhoNguyenLieu_Demo',
      internalNotes: 'Ưu tiên bố cục thoáng mắt, cảnh trám B-roll văn phòng / biểu đồ sắc nét.',
      active: true,
      createdAt: isoAgo(220),
    },
  ];

  const jobs: Job[] = [
    {
      id: 'job_demo_1',
      code: 'JOB-001',
      monthKey,
      clientId: 'cli_kim',
      clientName: 'Chị Kim',
      title: 'Video AI giới thiệu liệu trình trẻ hóa da — Hook 3s trước/sau',
      videoCount: 1,
      status: 'pending',
      priority: 'urgent',
      deadline: isoAhead(10),
      aspectRatio: '9:16',
      duration: '30-45s',
      aiTool: 'Veo 3',
      requirements:
        'Lấy đoạn nói chính từ link video gốc, tạo thêm 2 cảnh AI minh họa cấu trúc collagen ở giây 05–12. Chèn xen kẽ các cảnh trám spa & khách hàng trong link cảnh trám để nhịp nhanh giống link mẫu. Cuối clip gắn logo + CTA đặt lịch.',
      latestOutputLink: '',
      videoLinks: [
        { id: 'l1', label: 'Video Chị Kim nói gốc (Take 2)', url: 'https://drive.google.com/file/d/demo-video-chikim-01/view' },
      ],
      imageLinks: [
        { id: 'l2', label: 'Ảnh chân dung + sản phẩm gốc', url: 'https://drive.google.com/drive/folders/demo-img-chikim-01' },
      ],
      brollLinks: [
        { id: 'l3', label: 'Folder 6 clip cảnh trám spa cận cảnh', url: 'https://drive.google.com/drive/folders/demo-broll-spa-01' },
        { id: 'l4', label: 'Cảnh trám làn da căng bóng (4K)', url: 'https://drive.google.com/file/d/demo-broll-skin-02/view' },
      ],
      referenceLinks: [
        { id: 'l5', label: 'Clip mẫu nhịp cắt & kiểu chữ', url: 'https://drive.google.com/file/d/demo-ref-style-01/view' },
      ],
      elementLinks: [
        { id: 'l6', label: 'Logo PNG + Nhạc nền + CTA cuối', url: 'https://drive.google.com/drive/folders/demo-elements-kim' },
      ],
      deliveries: [],
      revisions: [],
      createdAt: isoAgo(2),
      updatedAt: isoAgo(2),
      acceptedAt: '',
      completedAt: '',
      createdBy: 'Đối tác giao Job',
    },
    {
      id: 'job_demo_2',
      code: 'JOB-002',
      monthKey,
      clientId: 'cli_mai',
      clientName: 'Chị Mai',
      title: 'Combo 3 video AI review nước ép cần tây buổi sáng',
      videoCount: 3,
      status: 'in_progress',
      priority: 'high',
      deadline: isoAhead(20),
      aspectRatio: '9:16',
      duration: '15-30s',
      aiTool: 'Kling AI',
      requirements:
        'Làm 3 phiên bản mở đầu khác nhau (3 hook) từ folder ảnh & video gốc. Dùng Kling tạo cảnh rót nước ép slow-motion ánh nắng sáng, xen kẽ cảnh trám từ folder B-roll cho tươi mắt.',
      latestOutputLink: '',
      videoLinks: [
        { id: 'l21', label: 'Folder 3 video quay thô Chị Mai', url: 'https://drive.google.com/drive/folders/demo-mai-raw3' },
      ],
      imageLinks: [
        { id: 'l22', label: 'Ảnh chai nước ép & nguyên liệu', url: 'https://drive.google.com/drive/folders/demo-mai-img' },
      ],
      brollLinks: [
        { id: 'l23', label: 'Cảnh trám cắt rau & rót ly nước', url: 'https://drive.google.com/drive/folders/demo-mai-broll' },
      ],
      referenceLinks: [
        { id: 'l24', label: 'Video mẫu TikTok nhịp nhanh', url: 'https://drive.google.com/file/d/demo-mai-ref/view' },
      ],
      elementLinks: [
        { id: 'l25', label: 'Sticker giá + khung giảm giá', url: 'https://drive.google.com/drive/folders/demo-mai-el' },
      ],
      deliveries: [],
      revisions: [],
      createdAt: isoAgo(18),
      updatedAt: isoAgo(6),
      acceptedAt: isoAgo(6),
      completedAt: '',
      createdBy: 'Đối tác giao Job',
    },
    {
      id: 'job_demo_3',
      code: 'JOB-003',
      monthKey,
      clientId: 'cli_thu',
      clientName: 'Chị Thu',
      title: 'Chia sẻ 3 sai lầm khi quản lý tài chính cá nhân tuổi 30',
      videoCount: 1,
      status: 'delivered',
      priority: 'normal',
      deadline: isoAhead(36),
      aspectRatio: '9:16',
      duration: '45-60s',
      aiTool: 'Edit AI + Cảnh trám',
      requirements:
        'Cắt bỏ đoạn ngập ngừng, làm phụ đề sạch rõ từng ý 1-2-3. Đoạn nói về lãi kép chèn cảnh trám biểu đồ tăng trưởng & hình minh họa tiền tiết kiệm.',
      latestOutputLink: 'https://drive.google.com/file/d/demo-output-thu-v1/view',
      videoLinks: [
        { id: 'l31', label: 'Video Chị Thu quay bàn làm việc', url: 'https://drive.google.com/file/d/demo-thu-raw/view' },
      ],
      imageLinks: [
        { id: 'l32', label: 'Ảnh bảng tính & sổ tay', url: 'https://drive.google.com/drive/folders/demo-thu-img' },
      ],
      brollLinks: [
        { id: 'l33', label: 'Cảnh trám văn phòng & máy tính', url: 'https://drive.google.com/drive/folders/demo-thu-broll' },
      ],
      referenceLinks: [
        { id: 'l34', label: 'Mẫu style chuyên gia tài chính', url: 'https://drive.google.com/file/d/demo-thu-ref/view' },
      ],
      elementLinks: [
        { id: 'l35', label: 'Lower-third tên Chị Thu + SFX', url: 'https://drive.google.com/drive/folders/demo-thu-el' },
      ],
      deliveries: [
        {
          id: 'del_1',
          version: 'V1',
          links: [
            { id: 'dl1', label: 'Bản xuất Full HD 9:16 (V1)', url: 'https://drive.google.com/file/d/demo-output-thu-v1/view' },
          ],
          note: 'Đã cắt gọn còn 52s, chèn đủ cảnh trám biểu đồ & làm sạch tiếng -14 LUFS.',
          submittedAt: isoAgo(3),
          submittedBy: 'Admin / Editor AI',
        },
      ],
      revisions: [],
      createdAt: isoAgo(30),
      updatedAt: isoAgo(3),
      acceptedAt: isoAgo(20),
      completedAt: '',
      createdBy: 'Đối tác giao Job',
    },
    {
      id: 'job_demo_4',
      code: 'JOB-004',
      monthKey,
      clientId: 'cli_kim',
      clientName: 'Chị Kim',
      title: 'TVC ngắn giới thiệu serum phục hồi ban đêm (AI Visual)',
      videoCount: 1,
      status: 'revision',
      priority: 'high',
      deadline: isoAhead(8),
      aspectRatio: '9:16',
      duration: '15-30s',
      aiTool: 'Veo 3',
      requirements: 'Tạo cảnh giọt serum rơi chậm ánh vàng sang trọng, lồng voice Chị Kim, chèn cảnh trám mẫu dùng sản phẩm.',
      latestOutputLink: 'https://drive.google.com/file/d/demo-output-kim-v1/view',
      videoLinks: [
        { id: 'l41', label: 'Clip voice + mặt Chị Kim', url: 'https://drive.google.com/file/d/demo-kim-04/view' },
      ],
      imageLinks: [
        { id: 'l42', label: 'Ảnh chai serum tách nền', url: 'https://drive.google.com/file/d/demo-kim-serum/view' },
      ],
      brollLinks: [
        { id: 'l43', label: 'Cảnh trám thoa serum buổi tối', url: 'https://drive.google.com/drive/folders/demo-kim-broll4' },
      ],
      referenceLinks: [
        { id: 'l44', label: 'Link mẫu TVC mỹ phẩm cao cấp', url: 'https://drive.google.com/file/d/demo-kim-ref4/view' },
      ],
      elementLinks: [
        { id: 'l45', label: 'Font chữ + Logo vàng kim', url: 'https://drive.google.com/drive/folders/demo-kim-el4' },
      ],
      deliveries: [
        {
          id: 'del_41',
          version: 'V1',
          links: [
            { id: 'dl41', label: 'Serum AI TVC — V1', url: 'https://drive.google.com/file/d/demo-output-kim-v1/view' },
          ],
          note: 'Gửi bản V1 đúng thời lượng 26s.',
          submittedAt: isoAgo(12),
          submittedBy: 'Admin / Editor AI',
        },
      ],
      revisions: [
        {
          id: 'rev_41',
          round: 1,
          note: 'Giây 0:08–0:13 đổi sang clip cảnh trám thoa serum cận mặt cho tự nhiên hơn; tăng cỡ chữ tiêu đề cuối lên 20% nhé.',
          requestedAt: isoAgo(4),
          requestedBy: 'Đối tác giao Job',
        },
      ],
      createdAt: isoAgo(40),
      updatedAt: isoAgo(4),
      acceptedAt: isoAgo(30),
      completedAt: '',
      createdBy: 'Đối tác giao Job',
    },
    {
      id: 'job_demo_5',
      code: 'JOB-005',
      monthKey,
      clientId: 'cli_mai',
      clientName: 'Chị Mai',
      title: 'Series 4 video AI mẹo phối đồ công sở đi làm cả tuần',
      videoCount: 4,
      status: 'completed',
      priority: 'normal',
      deadline: isoAgo(24),
      aspectRatio: '9:16',
      duration: '30-45s',
      aiTool: 'Kling AI',
      requirements: 'Biến 4 bộ ảnh lookbook thành video chuyển động người mẫu mượt, ghép cảnh trám chi tiết chất vải & phụ kiện.',
      latestOutputLink: 'https://drive.google.com/drive/folders/demo-output-mai-4clips',
      videoLinks: [],
      imageLinks: [
        { id: 'l51', label: 'Folder 4 set ảnh lookbook', url: 'https://drive.google.com/drive/folders/demo-mai-lookbook' },
      ],
      brollLinks: [
        { id: 'l52', label: 'Cảnh trám chi tiết túi & chất vải', url: 'https://drive.google.com/drive/folders/demo-mai-fabric-broll' },
      ],
      referenceLinks: [
        { id: 'l53', label: 'Mẫu lookbook chuyển cảnh mượt', url: 'https://drive.google.com/file/d/demo-mai-ref5/view' },
      ],
      elementLinks: [
        { id: 'l54', label: 'Nhạc trend + Tag mã sản phẩm', url: 'https://drive.google.com/drive/folders/demo-mai-el5' },
      ],
      deliveries: [
        {
          id: 'del_51',
          version: 'V1',
          links: [
            { id: 'dl51', label: 'Folder 4 video hoàn chỉnh', url: 'https://drive.google.com/drive/folders/demo-output-mai-4clips' },
          ],
          note: 'Đã xuất đủ 4 clip đánh số 01–04 trong folder Drive.',
          submittedAt: isoAgo(36),
          submittedBy: 'Admin / Editor AI',
        },
      ],
      revisions: [],
      createdAt: isoAgo(72),
      updatedAt: isoAgo(28),
      acceptedAt: isoAgo(60),
      completedAt: isoAgo(28),
      createdBy: 'Đối tác giao Job',
    },
  ];

  return {
    jobs,
    clients,
    settings: {
      monthlyTargetVideos: 120,
      monthlyBudgetVnd: 6500000,
      workerUsername: 'emkha',
      workerPassword: 'kha12345',
      workerDisplayName: 'Em Kha',
      partnerUsername: 'anhhieu',
      partnerPassword: 'hieu12345',
      partnerDisplayName: 'Anh Hiếu',
      telegramEnabled: false,
      telegramBotToken: '',
      telegramWorkerChatId: '',
      telegramPartnerChatId: '',
      telegramNotifyNewJob: true,
      telegramNotifyRevision: true,
      telegramNotifyDelivery: true,
      hasGeminiApiKey: false,
      geminiApiKey: '',
      geminiModel: 'gemini-2.5-flash',
      customPromptTemplate: '',
    },
  };
}

function readDemoDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_DB);
    if (raw) {
      return JSON.parse(raw) as DemoDatabase;
    }
  } catch {
    // ignore corrupt storage
  }
  const seed = buildSeedDemoDb();
  localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(seed));
  return seed;
}

function writeDemoDb(db: DemoDatabase): void {
  localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(db));
}

export function resetDemoDatabase(): void {
  const seed = buildSeedDemoDb();
  writeDemoDb(seed);
}

/* ============================================================================
 * GOOGLE APPS SCRIPT TRANSPORT
 * ============================================================================ */

async function callGas<T>(
  action: string,
  payload: Record<string, unknown> = {},
  token?: string
): Promise<T> {
  const useServer = isServerMode();
  const url = useServer ? '/api' : getConfiguredGasUrl();
  if (!url) throw new Error('Chưa cấu hình URL máy chủ.');

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': useServer ? 'application/json' : 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, token: token || '', payload }),
    redirect: 'follow',
  });

  const text = await resp.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Không đọc được phản hồi JSON từ máy chủ.');
  }

  if (!data.ok) {
    const err = new Error(String(data.error || 'Lỗi không xác định từ máy chủ.')) as Error & {
      code?: string;
    };
    if (data.code) err.code = String(data.code);
    throw err;
  }

  return data as T;
}

/* ============================================================================
 * UNIFIED API METHODS (AUTOMATICALLY SWITCHES BETWEEN LIVE SHEETS & DEMO)
 * ============================================================================ */

export async function testGasConnection(url: string): Promise<{ ok: boolean; time?: string }> {
  const clean = url.trim();
  const resp = await fetch(clean, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'ping', payload: {} }),
    redirect: 'follow',
  });
  const text = await resp.text();
  const data = JSON.parse(text);
  if (!data.ok) throw new Error(data.error || 'Không thể kết nối tới Apps Script.');
  return data;
}

export async function apiLogin(username: string, password: string): Promise<SessionUser> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; session: SessionUser }>('login', {
      username,
      password,
    });
    saveSession(res.session);
    return res.session;
  }

  // Demo mode
  const db = readDemoDb();
  const u = username.trim().toLowerCase();
  let role: Role | null = null;
  let displayName = '';

  if (u === (db.settings.workerUsername || 'emkha') && password === db.settings.workerPassword) {
    role = 'worker';
    displayName = db.settings.workerDisplayName || 'Em Kha';
  } else if (
    u === (db.settings.partnerUsername || 'anhhieu') &&
    password === db.settings.partnerPassword
  ) {
    role = 'partner';
    displayName = db.settings.partnerDisplayName || 'Anh Hiếu';
  } else {
    throw new Error('Sai tên đăng nhập hoặc mật khẩu. Vui lòng kiểm tra lại.');
  }

  const session: SessionUser = {
    token: `demo_${role}_${Date.now()}`,
    role,
    username: u,
    displayName,
  };
  saveSession(session);
  return session;
}

export async function apiBootstrap(session: SessionUser): Promise<{
  jobs: Job[];
  clients: ClientProfile[];
  settings: AppSettings;
}> {
  if (isLiveGoogleSheetsMode()) {
    return callGas('bootstrap', {}, session.token);
  }

  const db = readDemoDb();
  const isWorker = session.role === 'worker';
  const clients = db.clients
    .filter((c) => c.active !== false)
    .map((c) => (isWorker ? c : { ...c, internalNotes: '' }));

  const settings: AppSettings = isWorker
    ? {
        monthlyTargetVideos: db.settings.monthlyTargetVideos,
        monthlyBudgetVnd: db.settings.monthlyBudgetVnd,
        workerUsername: db.settings.workerUsername,
        workerDisplayName: db.settings.workerDisplayName,
        partnerUsername: db.settings.partnerUsername,
        partnerDisplayName: db.settings.partnerDisplayName,
        telegramEnabled: db.settings.telegramEnabled,
        telegramBotToken: db.settings.telegramBotToken,
        telegramWorkerChatId: db.settings.telegramWorkerChatId,
        telegramPartnerChatId: db.settings.telegramPartnerChatId,
        telegramNotifyNewJob: db.settings.telegramNotifyNewJob,
        telegramNotifyRevision: db.settings.telegramNotifyRevision,
        telegramNotifyDelivery: db.settings.telegramNotifyDelivery,
        hasGeminiApiKey: Boolean(db.settings.geminiApiKey),
        geminiModel: db.settings.geminiModel,
        customPromptTemplate: db.settings.customPromptTemplate,
      }
    : {
        monthlyTargetVideos: db.settings.monthlyTargetVideos,
        monthlyBudgetVnd: db.settings.monthlyBudgetVnd,
        workerDisplayName: db.settings.workerDisplayName,
        partnerDisplayName: db.settings.partnerDisplayName,
      };

  const sortedJobs = [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { jobs: sortedJobs, clients, settings };
}

export async function apiCreateJob(session: SessionUser, draft: JobDraft): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>('createJob', draft as unknown as Record<string, unknown>, session.token);
    return res.job;
  }

  const db = readDemoDb();
  const maxNum = db.jobs.reduce((max, j) => {
    const m = j.code.match(/(\d+)$/);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);
  const next = maxNum + 1;
  const code = `JOB-${String(next).padStart(3, '0')}`;
  const now = new Date().toISOString();
  const monthKey = draft.monthKey || (draft.deadline ? draft.deadline.slice(0, 7) : getCurrentMonthKey());

  const job: Job = {
    id: uid('job'),
    code,
    monthKey,
    clientId: draft.clientId,
    clientName: draft.clientName,
    title: draft.title.trim(),
    videoCount: Math.max(1, Number(draft.videoCount || 1)),
    status: 'pending',
    priority: draft.priority || 'normal',
    deadline: draft.deadline || '',
    aspectRatio: draft.aspectRatio || '9:16',
    duration: draft.duration || '',
    aiTool: draft.aiTool || '',
    requirements: draft.requirements.trim(),
    latestOutputLink: '',
    videoLinks: draft.videoLinks.filter((l) => l.url.trim()),
    imageLinks: draft.imageLinks.filter((l) => l.url.trim()),
    brollLinks: draft.brollLinks.filter((l) => l.url.trim()),
    referenceLinks: draft.referenceLinks.filter((l) => l.url.trim()),
    elementLinks: draft.elementLinks.filter((l) => l.url.trim()),
    deliveries: [],
    revisions: [],
    createdAt: now,
    updatedAt: now,
    acceptedAt: '',
    completedAt: '',
    createdBy: session.displayName,
    seenBy: {
      [session.role]: now,
    },
  };

  db.jobs.unshift(job);
  writeDemoDb(db);
  return job;
}

export async function apiUpdateJob(
  session: SessionUser,
  draft: Partial<JobDraft> & { id: string }
): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>('updateJob', draft as unknown as Record<string, unknown>, session.token);
    return res.job;
  }

  const db = readDemoDb();
  const idx = db.jobs.findIndex((j) => j.id === draft.id);
  if (idx === -1) throw new Error('Không tìm thấy Job.');
  const existing = db.jobs[idx];
  const updated: Job = {
    ...existing,
    clientId: draft.clientId ?? existing.clientId,
    clientName: draft.clientName ?? existing.clientName,
    title: draft.title !== undefined ? draft.title.trim() : existing.title,
    videoCount:
      draft.videoCount !== undefined
        ? Math.max(1, Number(draft.videoCount || 1))
        : existing.videoCount,
    priority: draft.priority ?? existing.priority,
    deadline: draft.deadline ?? existing.deadline,
    monthKey: draft.monthKey || existing.monthKey,
    aspectRatio: draft.aspectRatio ?? existing.aspectRatio,
    duration: draft.duration ?? existing.duration,
    aiTool: draft.aiTool ?? existing.aiTool,
    requirements:
      draft.requirements !== undefined ? draft.requirements.trim() : existing.requirements,
    videoLinks:
      draft.videoLinks !== undefined
        ? draft.videoLinks.filter((l) => l.url.trim())
        : existing.videoLinks,
    imageLinks:
      draft.imageLinks !== undefined
        ? draft.imageLinks.filter((l) => l.url.trim())
        : existing.imageLinks,
    brollLinks:
      draft.brollLinks !== undefined
        ? draft.brollLinks.filter((l) => l.url.trim())
        : existing.brollLinks,
    referenceLinks:
      draft.referenceLinks !== undefined
        ? draft.referenceLinks.filter((l) => l.url.trim())
        : existing.referenceLinks,
    elementLinks:
      draft.elementLinks !== undefined
        ? draft.elementLinks.filter((l) => l.url.trim())
        : existing.elementLinks,
    updatedAt: new Date().toISOString(),
  };
  db.jobs[idx] = updated;
  writeDemoDb(db);
  return updated;
}

export async function apiDeleteJob(session: SessionUser, id: string): Promise<void> {
  if (isLiveGoogleSheetsMode()) {
    await callGas('deleteJob', { id }, session.token);
    return;
  }
  const db = readDemoDb();
  db.jobs = db.jobs.filter((j) => j.id !== id);
  writeDemoDb(db);
}

export async function apiAcceptJob(session: SessionUser, id: string): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>('acceptJob', { id }, session.token);
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  job.status = 'in_progress';
  if (!job.acceptedAt) job.acceptedAt = now;
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiUpdateStatus(
  session: SessionUser,
  id: string,
  status: JobStatus
): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>('updateStatus', { id, status }, session.token);
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  job.status = status;
  if (status === 'in_progress' && !job.acceptedAt) job.acceptedAt = now;
  if (status === 'completed' && !job.completedAt) job.completedAt = now;
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiSubmitDelivery(
  session: SessionUser,
  id: string,
  links: LinkItem[],
  note: string
): Promise<Job> {
  const cleanLinks = links.filter((l) => l.url.trim());
  if (cleanLinks.length === 0) {
    throw new Error('Vui lòng nhập ít nhất 1 link Drive thành phẩm.');
  }
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>(
      'submitDelivery',
      { id, links: cleanLinks, note },
      session.token
    );
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  const version = `V${(job.deliveries?.length || 0) + 1}`;
  job.deliveries = [
    ...(job.deliveries || []),
    {
      id: uid('del'),
      version,
      links: cleanLinks,
      note: note.trim(),
      submittedAt: now,
      submittedBy: session.displayName,
    },
  ];
  job.latestOutputLink = cleanLinks[0].url;
  job.status = 'delivered';
  if (!job.acceptedAt) job.acceptedAt = now;
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiApproveJob(session: SessionUser, id: string): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>('approveJob', { id }, session.token);
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  job.status = 'completed';
  job.completedAt = now;
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiToggleComplete(session: SessionUser, id: string): Promise<Job> {
  if (isLiveGoogleSheetsMode()) {
    if (isServerMode()) {
      const res = await callGas<{ ok: true; job: Job }>('toggleComplete', { id }, session.token);
      return res.job;
    }
    const res = await callGas<{ ok: true; job: Job }>('approveJob', { id }, session.token);
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  if (job.status !== 'completed') {
    job.status = 'completed';
    job.completedAt = now;
    if (!job.acceptedAt) job.acceptedAt = now;
  } else {
    job.status = 'in_progress';
    job.completedAt = '';
    if (!job.acceptedAt) job.acceptedAt = now;
  }
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiRequestRevision(
  session: SessionUser,
  id: string,
  note: string
): Promise<Job> {
  if (!note.trim()) throw new Error('Vui lòng nhập nội dung cần sửa.');
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; job: Job }>(
      'requestRevision',
      { id, note: note.trim() },
      session.token
    );
    return res.job;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) throw new Error('Không tìm thấy Job.');
  const now = new Date().toISOString();
  job.revisions = [
    ...(job.revisions || []),
    {
      id: uid('rev'),
      round: (job.revisions?.length || 0) + 1,
      note: note.trim(),
      requestedAt: now,
      requestedBy: session.displayName,
    },
  ];
  job.status = 'revision';
  job.updatedAt = now;
  writeDemoDb(db);
  return { ...job };
}

export async function apiMarkJobSeen(session: SessionUser, id: string): Promise<Job | null> {
  if (isLiveGoogleSheetsMode()) {
    if (isServerMode()) {
      const res = await callGas<{ ok: true; job: Job }>('markJobSeen', { id }, session.token);
      return res.job;
    }
    return null;
  }
  const db = readDemoDb();
  const job = db.jobs.find((j) => j.id === id);
  if (!job) return null;
  const now = new Date().toISOString();
  const baseSeen = job.seenBy
    ? { ...job.seenBy }
    : {
        worker: job.acceptedAt || '',
        partner: job.status !== 'delivered' ? job.createdAt || now : '',
      };
  baseSeen[session.role] = now;
  job.seenBy = baseSeen;
  writeDemoDb(db);
  return { ...job };
}

export async function apiSaveClient(
  session: SessionUser,
  client: Partial<ClientProfile> & { name: string }
): Promise<ClientProfile> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; client: ClientProfile }>(
      'saveClient',
      client as unknown as Record<string, unknown>,
      session.token
    );
    return res.client;
  }
  const db = readDemoDb();
  if (client.id) {
    const idx = db.clients.findIndex((c) => c.id === client.id);
    if (idx !== -1) {
      db.clients[idx] = {
        ...db.clients[idx],
        name: client.name.trim(),
        color: client.color || db.clients[idx].color,
        styleNotes: client.styleNotes ?? db.clients[idx].styleNotes,
        voiceStyle: client.voiceStyle ?? db.clients[idx].voiceStyle,
        defaultDriveFolder: client.defaultDriveFolder ?? db.clients[idx].defaultDriveFolder,
        internalNotes:
          session.role === 'worker'
            ? (client.internalNotes ?? db.clients[idx].internalNotes)
            : db.clients[idx].internalNotes,
      };
      writeDemoDb(db);
      return db.clients[idx];
    }
  }
  const created: ClientProfile = {
    id: uid('cli'),
    name: client.name.trim(),
    color: client.color || '#4F46E5',
    styleNotes: client.styleNotes || '',
    voiceStyle: client.voiceStyle || '',
    defaultDriveFolder: client.defaultDriveFolder || '',
    internalNotes: session.role === 'worker' ? (client.internalNotes || '') : '',
    active: true,
    createdAt: new Date().toISOString(),
  };
  db.clients.push(created);
  writeDemoDb(db);
  return created;
}

export async function apiDeleteClient(session: SessionUser, id: string): Promise<void> {
  if (isLiveGoogleSheetsMode()) {
    await callGas('deleteClient', { id }, session.token);
    return;
  }
  const db = readDemoDb();
  const c = db.clients.find((x) => x.id === id);
  if (c) c.active = false;
  writeDemoDb(db);
}

export async function apiSaveSettings(
  session: SessionUser,
  payload: SettingsUpdatePayload
): Promise<void> {
  if (isLiveGoogleSheetsMode()) {
    await callGas('saveSettings', payload as unknown as Record<string, unknown>, session.token);
    return;
  }
  const db = readDemoDb();
  if (payload.monthlyTargetVideos !== undefined)
    db.settings.monthlyTargetVideos = Math.max(1, Number(payload.monthlyTargetVideos));
  if (payload.monthlyBudgetVnd !== undefined)
    db.settings.monthlyBudgetVnd = Math.max(0, Number(payload.monthlyBudgetVnd));
  if (payload.workerUsername) db.settings.workerUsername = payload.workerUsername.trim().toLowerCase();
  if (payload.workerDisplayName) db.settings.workerDisplayName = payload.workerDisplayName.trim();
  if (payload.workerNewPassword && payload.workerNewPassword.trim().length >= 4) {
    db.settings.workerPassword = payload.workerNewPassword.trim();
  }
  if (payload.partnerUsername) db.settings.partnerUsername = payload.partnerUsername.trim().toLowerCase();
  if (payload.partnerDisplayName) db.settings.partnerDisplayName = payload.partnerDisplayName.trim();
  if (payload.partnerNewPassword && payload.partnerNewPassword.trim().length >= 4) {
    db.settings.partnerPassword = payload.partnerNewPassword.trim();
  }
  if (payload.telegramEnabled !== undefined) db.settings.telegramEnabled = payload.telegramEnabled;
  if (payload.telegramBotToken !== undefined) db.settings.telegramBotToken = payload.telegramBotToken;
  if (payload.telegramWorkerChatId !== undefined)
    db.settings.telegramWorkerChatId = payload.telegramWorkerChatId;
  if (payload.telegramPartnerChatId !== undefined)
    db.settings.telegramPartnerChatId = payload.telegramPartnerChatId;
  if (payload.telegramNotifyNewJob !== undefined)
    db.settings.telegramNotifyNewJob = payload.telegramNotifyNewJob;
  if (payload.telegramNotifyRevision !== undefined)
    db.settings.telegramNotifyRevision = payload.telegramNotifyRevision;
  if (payload.telegramNotifyDelivery !== undefined)
    db.settings.telegramNotifyDelivery = payload.telegramNotifyDelivery;
  if (payload.geminiApiKey !== undefined && payload.geminiApiKey !== '__KEEP__') {
    db.settings.geminiApiKey = payload.geminiApiKey.trim();
    db.settings.hasGeminiApiKey = Boolean(db.settings.geminiApiKey);
  }
  if (payload.geminiModel) db.settings.geminiModel = payload.geminiModel;
  if (payload.customPromptTemplate !== undefined) {
    db.settings.customPromptTemplate = payload.customPromptTemplate;
  }
  writeDemoDb(db);
}

export async function apiTestTelegram(
  session: SessionUser,
  telegramBotToken: string,
  chatId: string
): Promise<string> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; message: string }>(
      'testTelegram',
      { telegramBotToken, chatId },
      session.token
    );
    return res.message;
  }
  throw new Error(
    'Bạn đang ở Chế độ Demo cục bộ. Hãy kết nối URL Google Apps Script để gửi thử Telegram thật qua máy chủ Google.'
  );
}

export async function apiGenerateAiPrompt(
  session: SessionUser,
  basePrompt: string,
  presetLabel: string,
  model?: string
): Promise<string> {
  if (isLiveGoogleSheetsMode()) {
    const res = await callGas<{ ok: true; prompt: string }>(
      'generateAiPrompt',
      { basePrompt, presetLabel, model },
      session.token
    );
    return res.prompt;
  }

  // Demo mode: call Gemini directly from browser if user entered key in Demo Settings
  const db = readDemoDb();
  const apiKey = db.settings.geminiApiKey?.trim();
  if (!apiKey) {
    throw new Error(
      'Chưa nhập Gemini API Key. Hãy mở mục Cài đặt → AI Prompt để dán Gemini API Key miễn phí từ Google AI Studio.'
    );
  }
  const targetModel = model || db.settings.geminiModel || 'gemini-2.5-flash';
  const instruction =
    `Bạn là chuyên gia Prompt Engineer cho Google Antigravity và sản xuất Video AI.\n` +
    `Từ thông tin Job thô bên dưới, viết lại thành 1 bản Prompt hoàn chỉnh, chi tiết từng bước để dán thẳng vào Antigravity (${presetLabel}). ` +
    `Giữ nguyên 100% mọi link Google Drive (Video gốc, Hình ảnh, Cảnh trám B-roll, Link mẫu, Link yếu tố), chia phân cảnh Hook → Thân bài → Điểm chèn cảnh trám → CTA và checklist QC.\n\n` +
    basePrompt;

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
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
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error?.message || `Gemini API lỗi HTTP ${resp.status}`);
  }
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini không trả về nội dung.');
  return String(text).trim();
}
