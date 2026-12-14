import type { HabitatPart } from '../sections/Mars.tsx'

/** Cross-section of the base. The selected part is drawn in full colour. */
export function HabitatDrawing({ part }: { part: HabitatPart }) {
  const on = (id: HabitatPart) => ({ className: 'part', 'data-on': part === id })
  return (
    <div className="habitat" data-part={part}>
      <svg viewBox="0 0 1200 400" aria-hidden="true">
        <path className="ground" d="M-900 152H0C70 146 120 156 190 150C250 96 330 78 520 76C690 78 780 98 842 150C930 156 1010 146 1080 152C1130 154 1170 150 1200 152H2100V420H-900Z" />
        <path className="strata" d="M-900 246H0C160 238 300 330 520 326C760 322 820 250 1200 258H2100M-900 322H0C240 318 420 368 640 362C860 356 1000 320 1200 330H2100" />

        <g {...on('shield')}>
          <path className="fill" d="M190 150C250 96 330 78 520 76C690 78 780 98 842 150L800 168C780 122 700 118 640 116C560 116 520 128 490 166C470 126 420 114 350 116C290 118 250 130 226 168Z" />
          <path d="M-900 152H0C70 146 120 156 190 150C250 96 330 78 520 76C690 78 780 98 842 150C930 156 1010 146 1080 152C1130 154 1170 150 1200 152H2100" />
          <path className="dots" d="M262 122h1M304 102h1M348 98h1M402 94h1M452 98h1M486 110h1M512 92h1M556 96h1M604 98h1M654 98h1M706 106h1M752 124h1M790 142h1M232 142h1M494 136h1" />
        </g>

        <g {...on('living')}>
          <path className="fill" d="M236 286V196C236 144 300 128 354 128C410 128 472 144 472 196V286Z" />
          <path d="M236 286V196C236 144 300 128 354 128C410 128 472 144 472 196V286ZM236 214H472M354 214V286M300 214V286" />
          <path d="M250 240H290M250 264H290M250 240V234M250 264V258M372 262H420M382 262V286M410 262V286M372 180H404V214M384 196H392M430 214V188H456V214M268 188h22v26" />
          <circle cx="336" cy="180" r="6" /><path d="M336 186V202M336 202L329 214M336 202L343 214M336 190L326 196M336 190L346 196" />
          <circle cx="440" cy="250" r="6" /><path d="M440 256V272M440 272L433 286M440 272L447 286M440 260L428 264" />
        </g>

        <g {...on('greenhouse')}>
          <path className="fill" d="M508 286V196C508 144 580 128 644 128C708 128 782 144 782 196V286Z" />
          <path d="M508 286V196C508 144 580 128 644 128C708 128 782 144 782 196V286ZM472 252H508M472 286H508" />
          {[186, 234, 280].map((y) => (
            <g key={y}>
              <path d={`M530 ${y}H760M530 ${y - 34}H760`} />
              <path className="leaves" d={Array.from({ length: 15 }, (_, i) => `M${538 + i * 15.400} ${y}v-${12 + (i * 7) % 11}m0 5l-5-5m5 5l5-5`).join('')} />
            </g>
          ))}
        </g>

        <g {...on('water')}>
          <path className="ice" d="M848 352C880 336 948 334 1000 348C1010 362 960 374 918 374C880 374 850 366 848 352Z" />
          <path d="M782 270H870V286M902 152V96M938 152V96M902 96L920 62L938 96ZM902 124H938M902 152L938 124M902 124L938 152M914 152V346M926 152V346" />
          <path d="M852 206H896V270H852ZM852 224H896M896 240H914" />
          <path d="M906 346L920 360L934 346" />
        </g>

        <g {...on('power')}>
          <path className="fill" d="M1030 210H1110V300H1030Z" />
          <path d="M1030 210H1110V300H1030ZM1046 210V152M1094 210V152M1054 230V284M1070 230V284M1086 230V284M926 320H1070V300" />
          <path d="M1070 152V116M1022 62L1070 116L1118 62M1006 78L1054 116M1134 78L1086 116M1022 62L1006 78M1118 62L1134 78M1046 89L1030 97M1094 89L1110 97" />
        </g>

        <path className="scenery" d="M66 150v-10M92 150v-10M58 140h42l8-14h-30l-6 14M60 150a6 6 0 1 0 12 0a6 6 0 1 0-12 0M86 150a6 6 0 1 0 12 0a6 6 0 1 0-12 0M150 148v-22M150 118a4 4 0 1 0 .1 0M150 134l-8 5M150 134l8 5M150 139l-5 12M150 139l5 12" />
      </svg>
    </div>
  )
}
