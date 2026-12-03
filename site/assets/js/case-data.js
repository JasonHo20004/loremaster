/**
 * Vietnamese rendering of the original "The Aster Quay Ledger" sample pack
 * (packages/database/src/content/fixtures/aster-quay.ts). The pack and its
 * answer are already public in docs/content-policy.md; it is a demo fixture,
 * never a live daily case.
 */
export const DEMO_CASE = Object.freeze({
  answerId: 'mira-vale',
  briefing:
    'Một cuốn sổ thủy triều thay thế xuất hiện trong kho lưu trữ của bến cảng sau một đêm. Giờ trong sổ được viết ngược, kiểu ghi do người lưu trữ thủy triều nghĩ ra để phân biệt dự báo với quan sát. Ai đã chuẩn bị cuốn sổ thay thế?',
  suspects: Object.freeze([
    Object.freeze({
      id: 'mira-vale',
      name: 'Mira Vale',
      role: 'Người lưu trữ thủy triều, người nghĩ ra kiểu ghi giờ đảo ngược',
      sigil: 'tide',
    }),
    Object.freeze({
      id: 'oren-pell',
      name: 'Oren Pell',
      role: 'Người giữ chuông, ghi giờ bằng chữ số thông thường',
      sigil: 'bell',
    }),
    Object.freeze({
      id: 'tessa-reed',
      name: 'Tessa Reed',
      role: 'Thợ thủy tinh, đóng dấu sản phẩm bằng con dấu ba chấm',
      sigil: 'stamp',
    }),
    Object.freeze({
      id: 'ivo-senn',
      name: 'Ivo Senn',
      role: 'Người đưa thư, ghi các chuyến giao bằng nút thắt đánh số',
      sigil: 'knot',
    }),
  ]),
  evidence: Object.freeze([
    Object.freeze({
      text: 'Những ký hiệu giờ bất thường cho thấy dấu tay người viết, không phải một chiếc đồng hồ hỏng.',
      explanation:
        'Danh mục vai trò công khai và phần hồ sơ đã chỉ ra kiểu ghi riêng của Mira. Bằng chứng I hướng sự chú ý vào manh mối đó.',
    }),
    Object.freeze({
      text: 'Người giữ chuông dùng chữ số thông thường, còn người đưa thư dùng nút thắt.',
      explanation: 'Bằng chứng II loại trừ hai khả năng.',
    }),
    Object.freeze({
      text: 'Cuốn sổ thay thế dùng đúng kiểu ghi dự báo của người lưu trữ thủy triều.',
      explanation: 'Bằng chứng III xác định vai trò.',
    }),
    Object.freeze({
      text: 'Sổ nhân sự của kho lưu trữ ghi tên người lưu trữ thủy triều là Mira Vale.',
      explanation: 'Bằng chứng IV nối vai trò với tên người.',
    }),
  ]),
})

/** Drawn from each suspect's public role, so the sigils double as clues. */
export const SIGILS = Object.freeze({
  tide: '<path d="M7 9h18l-9 8Z"/><path d="M7 25h18l-9-8"/><path d="M4 29c3-2 5-2 8 0s5 2 8 0 5-2 8 0"/>',
  bell: '<path d="M10 22c0-7 2-12 6-12s6 5 6 12l2 3H8Z"/><path d="M16 6v4M14 28h4"/>',
  stamp:
    '<circle cx="11" cy="14" r="2.4"/><circle cx="21" cy="14" r="2.4"/><circle cx="16" cy="22" r="2.4"/><circle cx="16" cy="17" r="11"/>',
  knot: '<path d="M5 8c6 0 6 6 11 6s5-6 11-6"/><path d="M5 24c6 0 6-6 11-6s5 6 11 6"/><circle cx="16" cy="16" r="2.6"/>',
})

export const ROMAN = Object.freeze(['I', 'II', 'III', 'IV'])
