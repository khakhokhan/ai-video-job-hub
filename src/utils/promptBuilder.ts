import { ClientProfile, Job, LinkItem, PromptPreset, PromptPresetId } from '../types';

export const PROMPT_PRESETS: PromptPreset[] = [
  {
    id: 'kimmy_editorial',
    label: 'Chị Kim (Kimmy Bùi) — Editorial Sand & /video-skill-studio',
    badge: 'Chuẩn Chị Kim',
    description: 'Bảng màu cát #D4A84F / kem #EFE5CC, thẻ Editorial 3-5s, sub Grandlux y 0.62↔0.91, kho SFX sang trọng.',
    skillHint:
      'Đọc và tuân thủ tuyệt đối /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2B & Mục 5 — Chị Kimmy Bùi) kết hợp skill /video-skill-studio hoặc /edit-video-cao-cap',
    directive:
      'ÁP DỤNG ĐÚNG QUY CHUẨN CHỊ KIM (KIMMY BÙI):\n' +
      '1. Thông số chuẩn: 1080x1920 @ 30fps (H.264/AAC 48kHz), âm lượng -14.0 đến -15.5 LUFS, True Peak -1.0 đến -1.5 dBFS, LRA 1.7–3.8 LU.\n' +
      '2. Bảng màu & thẩm mỹ: Tông cát ấm (#D4A84F / #C9A65C), nền kem giấy (#EFE5CC), chữ nâu đen (#2B2118) — hoặc Obsidian & Champagne Gold / Vogue Ivory khi dựng motion graphics trong /video-skill-studio.\n' +
      '3. Nhịp thẻ Editorial & Cảnh trám: Mỗi thẻ chỉ 3–5 giây (1 ý nhỏ = 1 thẻ), nối 2–3 thẻ bằng Push/Slide ngang (0.35s) hoặc Cross-Dissolve (0.35s). Hook Box nền cát nghiêng -2° góc trên trái không che mặt; Panel trượt từ phải ~60% khung hình kèm ảnh/tranh AI màu nước khung Polaroid đứng vững, nửa dưới hiện infographic trồi nhẹ sau 0.15s. Chèn mượt các clip trong Link Cảnh trám (B-roll) giữa các đoạn talking-head.\n' +
      '4. Sub động siêu ngắn (3–5 từ/nhịp, khớp 100% word-level timestamps): Talking-head đặt ở vùng ngực (y ~ 0.62, font Grandlux thanh lịch); khi thẻ Editorial trượt vào tự động trượt mượt xuống đáy (y ~ 0.91).\n' +
      '5. Kho SFX thật trên máy (/Users/khakhokhan/Documents/tài nguyên edit/, trộn êm -22 đến -18 dB, lowpass ấm): Paper Slide 03.wav, paper flip.mp3, Ease_01.mp3, Shutter Click, pop.mp3, Multimedia Chime 35 + ambient nền dịu -28 dB (Beautiful_Meditative_Ambient.wav).',
  },
  {
    id: 'mai_fitness',
    label: 'Chị Mai (BIMAT Fitness) — Workout / Talking-Head',
    badge: 'Chuẩn Chị Mai',
    description: 'Hook 3s chữ vàng phóng to 1.4x, 2 chế độ: Workout sạch form + chỉ góc / Talking-head sub giữa ngực.',
    skillHint:
      'Đọc và tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 4 — Nguyễn Mai BIMAT Fitness)',
    directive:
      'ÁP DỤNG ĐÚNG QUY CHUẨN CHỊ MAI (NGUYỄN MAI — BIMAT FITNESS):\n' +
      '1. Thông số chuẩn: 1080x1920 @ 30fps, âm lượng ~ -14.1 LUFS.\n' +
      '2. Hook 3 giây đầu: Chữ đậm Montserrat Black / Be Vietnam Pro Black đặt giữa khung (60–68% chiều cao), 2 dòng đầu trắng + dòng từ khóa cuối vàng tươi phóng to ~1.4x, bóng đổ đen gọn.\n' +
      '3. Chọn đúng chế độ theo nội dung video gốc:\n' +
      '   - Nếu là Workout Tutorial (hướng dẫn tập): Giữ toàn thân sạch KHÔNG chèn sub che dáng tập; vào điểm kỹ thuật chèn text kỹ thuật màu vàng viền đen vùng trên + đồ họa chỉ form (vạch/mũi tên đỏ đo góc lưng/gối, icon tay chỉ nhóm cơ, badge ✓/✗), chuyển góc bán thân ↔ toàn thân.\n' +
      '   - Nếu là Talking-head chia sẻ kiến thức: Sub in hoa condensed giữa ngực (58–62% chiều cao) trắng viền đen, từ khóa tô vàng phóng to nhẹ + jump-zoom + chèn Link Cảnh trám (B-roll) tập luyện full 9:16.',
  },
  {
    id: 'thanh_storytelling',
    label: 'Chị Thanh — Storytelling Motion & Chữ 3D Sau Đầu',
    badge: 'Chuẩn Chị Thanh',
    description: 'Chapter Pill góc trái, Sub Karaoke, Polaroid nghiêng né mặt, chữ 3D sau đầu, Quote kính mờ.',
    skillHint:
      'Đọc và tuân thủ /Users/khakhokhan/Documents/antigravity/client_style_guide.md (Mục 2A — Storytelling Motion & AI Graphics)',
    directive:
      'ÁP DỤNG ĐÚNG QUY CHUẨN PHONG CÁCH A (STORYTELLING MOTION — CHỊ THANH):\n' +
      '1. Chapter Pill góc trên trái: hộp bo tròn nền đen bán trong suốt rgba(0,0,0,0.65), số chương màu vàng + tên chương chữ trắng.\n' +
      '2. Phụ đề Karaoke vùng 78–82% chiều cao (Be Vietnam Pro / Montserrat ExtraBold): chữ thường trắng viền đen, từ đang nói vàng ấm viền nâu đậm, từ khóa nhấn vàng kem viền đỏ đô/nâu đậm.\n' +
      '3. Đồ họa đặc trưng: Khung ảnh Polaroid nghiêng có chú thích tay bay vào né mặt, tách nền chèn chữ 3D chìm sau đầu ở 1–2 câu đắt nhất, vector motion đường nét đứt, sticky note / tag pastel, chèn mượt Link Cảnh trám (B-roll) và chốt bằng thẻ Quote kính mờ (Glassmorphism).',
  },
  {
    id: 'general_ai',
    label: 'Sản xuất Video AI tổng quát',
    badge: 'Đa năng',
    description: 'Gom đủ dữ liệu, khớp mẫu tham khảo, lồng cảnh trám B-roll & yếu tố thương hiệu.',
    skillHint: 'Chế độ tự động điều phối quy trình dựng Video AI trong Antigravity',
    directive:
      'Hãy đọc kỹ yêu cầu, phân tích link mẫu tham khảo và hồ sơ phong cách khách hàng. Sau đó lên phương án dựng/tạo cảnh chi tiết, sắp xếp điểm chèn link cảnh trám (B-roll) mượt theo lời nói, giữ nhân vật & tông màu đồng nhất rồi thực thi xuất bản thành phẩm chuẩn tỉ lệ yêu cầu.',
  },
  {
    id: 'short_doc',
    label: 'Dựng Short Dọc 9:16 (TikTok / Reels)',
    badge: '/bo-short-doc',
    description: 'Tối ưu nhịp nhanh, hook 3 giây đầu, âm thanh -14 LUFS, zoom/cảnh trám mượt.',
    skillHint: 'Áp dụng quy trình /bo-short-doc + chèn cảnh trám từ Drive',
    directive:
      'Thực hiện dựng short dọc chuẩn 9:16 (1080x1920): mở đầu hook mạnh trong 1-3 giây đầu, làm sạch tiếng & chuẩn -14 LUFS, chỉnh màu đồng bộ theo hồ sơ khách hàng, tự động chèn các cảnh trám (B-roll) vào những đoạn minh họa để giữ chân người xem, thêm chữ nhấn gọn không che mặt và soát QC trước khi xuất.',
  },
  {
    id: 'toan_dien',
    label: 'Edit Toàn Diện A–Z + Cảnh Trám',
    badge: '/edit-video-toan-dien',
    description: 'Cắt đoạn thừa, zoom xen kẽ, chèn footage cảnh trám khớp lời + phủ chữ nhấn.',
    skillHint: 'Áp dụng quy trình /edit-video-toan-dien có chèn B-roll cảnh trám',
    directive:
      'Chạy 2 giai đoạn: (A) Cắt sạch đoạn thừa/nói vấp/khoảng lặng > 0.6s, căn nhân vật vào giữa khung, chèn các clip cảnh trám (B-roll) toàn màn hình đúng chỗ khớp lời nói và nhịp cắt của link mẫu; (B) Phủ tiêu đề hook, phụ đề karaoke rõ nét, chữ nhấn & SFX gọn gàng.',
  },
  {
    id: 'editorial',
    label: 'Phủ Chữ Sang Trọng Kiểu Editorial',
    badge: '/edit-video-cao-cap',
    description: 'Tạp chí cao cấp, chữ serif tối giản, đẹp da trung tính, không rối mắt.',
    skillHint: 'Áp dụng phong cách /edit-video-cao-cap (Editorial Luxury)',
    directive:
      'Dựng theo phong cách tạp chí sang trọng: màu trung tính sạch, mịn sáng da tự nhiên (không ngả vàng), chỉ nhấn chữ khóa quan trọng theo cụm gọn dễ đọc (tuyệt đối tránh đè mặt), kết hợp cảnh trám (B-roll) mượt mà và SFX rất nhẹ tinh tế.',
  },
  {
    id: 'motion_ai',
    label: 'Motion Graphics / Video Giải Thích AI',
    badge: '/bo-giai-thich',
    description: 'Chuyển yêu cầu thành motion graphics / visual hiện đại khớp voice & yếu tố.',
    skillHint: 'Áp dụng nhóm skill /bo-giai-thich hoặc /tao-video-motion-graphics',
    directive:
      'Xây dựng kịch bản hình ảnh từng cảnh theo nhịp 2-3 giây/chuyển động, tích hợp hình ảnh nguyên liệu, cảnh trám minh họa và bộ yếu tố thương hiệu (logo/nhạc/icon) đúng bảng màu của khách hàng, đảm bảo chuyển cảnh liền mạch và dễ hiểu.',
  },
  {
    id: 'ai_scene_gen',
    label: 'Viết Prompt Tạo Cảnh AI (Veo / Kling / Sora)',
    badge: 'AI Video Gen',
    description: 'Tách thành chuỗi prompt tạo video AI nhất quán nhân vật & chuyển động camera.',
    skillHint: 'Áp dụng quy trình /video-ai-sinh-noi-dung cho Veo 3 / Kling / Sora / HeyGen',
    directive:
      'Từ hình ảnh nhân vật/sản phẩm gốc và link mẫu, hãy tách thành bảng phân cảnh chi tiết (Scene 1 → Hết). Mỗi cảnh viết đầy đủ: (1) Khối mô tả nhân vật & bối cảnh cố định để giữ nhất quán 100%, (2) Prompt tiếng Anh tối ưu cho công cụ AI đã chọn (góc máy, ánh sáng, chuyển động mượt, tránh biến dạng), (3) Điểm ghép cảnh trám B-roll & lời thoại/phụ đề đi kèm.',
  },
  {
    id: 'revision_fix',
    label: 'Chế độ Sửa Bài Theo Feedback Đối Tác',
    badge: 'Revision',
    description: 'Đẩy yêu cầu sửa của đối tác lên ưu tiên số 1, giữ nguyên phần đã đạt.',
    skillHint: 'Xử lý vòng sửa (Revision) nhanh & chính xác theo góp ý đối tác',
    directive:
      'ƯU TIÊN SỐ 1: Chỉ tập trung khắc phục triệt để từng gạch đầu dòng trong mục Yêu cầu chỉnh sửa của đối tác bên dưới. Giữ nguyên bố cục, chất lượng và các đoạn đã đạt từ bản nộp trước đó, kiểm tra kỹ không phát sinh lỗi phụ đề/âm thanh mới rồi xuất bản phiên bản kế tiếp.',
  },
];

export const DEFAULT_CUSTOM_TEMPLATE = `{{preset_skill}}

=== THÔNG TIN JOB ===
• Mã Job: {{ma_job}} | Khách hàng: {{khach_hang}}
• Tiêu đề: {{tieu_de}}
• Số lượng cần làm: {{so_luong}} video | Khung hình: {{khung_hinh}} | Thời lượng: {{thoi_luong}}
• Công cụ / Phong cách AI: {{cong_cu_ai}}
• Mức ưu tiên & Deadline: {{uu_tien}} — {{deadline}}

{{ghi_chu_sua}}=== HỒ SƠ PHONG CÁCH KHÁCH HÀNG ({{khach_hang}}) ===
{{ho_so_khach}}

=== YÊU CẦU CHI TIẾT TỪ ĐỐI TÁC ===
{{yeu_cau}}

=== TÀI NGUYÊN GOOGLE DRIVE ĐẦU VÀO ===
1. Link Video gốc:
{{link_video}}

2. Link Hình ảnh:
{{link_hinh_anh}}

3. Link Cảnh trám (B-roll / Cutaway):
{{link_canh_tram}}

4. Link Mẫu cần thực hiện theo (Reference):
{{link_mau}}

5. Link Yếu tố (Logo / Nhạc / Voice / Assets):
{{link_yeu_to}}

=== CHỈ DẪN THỰC THI CHO ANTIGRAVITY ===
{{chi_dan_preset}}
- Lưu ý: Tận dụng tối đa các clip trong mục "Link Cảnh trám (B-roll)" để chèn xen kẽ làm video sinh động, tránh cảm giác cứng hoặc lặp khung hình.
- Trước khi bàn giao, tự kiểm tra QC: đúng khung hình {{khung_hinh}}, không lỗi font tiếng Việt, không che mặt nhân vật, âm thanh sạch rõ nét.`;

function formatLinkList(links: LinkItem[], emptyFallback = '   (Không đính kèm)'): string {
  if (!links || links.length === 0) return emptyFallback;
  return links
    .map((item, i) => {
      const label = item.label?.trim() ? `[${item.label.trim()}] ` : `[Link ${i + 1}] `;
      return `   - ${label}${item.url}`;
    })
    .join('\n');
}

function formatPriorityText(priority: Job['priority']): string {
  if (priority === 'urgent') return 'HỎA TỐC (Làm ngay)';
  if (priority === 'high') return 'GẤP (Ưu tiên cao)';
  return 'Bình thường';
}

function formatClientProfile(client?: ClientProfile): string {
  if (!client) return '- Chưa có hồ sơ phong cách riêng cho khách hàng này.';
  const lines: string[] = [];
  if (client.styleNotes) lines.push(`- Phong cách / Gu dựng: ${client.styleNotes}`);
  if (client.voiceStyle) lines.push(`- Giọng đọc / Tông màu: ${client.voiceStyle}`);
  if (client.defaultDriveFolder) lines.push(`- Thư mục Drive mặc định của khách: ${client.defaultDriveFolder}`);
  if (client.internalNotes) lines.push(`- Lưu ý nội bộ riêng: ${client.internalNotes}`);
  return lines.length > 0 ? lines.join('\n') : '- Dùng phong cách sạch sẽ, hiện đại, chuẩn thương hiệu.';
}

function formatRevisionsBlock(job: Job): string {
  if (!job.revisions || job.revisions.length === 0) return '';
  const items = job.revisions
    .map((r) => `• Vòng sửa #${r.round}: ${r.note}`)
    .join('\n');
  const lastDelivery = job.deliveries?.[job.deliveries.length - 1];
  const prevLink = lastDelivery?.links?.[0]?.url
    ? `\n• Bản nộp trước (${lastDelivery.version}): ${lastDelivery.links[0].url}`
    : '';
  return `⚠️ === YÊU CẦU CHỈNH SỬA TỪ ĐỐI TÁC (ƯU TIÊN SỐ 1) ===\n${items}${prevLink}\n\n`;
}

export function buildAntigravityPrompt(
  job: Job,
  client: ClientProfile | undefined,
  presetId: PromptPresetId,
  customTemplate?: string
): string {
  const preset = PROMPT_PRESETS.find((p) => p.id === presetId) || PROMPT_PRESETS[0];
  const template = customTemplate?.trim() ? customTemplate : DEFAULT_CUSTOM_TEMPLATE;

  const replacements: Record<string, string> = {
    '{{preset_skill}}': `[CHẾ ĐỘ THỰC THI ANTIGRAVITY: ${preset.label} (${preset.badge})]\n${preset.skillHint}`,
    '{{ma_job}}': job.code,
    '{{khach_hang}}': job.clientName || 'Khách hàng',
    '{{tieu_de}}': job.title,
    '{{so_luong}}': String(job.videoCount || 1),
    '{{khung_hinh}}': job.aspectRatio || '9:16',
    '{{thoi_luong}}': job.duration || 'Theo nội dung / link mẫu',
    '{{cong_cu_ai}}': job.aiTool || 'Tự chọn công cụ phù hợp nhất',
    '{{uu_tien}}': formatPriorityText(job.priority),
    '{{deadline}}': job.deadline || 'Chưa đặt hạn cứng',
    '{{ho_so_khach}}': formatClientProfile(client),
    '{{yeu_cau}}': job.requirements || '(Đối tác chưa ghi thêm mô tả — thực hiện sát theo Link Mẫu và tài nguyên Drive đính kèm)',
    '{{link_video}}': formatLinkList(job.videoLinks),
    '{{link_hinh_anh}}': formatLinkList(job.imageLinks),
    '{{link_canh_tram}}': formatLinkList(job.brollLinks),
    '{{link_mau}}': formatLinkList(job.referenceLinks),
    '{{link_yeu_to}}': formatLinkList(job.elementLinks),
    '{{ghi_chu_sua}}': formatRevisionsBlock(job),
    '{{chi_dan_preset}}': preset.directive,
  };

  let output = template;
  for (const [token, value] of Object.entries(replacements)) {
    output = output.split(token).join(value);
  }
  return output.trim();
}
