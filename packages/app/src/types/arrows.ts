export const ARROW_COLORS = ['default', 'success', 'error', 'warning', 'info'] as const;
export type ArrowColorPreset = (typeof ARROW_COLORS)[number];
export type ArrowColor = ArrowColorPreset | string;

export interface FlowArrow {
  id: string;
  sourceId: string;
  targetId: string;
  label?: string;
  description?: string;
  color?: ArrowColor;
  animated?: boolean;
  bidirectional?: boolean;
}

const ARROW_COLOR_MAP: Record<ArrowColorPreset, string> = {
  default: 'var(--foreground)',
  success: 'var(--success)',
  error: 'var(--destructive)',
  warning: 'var(--warning)',
  info: 'var(--info)',
};

function isPreset(color: string): color is ArrowColorPreset {
  return (ARROW_COLORS as readonly string[]).includes(color);
}

export function resolveArrowColor(color: ArrowColor | undefined): string {
  if (!color || color === 'default') return ARROW_COLOR_MAP.default;
  if (isPreset(color)) return ARROW_COLOR_MAP[color];
  return color;
}
