/**
 * Original demo case written for the portfolio page, set in the project's own
 * Aster Quay world. It is page content only, never a live daily case, and is
 * not imported into the server content packs.
 */
export const DEMO_CASE = Object.freeze({
  answerId: 'tessa-reed',
  briefing:
    'Đêm qua, ngọn hải đăng ở bến Aster Quay tắt đúng nửa tiếng và một tàu buôn suýt mắc cạn. Sáng ra, cửa phòng đèn vẫn khóa, chìa khóa duy nhất vẫn treo trên móc. Ai đã tắt ngọn hải đăng?',
  suspects: Object.freeze([
    Object.freeze({
      id: 'mira-vale',
      name: 'Mira Vale',
      role: 'Người gác hải đăng, giữ chìa khóa duy nhất của phòng đèn',
      sigil: 'key',
    }),
    Object.freeze({
      id: 'oren-pell',
      name: 'Oren Pell',
      role: 'Người kéo chuông ở bến, nổi tiếng sợ độ cao',
      sigil: 'bell',
    }),
    Object.freeze({
      id: 'tessa-reed',
      name: 'Tessa Reed',
      role: 'Thợ thủy tinh, tuần trước vừa thay kính cho ngọn đèn',
      sigil: 'stamp',
    }),
    Object.freeze({
      id: 'ivo-senn',
      name: 'Ivo Senn',
      role: 'Người đưa thư, hay đi giao hàng vào ban đêm',
      sigil: 'letter',
    }),
  ]),
  evidence: Object.freeze([
    Object.freeze({
      text: 'Lớp sáp niêm phong trên ổ khóa phòng đèn vẫn còn nguyên từ tối hôm trước. Không ai đi qua cửa.',
      explanation:
        'Không ai mở cửa, nên chiếc chìa khóa của Mira không phải lối vào. Người gác đèn không còn là nghi phạm rõ nhất.',
    }),
    Object.freeze({
      text: 'Oren chưa bao giờ leo quá tầng hai của tháp. Ivo ngồi ở quán trọ suốt đêm, chủ quán làm chứng.',
      explanation:
        'Loại hai người: một người không thể lên tới phòng đèn, người kia có chứng cứ ngoại phạm.',
    }),
    Object.freeze({
      text: 'Một tấm kính quanh bóng đèn bị lỏng ốc, mở được từ ban công bên ngoài.',
      explanation:
        'Có một lối vào khác ngoài cánh cửa: từ ban công, qua tấm kính bị lỏng.',
    }),
    Object.freeze({
      text: 'Trên khung tấm kính đó có một dấu ba chấm nhỏ, con dấu riêng của người đã lắp nó.',
      explanation:
        'Dấu ba chấm là con dấu của Tessa. Chính cô lắp tấm kính tuần trước và biết cách mở nó từ bên ngoài.',
    }),
  ]),
})

/** Drawn from each suspect's public role, so the sigils double as clues. */
export const SIGILS = Object.freeze({
  key: '<circle cx="11" cy="11" r="5.5"/><path d="M15 15 27 27M22 22l3-3M25 25l2.5-2.5"/>',
  bell: '<path d="M10 22c0-7 2-12 6-12s6 5 6 12l2 3H8Z"/><path d="M16 6v4M14 28h4"/>',
  stamp:
    '<circle cx="11" cy="14" r="2.4"/><circle cx="21" cy="14" r="2.4"/><circle cx="16" cy="22" r="2.4"/><circle cx="16" cy="17" r="11"/>',
  letter:
    '<rect x="4" y="8" width="24" height="17" rx="1.5"/><path d="m4.5 9 11.5 9 11.5-9"/>',
})

export const ROMAN = Object.freeze(['I', 'II', 'III', 'IV'])
