// Province boundaries: Free-GIS-Data by nguyenduy1133 — https://github.com/nguyenduy1133/Free-GIS-Data (simplified by scripts/build-vn-map.mjs).
'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { fitViewBox, project, ringsToPath, unproject } from '../lib/geo';
import type { TripStatus } from '../lib/types';
import { VN_MAP } from '../lib/vnMap';

export interface VnMapPin {
  lat: number;
  lng: number;
  label: string;
  title: string;
}

export interface VnMapProps {
  statuses?: Record<string, TripStatus>;
  /** Provinces to make stand out; when given (even empty), every other province is dimmed. */
  highlight?: string[];
  pins?: VnMapPin[];
  focus?: 'country' | 'pins';
  onProvinceHover?: (code: string | null, at: { x: number; y: number } | null) => void;
  onProvinceClick?: (code: string) => void;
  onMapClick?: (lat: number, lng: number) => void;
  /** Explicit SVG viewBox (e.g. zoomed to a province); overrides `focus`. */
  viewBox?: string;
  /** Fill the wrapper's height and width (the wrapper must have a definite height). */
  fit?: boolean;
  className?: string;
}

// Path strings are computed once per module load.
const PATHS = VN_MAP.provinces.map((p) => ({
  code: p.code,
  name: p.name,
  d: ringsToPath(p.rings),
}));

const FILL: Record<string, string> = {
  done: 'fill-chart-4',
  planned: 'fill-chart-3',
};

export function VnMap({
  statuses = {},
  highlight,
  pins = [],
  focus = 'country',
  onProvinceHover,
  onProvinceClick,
  onMapClick,
  viewBox: viewBoxOverride,
  fit = false,
  className,
}: VnMapProps) {
  const [active, setActive] = useState<string | null>(null);
  const points = useMemo(() => pins.map((p) => project(VN_MAP.projection, p.lat, p.lng)), [pins]);
  const viewBox =
    viewBoxOverride ??
    (focus === 'pins' && points.length ? fitViewBox(points, 70, 180) : VN_MAP.viewBox);
  const vbW = Number(viewBox.split(' ')[2]);
  const u = vbW / 1000; // SVG units per "design pixel" (labels)
  const svgRef = useRef<SVGSVGElement>(null);
  const [px, setPx] = useState(u); // SVG units per screen pixel, so pins keep a fixed on-screen size
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const a = svg.getScreenCTM()?.a;
      if (a) setPx(1 / a);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [viewBox]);
  const lifted = PATHS.find((p) => p.code === active);
  // Display-only maps (no click handler) must not pose as buttons.
  const interactive = Boolean(onProvinceClick || onMapClick);

  const fill = (code: string) => FILL[statuses[code]] ?? 'fill-secondary-background';

  const enter = (code: string, e: MouseEvent) => {
    setActive(code);
    onProvinceHover?.(code, { x: e.clientX, y: e.clientY });
  };
  const leave = () => {
    setActive(null);
    onProvinceHover?.(null, null);
  };
  const key = (code: string, e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onProvinceClick?.(code);
    }
  };

  const clickMap = (e: MouseEvent<SVGSVGElement>) => {
    if (!onMapClick) return;
    const svg = e.currentTarget;
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const [lat, lng] = unproject(VN_MAP.projection, pt.x, pt.y);
    onMapClick(lat, lng);
  };

  return (
    <div className={className}>
      <svg
        ref={svgRef}
        viewBox={viewBox}
        className={
          fit
            ? 'size-full'
            : focus === 'pins'
              ? 'mx-auto h-auto max-h-[60vh] w-full'
              : 'h-auto w-full'
        }
        role={interactive ? 'group' : 'img'}
        aria-label="Bản đồ Việt Nam"
        onClick={clickMap}
      >
        {/* highlighted last so neighbours' strokes don't cover theirs */}
        {[
          ...PATHS.filter((p) => !highlight?.includes(p.code)),
          ...PATHS.filter((p) => highlight?.includes(p.code)),
        ].map((p) => (
          <path
            key={p.code}
            d={p.d}
            className={`${fill(p.code)} stroke-border outline-none ${interactive ? 'cursor-pointer' : ''} ${highlight && !highlight.includes(p.code) ? 'opacity-40' : ''}`}
            strokeWidth={highlight?.includes(p.code) ? 2 : 1}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            {...(interactive && {
              role: 'button',
              tabIndex: 0,
              'aria-label': p.name,
              onMouseEnter: (e: MouseEvent) => enter(p.code, e),
              onMouseMove: (e: MouseEvent) =>
                onProvinceHover?.(p.code, { x: e.clientX, y: e.clientY }),
              onMouseLeave: leave,
              onFocus: () => setActive(p.code),
              onBlur: () => setActive(null),
              onClick: (e: MouseEvent) => {
                if (!onProvinceClick) return; // falls through to onMapClick (SpotCreator zoom-then-pin)
                e.stopPropagation(); // one click, one handler
                onProvinceClick(p.code);
              },
              onKeyDown: (e: KeyboardEvent) => key(p.code, e),
            })}
          />
        ))}
        {VN_MAP.labels.map((l) => (
          <text
            key={l.text}
            x={l.x}
            y={l.y}
            className="fill-foreground pointer-events-none"
            fontSize={11 + 5 * u}
            fontStyle="italic"
          >
            {l.text}
          </text>
        ))}
        {lifted && (
          <path
            d={lifted.d}
            className={`${fill(lifted.code)} stroke-border pointer-events-none`}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            style={{
              transform: 'translate(-1px, -2px)',
              filter: 'drop-shadow(3px 4px 0 var(--border))',
            }}
          />
        )}
        {points.length > 1 && (
          <polyline
            points={points.map((p) => p.join(',')).join(' ')}
            className="stroke-foreground pointer-events-none fill-none"
            strokeWidth={2 * px}
            strokeDasharray={`${6 * px} ${4 * px}`}
          />
        )}
        {pins.map((p, i) => {
          const [x, y] = points[i];
          return (
            <g key={i} className="pointer-events-none">
              <title>{p.title}</title>
              <circle
                cx={x}
                cy={y}
                r={11 * px}
                className="fill-main stroke-border"
                strokeWidth={2 * px}
              />
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={12 * px}
                fontWeight={700}
                className="fill-main-foreground"
              >
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
