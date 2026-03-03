import { memo, useMemo } from 'react';
import type { FlowArrow } from '@/types/arrows';
import { resolveArrowColor } from '@/types/arrows';
import type { ScreenRect } from '@/hooks/useNodeScreenRects';

interface FlowArrowsOverlayProps {
  arrows: FlowArrow[];
  nodeRects: Map<string, ScreenRect>;
}

const STROKE_WIDTH = 1.5;
const DASH_ARRAY = '6 4';
const DASH_SUM = 10; // 6 + 4 — must equal for seamless loop
const ARROW_SIZE = 8;
const CURVE_OFFSET = 0.4; // control point distance as fraction of gap

// ── Geometry helpers ────────────────────────────────────

interface Point {
  x: number;
  y: number;
}

function rectCenter(r: ScreenRect): Point {
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

/**
 * Find the exit/entry point on a rect edge closest to a target point.
 * Returns the anchor point on the rect border and the outward normal direction.
 */
function edgeAnchor(
  rect: ScreenRect,
  toward: Point,
): { pt: Point; normal: Point } {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;

  // Compare aspect-adjusted deltas to pick the dominant edge
  const absDx = Math.abs(dx) / (rect.width / 2 || 1);
  const absDy = Math.abs(dy) / (rect.height / 2 || 1);

  if (absDx > absDy) {
    // Left or right edge
    const side = dx > 0 ? 1 : -1;
    const edgeX = cx + side * (rect.width / 2);
    // Clamp y to stay within the rect
    const edgeY = Math.max(rect.y + 4, Math.min(rect.y + rect.height - 4, toward.y));
    return { pt: { x: edgeX, y: edgeY }, normal: { x: side, y: 0 } };
  }
  // Top or bottom edge
  const side = dy > 0 ? 1 : -1;
  const edgeY = cy + side * (rect.height / 2);
  const edgeX = Math.max(rect.x + 4, Math.min(rect.x + rect.width - 4, toward.x));
  return { pt: { x: edgeX, y: edgeY }, normal: { x: 0, y: side } };
}

/**
 * Build a cubic bezier path from source rect to target rect.
 * Control points are pushed outward along the edge normal for a clean curve.
 */
function buildPath(
  srcRect: ScreenRect,
  tgtRect: ScreenRect,
): { path: string; start: Point; end: Point; midpoint: Point } {
  const srcCenter = rectCenter(srcRect);
  const tgtCenter = rectCenter(tgtRect);

  const src = edgeAnchor(srcRect, tgtCenter);
  const tgt = edgeAnchor(tgtRect, srcCenter);

  const gap = Math.hypot(tgt.pt.x - src.pt.x, tgt.pt.y - src.pt.y);
  const pull = Math.max(40, gap * CURVE_OFFSET);

  const cp1: Point = {
    x: src.pt.x + src.normal.x * pull,
    y: src.pt.y + src.normal.y * pull,
  };
  const cp2: Point = {
    x: tgt.pt.x + tgt.normal.x * pull,
    y: tgt.pt.y + tgt.normal.y * pull,
  };

  // Midpoint of cubic bezier at t=0.5
  const midpoint: Point = {
    x: 0.125 * src.pt.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * tgt.pt.x,
    y: 0.125 * src.pt.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * tgt.pt.y,
  };

  const path = `M ${src.pt.x} ${src.pt.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${tgt.pt.x} ${tgt.pt.y}`;

  return { path, start: src.pt, end: tgt.pt, midpoint };
}

// ── Component ───────────────────────────────────────────

const FlowArrowsOverlay = memo(function FlowArrowsOverlay({
  arrows,
  nodeRects,
}: FlowArrowsOverlayProps) {
  const renderedArrows = useMemo(() => {
    const result: Array<{
      arrow: FlowArrow;
      color: string;
      path: string;
      midpoint: Point;
      markerId: string;
      markerStartId: string;
    }> = [];

    for (const arrow of arrows) {
      const srcRect = nodeRects.get(arrow.sourceId);
      const tgtRect = nodeRects.get(arrow.targetId);
      if (!srcRect || !tgtRect) continue;

      const color = resolveArrowColor(arrow.color);
      const { path, midpoint } = buildPath(srcRect, tgtRect);
      result.push({
        arrow,
        color,
        path,
        midpoint,
        markerId: `mockscene-arrow-end-${arrow.id}`,
        markerStartId: `mockscene-arrow-start-${arrow.id}`,
      });
    }

    return result;
  }, [arrows, nodeRects]);

  if (renderedArrows.length === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0"
      style={{ overflow: 'visible' }}
    >
      <style>{`
        @keyframes mockscene-dash-march {
          to { stroke-dashoffset: -${String(DASH_SUM)}; }
        }
      `}</style>

      <defs>
        {renderedArrows.map(({ arrow, color, markerId, markerStartId }) => (
          <g key={arrow.id}>
            {/* End arrowhead */}
            <marker
              id={markerId}
              markerWidth={ARROW_SIZE}
              markerHeight={ARROW_SIZE}
              refX={ARROW_SIZE - 1}
              refY={ARROW_SIZE / 2}
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path
                d={`M 0 0 L ${ARROW_SIZE} ${ARROW_SIZE / 2} L 0 ${ARROW_SIZE}`}
                fill="none"
                stroke={color}
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </marker>
            {/* Start arrowhead (bidirectional) */}
            {arrow.bidirectional === true && (
              <marker
                id={markerStartId}
                markerWidth={ARROW_SIZE}
                markerHeight={ARROW_SIZE}
                refX={1}
                refY={ARROW_SIZE / 2}
                orient="auto-start-reverse"
                markerUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${ARROW_SIZE} 0 L 0 ${ARROW_SIZE / 2} L ${ARROW_SIZE} ${ARROW_SIZE}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </marker>
            )}
          </g>
        ))}
      </defs>

      {renderedArrows.map(({ arrow, color, path, midpoint, markerId, markerStartId }) => {
        const animated = arrow.animated !== false;
        return (
          <g
            key={arrow.id}
            data-arrow-id={arrow.id}
            data-arrow-source={arrow.sourceId}
            data-arrow-target={arrow.targetId}
          >
            <path
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={animated ? DASH_ARRAY : undefined}
              strokeLinecap="round"
              markerEnd={`url(#${markerId})`}
              markerStart={arrow.bidirectional === true ? `url(#${markerStartId})` : undefined}
              style={animated ? { animation: 'mockscene-dash-march 2.5s linear infinite' } : undefined}
            />
            {arrow.label && (
              <foreignObject
                x={midpoint.x - 60}
                y={midpoint.y - 12}
                width={120}
                height={24}
                style={{ overflow: 'visible' }}
              >
                <div
                  className="pointer-events-none flex select-none items-center justify-center whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--background)',
                    borderColor: 'var(--border)',
                    color,
                    width: 'fit-content',
                    margin: '0 auto',
                  }}
                >
                  {arrow.label}
                </div>
              </foreignObject>
            )}
          </g>
        );
      })}
    </svg>
  );
});

export { FlowArrowsOverlay };
