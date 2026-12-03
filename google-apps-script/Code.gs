/**
 * ============================================================================
 * AI VIDEO JOB HUB — GOOGLE APPS SCRIPT BACKEND (Google Sheets Database)
 * ============================================================================
 * Hướng dẫn nhanh:
 * 1. Tạo 1 file Google Sheets mới trên Google Drive của bạn.
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa code mẫu mặc định, dán TOÀN BỘ file này vào Code.gs -> bấm Lưu (Ctrl/Cmd + S).
 * 4. Chạy thử hàm `setupSheets` 1 lần (chọn setupSheets trên thanh công cụ -> Run -> cấp quyền).
 * 5. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment):
 *    - Loại (Type): Ứng dụng web (Web app)
 *    - Thực thi với tư cách (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 6. Copy URL kết thúc bằng `/exec` dán vào biến môi trường `VITE_GAS_URL` (hoặc cài đặt trên Web).
 *
 * Tài khoản mặc định sau khi khởi tạo (nhớ đổi trong Cài đặt sau khi đăng nhập):
 *   - Admin / Bạn:    admin  / admin123
 *   - Đối tác:        doitac / doitac123
 * ============================================================================
 */

var SHEET_NAMES = {
  JOBS: 'Jobs',
  CLIENTS: 'Clients',
  SETTINGS: 'Settings',
};

var JOB_HEADERS = [
  'id',
  'code',
  'monthKey',
  'clientId',
  'clientName',
  'title',
  'videoCount',
  'status',
  'priority',
  'deadline',
  'aspectRatio',
  'duration',
  'aiTool',
  'requirements',
  'latestOutputLink',
  'videoLinksJson',
  'imageLinksJson',
  'brollLinksJson',
  'referenceLinksJson',
  'elementLinksJson',
  'deliveriesJson',
  'revisionsJson',
  'createdAt',
  'updatedAt',
  'acceptedAt',
  'completedAt',
  'createdBy',
];

var CLIENT_HEADERS = [
  'id',
  'name',
  'color',
  'styleNotes',
  'voiceStyle',
  'defaultDriveFolder',
  'internalNotes',
  'active',
  'createdAt',
];

var SETTING_HEADERS = ['key', 'value', 'description'];

var VALID_STATUSES = ['pending', 'in_progress', 'delivered', 'revision', 'completed'];

/* ============================================================================
 * HTTP ENTRYPOINTS
 * ============================================================================ */

function doGet(e) {
  return jsonOut({
    ok: true,
    service: 'AI Video Job Hub API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';
    var token = body.token || '';
    var payload = body.payload || {};

    ensureInitialized_();

    if (action === 'ping') {
      return jsonOut({ ok: true, pong: true, time: new Date().toISOString() });
    }

    if (action === 'login') {
      return jsonOut(handleLogin_(payload));
    }

    // Verify auth token for all other actions
    var user = verifyToken_(token);
    if (!user) {
      return jsonOut({ ok: false, code: 'UNAUTHORIZED', error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.' });
    }

    if (action === 'bootstrap') {
      return jsonOut(handleBootstrap_(user));
    }

    if (action === 'generateAiPrompt') {
      requireRole_(user, 'worker');
      return jsonOut(handleGenerateAiPrompt_(payload));
    }

    if (action === 'testTelegram') {
      requireRole_(user, 'worker');
      return jsonOut(handleTestTelegram_(payload));
    }

    // Write operations use script lock to avoid concurrent row collisions
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      switch (action) {
        case 'createJob':
          return jsonOut(handleCreateJob_(user, payload));
        case 'updateJob':
          return jsonOut(handleUpdateJob_(user, payload));
        case 'deleteJob':
          requireRole_(user, 'worker');
          return jsonOut(handleDeleteJob_(payload));
        case 'acceptJob':
          requireRole_(user, 'worker');
          return jsonOut(handleAcceptJob_(user, payload));
        case 'updateStatus':
          requireRole_(user, 'worker');
          return jsonOut(handleUpdateStatus_(user, payload));
        case 'submitDelivery':
          requireRole_(user, 'worker');
          return jsonOut(handleSubmitDelivery_(user, payload));
        case 'approveJob':
          return jsonOut(handleApproveJob_(user, payload));
        case 'requestRevision':
          return jsonOut(handleRequestRevision_(user, payload));
        case 'saveClient':
          return jsonOut(handleSaveClient_(user, payload));
        case 'deleteClient':
          requireRole_(user, 'worker');
          return jsonOut(handleDeleteClient_(payload));
        case 'saveSettings':
          requireRole_(user, 'worker');
          return jsonOut(handleSaveSettings_(payload));
        default:
          return jsonOut({ ok: false, error: 'Action không được hỗ trợ: ' + action });
      }
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/* ============================================================================
 * INITIALIZATION & SCHEMA SETUP
 * ============================================================================ */

function setupSheets() {
  ensureInitialized_(true);
  Logger.log('Khởi tạo Google Sheets AI Video Job Hub thành công!');
}

function ensureInitialized_(forceStyle) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var props = PropertiesService.getScriptProperties();

  if (!props.getProperty('AUTH_SECRET')) {
    props.setProperty('AUTH_SECRET', Utilities.getUuid() + '-' + Utilities.getUuid());
  }

  var jobsSheet = ss.getSheetByName(SHEET_NAMES.JOBS);
  if (!jobsSheet) {
    jobsSheet = ss.insertSheet(SHEET_NAMES.JOBS);
    jobsSheet.getRange(1, 1, 1, JOB_HEADERS.length).setValues([JOB_HEADERS]);
    styleHeaderRow_(jobsSheet, JOB_HEADERS.length, '#312E81');
  } else if (forceStyle && jobsSheet.getLastRow() === 0) {
    jobsSheet.getRange(1, 1, 1, JOB_HEADERS.length).setValues([JOB_HEADERS]);
    styleHeaderRow_(jobsSheet, JOB_HEADERS.length, '#312E81');
  }

  var clientsSheet = ss.getSheetByName(SHEET_NAMES.CLIENTS);
  if (!clientsSheet) {
    clientsSheet = ss.insertSheet(SHEET_NAMES.CLIENTS);
    clientsSheet.getRange(1, 1, 1, CLIENT_HEADERS.length).setValues([CLIENT_HEADERS]);
    styleHeaderRow_(clientsSheet, CLIENT_HEADERS.length, '#0F766E');
    var now = new Date().toISOString();
    var defaultClients = [
      [
        'cli_kim',
        'Chị Kim',
        '#C99B32',
        'Editorial Sand / Split-Panel Magazine (Kimmy Bùi): bảng màu cát ấm #D4A84F/#C9A65C, nền kem giấy #EFE5CC, chữ nâu đen #2B2118; thẻ Editorial 3-5s nối Push/Slide 0.35s, tranh AI màu nước khung Polaroid, sub Grandlux 3-5 từ trượt y 0.62 <-> 0.91.',
        '1080x1920 @ 30fps · -14.0 đến -15.5 LUFS · True Peak -1.0 dBFS',
        '',
        'Tuân thủ client_style_guide.md (Mục 2B & 5) + /video-skill-studio. Kho SFX thật tại /Users/khakhokhan/Documents/tài nguyên edit/ trộn êm -22 đến -18 dB (Paper Slide 03, paper flip, Ease_01, Shutter Click, pop, Multimedia Chime 35).',
        true,
        now,
      ],
      [
        'cli_mai',
        'Chị Mai',
        '#D97706',
        'BIMAT Fitness (Nguyễn Mai): Hook 3s Montserrat/Be Vietnam Pro Black (2 dòng trắng + dòng cuối vàng phóng to 1.4x). 2 chế độ: Workout Tutorial (giữ toàn thân sạch + text kỹ thuật vàng & mũi tên đỏ chỉ form) hoặc Talking-head (sub giữa ngực từ khóa vàng + B-roll full 9:16).',
        '1080x1920 @ 30fps · -14.1 LUFS',
        '',
        'Tuân thủ client_style_guide.md (Mục 4 — Chị Mai BIMAT Fitness). Không chèn sub che dáng tập ở video workout.',
        true,
        now,
      ],
      [
        'cli_thanh',
        'Chị Thanh',
        '#E11D48',
        'Storytelling Motion & AI Graphics (Thanh Phan): Chapter Pill góc trên trái, Sub Karaoke 78-82%, Polaroid nghiêng né mặt, Chữ 3D chìm sau đầu, Sticky note & Quote kính mờ.',
        '1080x1920 @ 30fps · -14.5 LUFS',
        '',
        'Tuân thủ client_style_guide.md (Mục 2A — Phong cách A Storytelling Motion).',
        true,
        now,
      ],
      [
        'cli_thu',
        'Chị Thu',
        '#4F46E5',
        'Phong cách chuyên gia chia sẻ, sạch sẽ tối giản, nhấn chữ khóa quan trọng & B-roll minh họa.',
        '1080x1920 @ 30fps · -14.0 LUFS',
        '',
        'Ưu tiên khung 9:16 sạch, bố cục thoáng mắt.',
        true,
        now,
      ],
    ];
    clientsSheet.getRange(2, 1, defaultClients.length, CLIENT_HEADERS.length).setValues(defaultClients);
  }

  var settingsSheet = ss.getSheetByName(SHEET_NAMES.SETTINGS);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SHEET_NAMES.SETTINGS);
    settingsSheet.getRange(1, 1, 1, SETTING_HEADERS.length).setValues([SETTING_HEADERS]);
    styleHeaderRow_(settingsSheet, SETTING_HEADERS.length, '#1E293B');
    var defaultSettings = [
      ['monthly_target_videos', '120', 'Mục tiêu số video AI mỗi tháng'],
      ['monthly_budget_vnd', '6500000', 'Ngân sách gói tháng (VNĐ)'],
      ['worker_username', 'admin', 'Tên đăng nhập của Bạn (Admin / Editor)'],
      ['worker_password_hash', hashPassword_('admin123'), 'Mật khẩu đã mã hóa của Bạn'],
      ['worker_display_name', 'Admin / Editor AI', 'Tên hiển thị của Bạn'],
      ['partner_username', 'doitac', 'Tên đăng nhập của Đối tác giao Job'],
      ['partner_password_hash', hashPassword_('doitac123'), 'Mật khẩu đã mã hóa của Đối tác'],
      ['partner_display_name', 'Đối tác giao Job', 'Tên hiển thị của Đối tác'],
      ['telegram_enabled', 'false', 'Bật/tắt gửi thông báo Telegram (true/false)'],
      ['telegram_bot_token', '', 'Token bot Telegram từ @BotFather'],
      ['telegram_worker_chat_id', '', 'Chat ID Telegram của Bạn để nhận báo Job mới & Yêu cầu sửa'],
      ['telegram_partner_chat_id', '', 'Chat ID Telegram của Đối tác (hoặc nhóm) khi Bạn trả bài (tùy chọn)'],
      ['telegram_notify_new_job', 'true', 'Gửi Telegram khi Đối tác tạo Job mới'],
      ['telegram_notify_revision', 'true', 'Gửi Telegram khi Đối tác yêu cầu sửa'],
      ['telegram_notify_delivery', 'true', 'Gửi Telegram khi Bạn nộp link thành phẩm'],
      ['gemini_api_key', '', 'Gemini API Key (tùy chọn, dùng cho nút Viết sâu Prompt bằng AI)'],
      ['gemini_model', 'gemini-2.5-flash', 'Model Gemini sử dụng'],
      ['custom_prompt_template', '', 'Mẫu Prompt tùy chỉnh cho Antigravity (để trống sẽ dùng mẫu mặc định)'],
    ];
    settingsSheet.getRange(2, 1, defaultSettings.length, SETTING_HEADERS.length).setValues(defaultSettings);
  }
}

function styleHeaderRow_(sheet, numCols, bgHex) {
  var range = sheet.getRange(1, 1, 1, numCols);
  range.setBackground(bgHex);
  range.setFontColor('#FFFFFF');
  range.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

/* ============================================================================
 * AUTHENTICATION & SECURITY HELPERS
 * ============================================================================ */

function getSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('AUTH_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid();
    props.setProperty('AUTH_SECRET', secret);
  }
  return secret;
}

function hashPassword_(plain) {
  var salt = 'aivideohub_v1_salt::';
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + String(plain || ''),
    Utilities.Charset.UTF_8
  );
  return bytes
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('');
}

function signToken_(payloadObj) {
  var secret = getSecret_();
  var json = JSON.stringify(payloadObj);
  var b64Payload = Utilities.base64EncodeWebSafe(Utilities.newBlob(json).getBytes());
  var sigBytes = Utilities.computeHmacSha256Signature(b64Payload, secret);
  var b64Sig = Utilities.base64EncodeWebSafe(sigBytes);
  return b64Payload + '.' + b64Sig;
}

function verifyToken_(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') === -1) return null;
  var parts = token.split('.');
  if (parts.length !== 2) return null;
  var b64Payload = parts[0];
  var b64Sig = parts[1];
  var expectedSig = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(b64Payload, getSecret_())
  );
  if (b64Sig !== expectedSig) return null;
  try {
    var payloadStr = Utilities.newBlob(Utilities.base64DecodeWebSafe(b64Payload)).getDataAsString();
    var data = JSON.parse(payloadStr);
    if (!data.exp || Date.now() > data.exp) return null;
    if (data.role !== 'worker' && data.role !== 'partner') return null;
    return data;
  } catch (e) {
    return null;
  }
}

function requireRole_(user, role) {
  if (!user || user.role !== role) {
    throw new Error('Bạn không có quyền thực hiện thao tác này.');
  }
}

/* ============================================================================
 * SETTINGS HELPERS
 * ============================================================================ */

function getSettingsMap_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.SETTINGS);
  var rows = sheet.getDataRange().getValues();
  var map = {};
  for (var i = 1; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (k) map[k] = String(rows[i][1] === undefined || rows[i][1] === null ? '' : rows[i][1]);
  }
  return map;
}

function setSettingValues_(updates) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.SETTINGS);
  var rows = sheet.getDataRange().getValues();
  var keyRowMap = {};
  for (var i = 1; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (k) keyRowMap[k] = i + 1;
  }
  Object.keys(updates).forEach(function (k) {
    var val = String(updates[k] === undefined || updates[k] === null ? '' : updates[k]);
    if (keyRowMap[k]) {
      sheet.getRange(keyRowMap[k], 2).setValue(val);
    } else {
      sheet.appendRow([k, val, '']);
    }
  });
}

/* ============================================================================
 * AUTH & BOOTSTRAP HANDLERS
 * ============================================================================ */

function handleLogin_(payload) {
  var username = String(payload.username || '').trim().toLowerCase();
  var password = String(payload.password || '');
  var settings = getSettingsMap_();

  var workerUser = String(settings.worker_username || 'admin').trim().toLowerCase();
  var partnerUser = String(settings.partner_username || 'doitac').trim().toLowerCase();
  var hashed = hashPassword_(password);

  var role = null;
  var displayName = '';

  if (username === workerUser && hashed === settings.worker_password_hash) {
    role = 'worker';
    displayName = settings.worker_display_name || 'Admin / Editor AI';
  } else if (username === partnerUser && hashed === settings.partner_password_hash) {
    role = 'partner';
    displayName = settings.partner_display_name || 'Đối tác giao Job';
  } else {
    return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu. Vui lòng kiểm tra lại.' };
  }

  var token = signToken_({
    role: role,
    username: username,
    displayName: displayName,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  });

  return {
    ok: true,
    session: {
      token: token,
      role: role,
      username: username,
      displayName: displayName,
    },
  };
}

function handleBootstrap_(user) {
  var jobs = readAllJobs_();
  var clients = readAllClients_(user.role === 'worker');
  var settings = getSettingsMap_();

  var publicSettings = {
    monthlyTargetVideos: Number(settings.monthly_target_videos || 120),
    monthlyBudgetVnd: Number(settings.monthly_budget_vnd || 6500000),
    partnerDisplayName: settings.partner_display_name || 'Đối tác giao Job',
    workerDisplayName: settings.worker_display_name || 'Admin / Editor AI',
  };

  var workerSettings = null;
  if (user.role === 'worker') {
    workerSettings = {
      monthlyTargetVideos: publicSettings.monthlyTargetVideos,
      monthlyBudgetVnd: publicSettings.monthlyBudgetVnd,
      workerUsername: settings.worker_username || 'admin',
      workerDisplayName: settings.worker_display_name || 'Admin / Editor AI',
      partnerUsername: settings.partner_username || 'doitac',
      partnerDisplayName: settings.partner_display_name || 'Đối tác giao Job',
      telegramEnabled: settings.telegram_enabled === 'true',
      telegramBotToken: settings.telegram_bot_token || '',
      telegramWorkerChatId: settings.telegram_worker_chat_id || '',
      telegramPartnerChatId: settings.telegram_partner_chat_id || '',
      telegramNotifyNewJob: settings.telegram_notify_new_job !== 'false',
      telegramNotifyRevision: settings.telegram_notify_revision !== 'false',
      telegramNotifyDelivery: settings.telegram_notify_delivery !== 'false',
      hasGeminiApiKey: Boolean(settings.gemini_api_key && settings.gemini_api_key.trim()),
      geminiModel: settings.gemini_model || 'gemini-2.5-flash',
      customPromptTemplate: settings.custom_prompt_template || '',
    };
  }

  return {
    ok: true,
    jobs: jobs,
    clients: clients,
    settings: user.role === 'worker' ? workerSettings : publicSettings,
  };
}

/* ============================================================================
 * DATA SERIALIZATION (JOBS & CLIENTS)
 * ============================================================================ */

function safeParseJson_(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(String(str));
  } catch (e) {
    return fallback;
  }
}

function rowToJob_(row) {
  return {
    id: String(row[0] || ''),
    code: String(row[1] || ''),
    monthKey: String(row[2] || ''),
    clientId: String(row[3] || ''),
    clientName: String(row[4] || ''),
    title: String(row[5] || ''),
    videoCount: Math.max(1, Number(row[6] || 1)),
    status: String(row[7] || 'pending'),
    priority: String(row[8] || 'normal'),
    deadline: String(row[9] || ''),
    aspectRatio: String(row[10] || '9:16'),
    duration: String(row[11] || ''),
    aiTool: String(row[12] || ''),
    requirements: String(row[13] || ''),
    latestOutputLink: String(row[14] || ''),
    videoLinks: safeParseJson_(row[15], []),
    imageLinks: safeParseJson_(row[16], []),
    brollLinks: safeParseJson_(row[17], []),
    referenceLinks: safeParseJson_(row[18], []),
    elementLinks: safeParseJson_(row[19], []),
    deliveries: safeParseJson_(row[20], []),
    revisions: safeParseJson_(row[21], []),
    createdAt: String(row[22] || ''),
    updatedAt: String(row[23] || ''),
    acceptedAt: String(row[24] || ''),
    completedAt: String(row[25] || ''),
    createdBy: String(row[26] || ''),
  };
}

function jobToRow_(job) {
  return [
    job.id,
    job.code,
    job.monthKey,
    job.clientId,
    job.clientName,
    job.title,
    Number(job.videoCount || 1),
    job.status,
    job.priority,
    job.deadline || '',
    job.aspectRatio || '9:16',
    job.duration || '',
    job.aiTool || '',
    job.requirements || '',
    job.latestOutputLink || '',
    JSON.stringify(job.videoLinks || []),
    JSON.stringify(job.imageLinks || []),
    JSON.stringify(job.brollLinks || []),
    JSON.stringify(job.referenceLinks || []),
    JSON.stringify(job.elementLinks || []),
    JSON.stringify(job.deliveries || []),
    JSON.stringify(job.revisions || []),
    job.createdAt || '',
    job.updatedAt || '',
    job.acceptedAt || '',
    job.completedAt || '',
    job.createdBy || '',
  ];
}

function readAllJobs_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.JOBS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, JOB_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < values.length; i++) {
    if (values[i][0]) list.push(rowToJob_(values[i]));
  }
  // Sort newest first
  list.sort(function (a, b) {
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
  return list;
}

function findJobRowById_(id) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.JOBS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var values = sheet.getRange(2, 1, lastRow - 1, JOB_HEADERS.length).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]) === String(id)) {
      return { sheet: sheet, rowIndex: i + 2, job: rowToJob_(values[i]) };
    }
  }
  return null;
}

function readAllClients_(includeInternal) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.CLIENTS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, CLIENT_HEADERS.length).getValues();
  var list = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    var active = row[7] === false || String(row[7]).toLowerCase() === 'false' ? false : true;
    if (!active) continue;
    list.push({
      id: String(row[0]),
      name: String(row[1] || ''),
      color: String(row[2] || '#4F46E5'),
      styleNotes: String(row[3] || ''),
      voiceStyle: String(row[4] || ''),
      defaultDriveFolder: String(row[5] || ''),
      internalNotes: includeInternal ? String(row[6] || '') : '',
      active: active,
      createdAt: String(row[8] || ''),
    });
  }
  return list;
}

function nextJobCode_(jobs) {
  var maxNum = 0;
  for (var i = 0; i < jobs.length; i++) {
    var m = String(jobs[i].code || '').match(/(\d+)$/);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  var next = maxNum + 1;
  var padded = next < 10 ? '00' + next : next < 100 ? '0' + next : String(next);
  return 'JOB-' + padded;
}

function sanitizeLinks_(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (item) {
      return item && String(item.url || '').trim();
    })
    .map(function (item) {
      return {
        id: String(item.id || Utilities.getUuid().slice(0, 8)),
        label: String(item.label || '').trim(),
        url: String(item.url || '').trim(),
      };
    });
}

function getMonthKeyNow_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh', 'yyyy-MM');
}

/* ============================================================================
 * JOB CRUD & WORKFLOW HANDLERS
 * ============================================================================ */

function handleCreateJob_(user, payload) {
  var jobs = readAllJobs_();
  var now = new Date().toISOString();
  var monthKey = payload.monthKey || (payload.deadline ? String(payload.deadline).slice(0, 7) : getMonthKeyNow_());
  var clients = readAllClients_(true);
  var client = clients.filter(function (c) {
    return c.id === payload.clientId;
  })[0];

  var job = {
    id: 'job_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6),
    code: nextJobCode_(jobs),
    monthKey: monthKey,
    clientId: payload.clientId || '',
    clientName: payload.clientName || (client ? client.name : 'Chưa phân loại'),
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
    videoLinks: sanitizeLinks_(payload.videoLinks),
    imageLinks: sanitizeLinks_(payload.imageLinks),
    brollLinks: sanitizeLinks_(payload.brollLinks),
    referenceLinks: sanitizeLinks_(payload.referenceLinks),
    elementLinks: sanitizeLinks_(payload.elementLinks),
    deliveries: [],
    revisions: [],
    createdAt: now,
    updatedAt: now,
    acceptedAt: '',
    completedAt: '',
    createdBy: user.displayName || user.username,
  };

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.JOBS);
  sheet.appendRow(jobToRow_(job));

  notifyTelegramNewJob_(job);

  return { ok: true, job: job };
}

function handleUpdateJob_(user, payload) {
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var job = found.job;

  if (user.role === 'partner' && job.status !== 'pending') {
    throw new Error('Job đã được nhận xử lý nên không thể sửa đề bài trực tiếp. Hãy nhắn ghi chú hoặc dùng Yêu cầu sửa sau khi nhận bài.');
  }

  var clients = readAllClients_(true);
  var client = clients.filter(function (c) {
    return c.id === (payload.clientId || job.clientId);
  })[0];

  job.title = payload.title !== undefined ? String(payload.title).trim() : job.title;
  job.clientId = payload.clientId !== undefined ? String(payload.clientId) : job.clientId;
  job.clientName = payload.clientName || (client ? client.name : job.clientName);
  job.videoCount = payload.videoCount !== undefined ? Math.max(1, Number(payload.videoCount)) : job.videoCount;
  job.priority = payload.priority || job.priority;
  job.deadline = payload.deadline !== undefined ? String(payload.deadline) : job.deadline;
  if (payload.monthKey) job.monthKey = String(payload.monthKey);
  job.aspectRatio = payload.aspectRatio !== undefined ? String(payload.aspectRatio) : job.aspectRatio;
  job.duration = payload.duration !== undefined ? String(payload.duration) : job.duration;
  job.aiTool = payload.aiTool !== undefined ? String(payload.aiTool) : job.aiTool;
  job.requirements = payload.requirements !== undefined ? String(payload.requirements).trim() : job.requirements;
  if (payload.videoLinks !== undefined) job.videoLinks = sanitizeLinks_(payload.videoLinks);
  if (payload.imageLinks !== undefined) job.imageLinks = sanitizeLinks_(payload.imageLinks);
  if (payload.brollLinks !== undefined) job.brollLinks = sanitizeLinks_(payload.brollLinks);
  if (payload.referenceLinks !== undefined) job.referenceLinks = sanitizeLinks_(payload.referenceLinks);
  if (payload.elementLinks !== undefined) job.elementLinks = sanitizeLinks_(payload.elementLinks);
  job.updatedAt = new Date().toISOString();

  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  return { ok: true, job: job };
}

function handleDeleteJob_(payload) {
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job để xóa.');
  found.sheet.deleteRow(found.rowIndex);
  return { ok: true, id: payload.id };
}

function handleAcceptJob_(user, payload) {
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var job = found.job;
  var now = new Date().toISOString();
  job.status = 'in_progress';
  if (!job.acceptedAt) job.acceptedAt = now;
  job.updatedAt = now;
  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  return { ok: true, job: job };
}

function handleUpdateStatus_(user, payload) {
  var status = String(payload.status || '');
  if (VALID_STATUSES.indexOf(status) === -1) {
    throw new Error('Trạng thái không hợp lệ: ' + status);
  }
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var job = found.job;
  var now = new Date().toISOString();
  job.status = status;
  if (status === 'in_progress' && !job.acceptedAt) job.acceptedAt = now;
  if (status === 'completed' && !job.completedAt) job.completedAt = now;
  job.updatedAt = now;
  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  return { ok: true, job: job };
}

function handleSubmitDelivery_(user, payload) {
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var links = sanitizeLinks_(payload.links);
  if (links.length === 0) {
    throw new Error('Vui lòng dán ít nhất 1 link Drive thành phẩm trước khi trả bài.');
  }
  var job = found.job;
  var now = new Date().toISOString();
  var nextVersion = 'V' + ((job.deliveries ? job.deliveries.length : 0) + 1);
  var delivery = {
    id: 'del_' + Date.now(),
    version: nextVersion,
    links: links,
    note: String(payload.note || '').trim(),
    submittedAt: now,
    submittedBy: user.displayName || user.username,
  };
  job.deliveries = (job.deliveries || []).concat([delivery]);
  job.latestOutputLink = links[0].url;
  job.status = 'delivered';
  if (!job.acceptedAt) job.acceptedAt = now;
  job.updatedAt = now;

  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  notifyTelegramDelivery_(job, delivery);
  return { ok: true, job: job };
}

function handleApproveJob_(user, payload) {
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var job = found.job;
  var now = new Date().toISOString();
  job.status = 'completed';
  job.completedAt = now;
  job.updatedAt = now;
  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  notifyTelegramApproved_(job);
  return { ok: true, job: job };
}

function handleRequestRevision_(user, payload) {
  var note = String(payload.note || '').trim();
  if (!note) throw new Error('Vui lòng nhập nội dung cần chỉnh sửa.');
  var found = findJobRowById_(payload.id);
  if (!found) throw new Error('Không tìm thấy Job này.');
  var job = found.job;
  var now = new Date().toISOString();
  var rev = {
    id: 'rev_' + Date.now(),
    round: (job.revisions ? job.revisions.length : 0) + 1,
    note: note,
    requestedAt: now,
    requestedBy: user.displayName || user.username,
  };
  job.revisions = (job.revisions || []).concat([rev]);
  job.status = 'revision';
  job.updatedAt = now;

  found.sheet.getRange(found.rowIndex, 1, 1, JOB_HEADERS.length).setValues([jobToRow_(job)]);
  notifyTelegramRevision_(job, rev);
  return { ok: true, job: job };
}

/* ============================================================================
 * CLIENT TAG & PROFILE HANDLERS
 * ============================================================================ */

function handleSaveClient_(user, payload) {
  var name = String(payload.name || '').trim();
  if (!name) throw new Error('Tên thẻ khách hàng không được để trống.');

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.CLIENTS);
  var lastRow = sheet.getLastRow();
  var values = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, CLIENT_HEADERS.length).getValues() : [];

  var isWorker = user.role === 'worker';
  if (payload.id) {
    if (!isWorker) throw new Error('Chỉ Admin mới có quyền chỉnh sửa hồ sơ khách hàng có sẵn.');
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0]) === String(payload.id)) {
        var updated = [
          String(payload.id),
          name,
          String(payload.color || values[i][2] || '#4F46E5'),
          String(payload.styleNotes !== undefined ? payload.styleNotes : values[i][3] || ''),
          String(payload.voiceStyle !== undefined ? payload.voiceStyle : values[i][4] || ''),
          String(payload.defaultDriveFolder !== undefined ? payload.defaultDriveFolder : values[i][5] || ''),
          String(payload.internalNotes !== undefined ? payload.internalNotes : values[i][6] || ''),
          true,
          String(values[i][8] || new Date().toISOString()),
        ];
        sheet.getRange(i + 2, 1, 1, CLIENT_HEADERS.length).setValues([updated]);
        return {
          ok: true,
          client: {
            id: updated[0],
            name: updated[1],
            color: updated[2],
            styleNotes: updated[3],
            voiceStyle: updated[4],
            defaultDriveFolder: updated[5],
            internalNotes: updated[6],
            active: true,
            createdAt: updated[8],
          },
        };
      }
    }
  }

  var newClient = {
    id: 'cli_' + Date.now() + '_' + Utilities.getUuid().slice(0, 4),
    name: name,
    color: String(payload.color || '#4F46E5'),
    styleNotes: String(payload.styleNotes || ''),
    voiceStyle: String(payload.voiceStyle || ''),
    defaultDriveFolder: String(payload.defaultDriveFolder || ''),
    internalNotes: isWorker ? String(payload.internalNotes || '') : '',
    active: true,
    createdAt: new Date().toISOString(),
  };

  sheet.appendRow([
    newClient.id,
    newClient.name,
    newClient.color,
    newClient.styleNotes,
    newClient.voiceStyle,
    newClient.defaultDriveFolder,
    newClient.internalNotes,
    true,
    newClient.createdAt,
  ]);

  return { ok: true, client: newClient };
}

function handleDeleteClient_(payload) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.CLIENTS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error('Không tìm thấy thẻ khách hàng.');
  var values = sheet.getRange(2, 1, lastRow - 1, CLIENT_HEADERS.length).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]) === String(payload.id)) {
      // Soft-delete so historical jobs remain intact
      sheet.getRange(i + 2, 8).setValue(false);
      return { ok: true, id: payload.id };
    }
  }
  throw new Error('Không tìm thấy thẻ khách hàng.');
}

/* ============================================================================
 * SETTINGS HANDLER
 * ============================================================================ */

function handleSaveSettings_(payload) {
  var updates = {};
  if (payload.monthlyTargetVideos !== undefined) {
    updates.monthly_target_videos = String(Math.max(1, Number(payload.monthlyTargetVideos || 120)));
  }
  if (payload.monthlyBudgetVnd !== undefined) {
    updates.monthly_budget_vnd = String(Math.max(0, Number(payload.monthlyBudgetVnd || 6500000)));
  }
  if (payload.workerUsername) updates.worker_username = String(payload.workerUsername).trim().toLowerCase();
  if (payload.workerDisplayName) updates.worker_display_name = String(payload.workerDisplayName).trim();
  if (payload.workerNewPassword && String(payload.workerNewPassword).trim().length >= 4) {
    updates.worker_password_hash = hashPassword_(String(payload.workerNewPassword).trim());
  }
  if (payload.partnerUsername) updates.partner_username = String(payload.partnerUsername).trim().toLowerCase();
  if (payload.partnerDisplayName) updates.partner_display_name = String(payload.partnerDisplayName).trim();
  if (payload.partnerNewPassword && String(payload.partnerNewPassword).trim().length >= 4) {
    updates.partner_password_hash = hashPassword_(String(payload.partnerNewPassword).trim());
  }
  if (payload.telegramEnabled !== undefined) updates.telegram_enabled = payload.telegramEnabled ? 'true' : 'false';
  if (payload.telegramBotToken !== undefined) updates.telegram_bot_token = String(payload.telegramBotToken).trim();
  if (payload.telegramWorkerChatId !== undefined) updates.telegram_worker_chat_id = String(payload.telegramWorkerChatId).trim();
  if (payload.telegramPartnerChatId !== undefined) updates.telegram_partner_chat_id = String(payload.telegramPartnerChatId).trim();
  if (payload.telegramNotifyNewJob !== undefined) updates.telegram_notify_new_job = payload.telegramNotifyNewJob ? 'true' : 'false';
  if (payload.telegramNotifyRevision !== undefined) updates.telegram_notify_revision = payload.telegramNotifyRevision ? 'true' : 'false';
  if (payload.telegramNotifyDelivery !== undefined) updates.telegram_notify_delivery = payload.telegramNotifyDelivery ? 'true' : 'false';
  if (payload.geminiApiKey !== undefined && payload.geminiApiKey !== '__KEEP__') {
    updates.gemini_api_key = String(payload.geminiApiKey).trim();
  }
  if (payload.geminiModel) updates.gemini_model = String(payload.geminiModel).trim();
  if (payload.customPromptTemplate !== undefined) {
    updates.custom_prompt_template = String(payload.customPromptTemplate);
  }

  setSettingValues_(updates);
  return { ok: true };
}

/* ============================================================================
 * TELEGRAM BOT NOTIFICATIONS
 * ============================================================================ */

function sendTelegramMessage_(botToken, chatId, htmlText) {
  if (!botToken || !chatId) return { sent: false, reason: 'Thiếu Bot Token hoặc Chat ID' };
  var url = 'https://api.telegram.org/bot' + encodeURIComponent(botToken) + '/sendMessage';
  try {
    var resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      muteHttpExceptions: true,
    });
    var code = resp.getResponseCode();
    var data = safeParseJson_(resp.getContentText(), {});
    return { sent: code === 200 && data.ok === true, status: code, response: data };
  } catch (e) {
    return { sent: false, reason: String(e) };
  }
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function priorityLabel_(p) {
  if (p === 'urgent') return '🔥 HỎA TỐC';
  if (p === 'high') return '⚡ GẤP';
  return 'Bình thường';
}

function notifyTelegramNewJob_(job) {
  var s = getSettingsMap_();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_new_job === 'false') return;
  if (!s.telegram_bot_token || !s.telegram_worker_chat_id) return;

  var linkSummary = [
    '🎬 Video gốc: ' + (job.videoLinks || []).length,
    '🖼 Hình ảnh: ' + (job.imageLinks || []).length,
    '🎞 Cảnh trám: ' + (job.brollLinks || []).length,
    '✨ Link mẫu: ' + (job.referenceLinks || []).length,
    '🧩 Yếu tố: ' + (job.elementLinks || []).length,
  ].join(' | ');

  var text =
    '🆕 <b>JOB MỚI [' + escapeHtml_(job.code) + ']</b>\n' +
    '👤 <b>Khách:</b> ' + escapeHtml_(job.clientName) + '\n' +
    '📌 <b>Tiêu đề:</b> ' + escapeHtml_(job.title) + '\n' +
    '🎞 <b>Số lượng:</b> ' + job.videoCount + ' video (' + escapeHtml_(job.aspectRatio || '9:16') + ')' +
    (job.aiTool ? ' • ' + escapeHtml_(job.aiTool) : '') + '\n' +
    '⏰ <b>Ưu tiên:</b> ' + priorityLabel_(job.priority) +
    (job.deadline ? ' | <b>Hạn:</b> ' + escapeHtml_(job.deadline) : '') + '\n' +
    '📂 ' + linkSummary + '\n' +
    (job.requirements
      ? '📝 <b>Yêu cầu:</b> ' + escapeHtml_(job.requirements.slice(0, 320)) + (job.requirements.length > 320 ? '...' : '')
      : '');

  sendTelegramMessage_(s.telegram_bot_token, s.telegram_worker_chat_id, text);
}

function notifyTelegramRevision_(job, rev) {
  var s = getSettingsMap_();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_revision === 'false') return;
  if (!s.telegram_bot_token || !s.telegram_worker_chat_id) return;

  var text =
    '🛠 <b>YÊU CẦU SỬA (Vòng #' + rev.round + ') — [' + escapeHtml_(job.code) + ']</b>\n' +
    '👤 <b>Khách:</b> ' + escapeHtml_(job.clientName) + '\n' +
    '📌 <b>Job:</b> ' + escapeHtml_(job.title) + '\n' +
    '💬 <b>Nội dung cần sửa:</b>\n' + escapeHtml_(rev.note);

  sendTelegramMessage_(s.telegram_bot_token, s.telegram_worker_chat_id, text);
}

function notifyTelegramDelivery_(job, delivery) {
  var s = getSettingsMap_();
  if (s.telegram_enabled !== 'true' || s.telegram_notify_delivery === 'false') return;
  var targetChat = s.telegram_partner_chat_id || '';
  if (!s.telegram_bot_token || !targetChat) return;

  var linksHtml = (delivery.links || [])
    .map(function (l, idx) {
      return '• <a href="' + escapeHtml_(l.url) + '">' + escapeHtml_(l.label || 'Link thành phẩm #' + (idx + 1)) + '</a>';
    })
    .join('\n');

  var text =
    '✅ <b>ĐÃ TRẢ BÀI ' + escapeHtml_(delivery.version) + ' — [' + escapeHtml_(job.code) + ']</b>\n' +
    '👤 <b>Khách:</b> ' + escapeHtml_(job.clientName) + '\n' +
    '📌 <b>Job:</b> ' + escapeHtml_(job.title) + ' (' + job.videoCount + ' video)\n' +
    (delivery.note ? '📝 <b>Ghi chú:</b> ' + escapeHtml_(delivery.note) + '\n' : '') +
    '🔗 <b>Link Drive thành phẩm:</b>\n' + linksHtml + '\n' +
    '👉 Mời vào web xem và bấm <b>Duyệt hoàn thành</b> hoặc <b>Yêu cầu sửa</b>.';

  sendTelegramMessage_(s.telegram_bot_token, targetChat, text);
}

function notifyTelegramApproved_(job) {
  var s = getSettingsMap_();
  if (s.telegram_enabled !== 'true') return;
  if (!s.telegram_bot_token || !s.telegram_worker_chat_id) return;

  var text =
    '🎉 <b>ĐỐI TÁC ĐÃ DUYỆT HOÀN THÀNH [' + escapeHtml_(job.code) + ']</b>\n' +
    '👤 <b>Khách:</b> ' + escapeHtml_(job.clientName) + ' — +' + job.videoCount + ' video vào KPI tháng!\n' +
    '📌 ' + escapeHtml_(job.title);

  sendTelegramMessage_(s.telegram_bot_token, s.telegram_worker_chat_id, text);
}

function handleTestTelegram_(payload) {
  var s = getSettingsMap_();
  var token = payload.telegramBotToken || s.telegram_bot_token;
  var chatId = payload.chatId || payload.telegramWorkerChatId || s.telegram_worker_chat_id;
  if (!token || !chatId) {
    throw new Error('Vui lòng nhập Telegram Bot Token và Chat ID trước khi gửi thử.');
  }
  var res = sendTelegramMessage_(
    token,
    chatId,
    '🚀 <b>AI Video Job Hub</b> kết nối Telegram Bot thành công!\nBạn sẽ nhận được thông báo ngay khi có Job mới hoặc yêu cầu sửa.'
  );
  if (!res.sent) {
    throw new Error('Gửi Telegram thất bại: ' + JSON.stringify(res.response || res.reason));
  }
  return { ok: true, message: 'Đã gửi tin nhắn kiểm tra tới Telegram thành công!' };
}

/* ============================================================================
 * GEMINI AI PROMPT ENHANCER (SERVER-SIDE SO API KEY STAYS PRIVATE)
 * ============================================================================ */

function handleGenerateAiPrompt_(payload) {
  var s = getSettingsMap_();
  var apiKey = String(s.gemini_api_key || '').trim();
  if (!apiKey) {
    throw new Error('Chưa cấu hình Gemini API Key trong mục Cài đặt của Admin.');
  }
  var model = String(payload.model || s.gemini_model || 'gemini-2.5-flash').trim();
  var basePrompt = String(payload.basePrompt || '').trim();
  var presetLabel = String(payload.presetLabel || 'Sản xuất Video AI tổng quát');

  var instruction =
    'Bạn là chuyên gia Prompt Engineer cho Google Antigravity và sản xuất Video AI (Veo, Kling, HeyGen, Edit Short 9:16, B-roll cảnh trám).\n' +
    'Nhiệm vụ: Từ thông tin Job thô bên dưới, hãy viết lại thành MỘT BẢN PROMPT CHUYÊN NGHIỆP, RÕ RÀNG, SẴN SÀNG DÁN THẲNG VÀO ANTIGRAVITY để chạy thực thi ngay.\n' +
    'Yêu cầu cấu trúc đầu ra (bằng tiếng Việt tự nhiên, súc tích, không lan man):\n' +
    '1. Vai trò & Mục tiêu thực thi (gọi rõ skill/phong cách nếu có: ' + presetLabel + ')\n' +
    '2. Hồ sơ phong cách khách hàng & Thông số kỹ thuật bắt buộc\n' +
    '3. Danh sách tài nguyên Google Drive đầu vào (giữ NGUYÊN CHÍNH XÁC 100% mọi đường link Drive video gốc, hình ảnh, cảnh trám B-roll, link mẫu, link yếu tố — tuyệt đối không bịa hay rút gọn link)\n' +
    '4. Phân rã kịch bản / nhịp dựng / điểm chèn cảnh trám & chỉ dẫn tạo cảnh AI (Hook 3s đầu → Thân bài → Điểm nhấn/B-roll → CTA/Kết)\n' +
    '5. Checklist kiểm tra chất lượng đầu ra trước khi xuất file (nếu có ghi chú yêu cầu sửa của đối tác thì đặt lên ưu tiên số 1).\n\n' +
    '--- DỮ LIỆU JOB THÔ ---\n' +
    basePrompt;

  var url =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) +
    ':generateContent?key=' +
    encodeURIComponent(apiKey);

  var resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      contents: [{ parts: [{ text: instruction }] }],
      generationConfig: {
        temperature: 0.55,
        maxOutputTokens: 2048,
      },
    }),
    muteHttpExceptions: true,
  });

  var code = resp.getResponseCode();
  var data = safeParseJson_(resp.getContentText(), {});
  if (code !== 200) {
    var errMsg = (data && data.error && data.error.message) || ('HTTP ' + code);
    throw new Error('Gemini API báo lỗi: ' + errMsg);
  }

  var text =
    data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts[0] &&
    data.candidates[0].content.parts[0].text;

  if (!text) {
    throw new Error('Gemini không trả về nội dung văn bản.');
  }

  return { ok: true, prompt: String(text).trim() };
}
