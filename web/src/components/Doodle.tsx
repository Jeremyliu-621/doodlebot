import data from '@/lib/doodles.json';

/** One real doodle per class from Quick, Draw!: strokes of [xs, ys] in a 0-255 box. */
export type Strokes = [number[], number[]][];
export const DOODLES = data as unknown as Record<string, Strokes>;

// A stroke as a smooth path: quadratic curves through the midpoints, like a pen would.
export function strokePath([xs, ys]: [number[], number[]]) {
  if (xs.length === 1) return `M${xs[0]} ${ys[0]}l0.1 0`;
  let d = `M${xs[0]} ${ys[0]}`;
  for (let i = 1; i < xs.length - 1; i++) {
    d += `Q${xs[i]} ${ys[i]} ${(xs[i] + xs[i + 1]) / 2} ${(ys[i] + ys[i + 1]) / 2}`;
  }
  return d + `L${xs[xs.length - 1]} ${ys[ys.length - 1]}`;
}

// A square box around the drawing, so every doodle sits centered at the same size.
function box(strokes: Strokes) {
  const xs = strokes.flatMap((s) => s[0]);
  const ys = strokes.flatMap((s) => s[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const side = Math.max(x1 - x0, y1 - y0) * 1.14 + 8;
  return `${(x0 + x1 - side) / 2} ${(y0 + y1 - side) / 2} ${side} ${side}`;
}

type Props = {
  label: string;
  className?: string;
  /** Line weight, relative to the drawing. 1 is a normal pen. */
  weight?: number;
  /** Draw the strokes on in order when it appears (or on hover with `redraw-on-hover`). */
  draw?: boolean;
  /** Seconds per stroke when drawing. */
  pace?: number;
  title?: string;
};

// Someone's real doodle of `label`, from the dataset the model learned on.
export function Doodle({ label, className = '', weight = 1, draw = false, pace = 0.22, title }: Props) {
  const strokes = DOODLES[label];
  if (!strokes) return null;
  return (
    <svg
      viewBox={box(strokes)}
      className={`${draw ? 'doodle-draw' : ''} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={7 * weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {strokes.map((s, i) => (
        <path
          key={i}
          d={strokePath(s)}
          pathLength={1}
          style={{ ['--i' as string]: i, ['--pace' as string]: `${pace}s` }}
        />
      ))}
    </svg>
  );
}
