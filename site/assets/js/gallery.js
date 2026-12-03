/* global window, Image */
const SHOTS = Object.freeze({
  start: {
    alt: 'Màn hình mở đầu: hồ sơ niêm phong với nút Start investigation.',
    caption:
      'Trước khi bấm bắt đầu, game chỉ cho xem hồ sơ đang niêm phong. Tải trang hay refresh không làm đồng hồ chạy.',
    phone: 'mobile-active',
  },
  active: {
    alt: 'Màn hình đang điều tra: bộ đếm bằng chứng 2 trên 4, phần hồ sơ, bằng chứng đã mở và các lần đoán sai.',
    caption:
      'Đang điều tra ở bằng chứng II với hai lần đoán sai. Bằng chứng chưa mở không hề có trong phản hồi của API, nên không thể soi từ trình duyệt.',
    phone: 'mobile-active',
  },
  solved: {
    alt: 'Màn hình kết quả: con dấu Case solved và đáp án Mira Vale.',
    caption:
      'Khi lượt chơi kết thúc, hồ sơ mở niêm phong: đáp án, toàn bộ bằng chứng kèm lời giải và nguồn tham chiếu.',
    phone: 'mobile-solved',
  },
  profile: {
    alt: 'Màn hình hồ sơ người chơi: chuỗi 6 ngày, 14 vụ đã giải, độ chính xác 82 phần trăm.',
    caption:
      'Hồ sơ người chơi: chuỗi ngày hiện tại và dài nhất, số vụ đã giải, độ chính xác và độ am hiểu từng vùng đất.',
    phone: 'mobile-active',
  },
  ledger: {
    alt: 'Bảng xếp hạng ngày với bảy điều tra viên, hạng nhất là Archive Finch.',
    caption:
      'Bảng xếp hạng ngày dùng bút danh do server tạo, xếp theo tầng giải được, số lần sai rồi thời gian.',
    phone: 'mobile-active',
  },
})

const SWAP_MS = 220

const shotSrc = (name) => `assets/shots/${name}.webp`

/** Accessible tabs (WAI-ARIA pattern) that cross-fade real screenshots. */
export function mountGallery(root) {
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'))
  const stage = root.querySelector('.gallery-stage')
  const image = root.querySelector('[data-shot-img]')
  const phone = root.querySelector('[data-phone-img]')
  const caption = root.querySelector('[data-shot-caption]')
  let swapTimer = 0
  let swapToken = 0

  function select(tab, { focus = false } = {}) {
    const name = tab.getAttribute('data-shot')
    const shot = SHOTS[name]
    if (!shot || tab.getAttribute('aria-selected') === 'true') {
      if (focus) tab.focus()
      return
    }
    tabs.forEach((other) => {
      const isSelected = other === tab
      other.setAttribute('aria-selected', String(isSelected))
      other.tabIndex = isSelected ? 0 : -1
    })
    stage.setAttribute('aria-labelledby', tab.id)
    if (focus) tab.focus()

    window.clearTimeout(swapTimer)
    stage.classList.add('is-swapping')
    const token = ++swapToken
    swapTimer = window.setTimeout(async () => {
      image.src = shotSrc(name)
      image.alt = shot.alt
      phone.src = shotSrc(shot.phone)
      caption.textContent = shot.caption
      try {
        await Promise.all([image.decode(), phone.decode()])
      } catch {
        // A failed decode still shows the browser's broken-image state.
      }
      // A newer selection owns the fade; let it finish its own swap.
      if (token === swapToken) stage.classList.remove('is-swapping')
    }, SWAP_MS)
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab))
    tab.addEventListener('keydown', (event) => {
      const last = tabs.length - 1
      const next = {
        ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last,
      }[event.key]
      if (next === undefined) return
      event.preventDefault()
      select(tabs[next], { focus: true })
    })
  })

  // Warm the cache once the page is idle so tab switches feel instant.
  const warm = () => {
    const names = new Set([...Object.keys(SHOTS), 'mobile-solved'])
    names.forEach((name) => {
      const img = new Image()
      img.src = shotSrc(name)
    })
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm)
  else window.setTimeout(warm, 1500)
}
