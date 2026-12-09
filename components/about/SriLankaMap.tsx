import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";

/**
 * Simplified Sri Lanka coastline. Plotted from longitude/latitude with
 * x = (lon − 79.6) × 100 and y = (9.9 − lat) × 100, so the viewBox is 230 × 400.
 */
const VIEW_W = 230;
const VIEW_H = 400;

const COASTLINE = [
  [63, 7], // Point Pedro
  [85, 20],
  [122, 63], // Mullaitivu
  [145, 105],
  [163, 133], // Trincomalee
  [175, 155],
  [195, 195],
  [210, 218], // Batticaloa
  [222, 265],
  [225, 302], // Pottuvil
  [210, 340],
  [180, 365],
  [152, 378], // Hambantota
  [99, 398], // Dondra Head
  [62, 387], // Galle
  [39, 348],
  [25, 297], // Colombo
  [23, 269],
  [19, 232],
  [23, 187],
  [12, 167], // Kalpitiya
  [28, 135],
  [30, 92],
  [15, 82], // Mannar island
  [32, 85],
  [45, 65],
  [35, 28],
  [41, 24], // Jaffna
  [45, 12],
] as const;

const COAST_PATH = `M${COASTLINE.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;

const CITIES = [
  { name: "jaffna", x: 41, y: 24 },
  { name: "kandy", x: 104, y: 261 },
  { name: "colombo", x: 25, y: 297 },
  { name: "galle", x: 62, y: 387 },
] as const;

/**
 * White Sri Lanka outline with city pins. Labels show on desk only; on phones the
 * map is a faint backdrop. Size and position come from `className`.
 */
export async function SriLankaMap({ className }: { className?: string }) {
  const t = (await getMessages()).about;
  return (
    <figure
      role="img"
      aria-label={fill(t.mapLabel, { cities: CITIES.map((c) => t.cities[c.name]).join(", ") })}
      className={`pointer-events-none aspect-230/400 ${className ?? ""}`}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        <path
          d={COAST_PATH}
          className="fill-map-fill stroke-map-stroke"
          strokeWidth={2}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <ul aria-hidden="true">
        {CITIES.map((city) => (
          <li
            key={city.name}
            className="absolute"
            style={{ left: `${(city.x / VIEW_W) * 100}%`, top: `${(city.y / VIEW_H) * 100}%` }}
          >
            <span className="absolute size-(--map-pin) -translate-1/2 rounded-full bg-amber outline-4 outline-amber/35" />
            <span className="absolute left-4 top-0 hidden -translate-y-1/2 whitespace-nowrap text-base font-semibold text-on-dark desk:block">
              {t.cities[city.name]}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
