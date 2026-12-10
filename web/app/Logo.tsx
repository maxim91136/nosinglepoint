// Brand mark: a 3x3 grid of points with the centre left open. Many points,
// no single one in the middle. Works down to a 16 px favicon.

export function Mark({ size = 20, title }: { size?: number; title?: string }) {
  const pts: [number, number][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!(r === 1 && c === 1)) pts.push([4 + c * 8, 4 + r * 8]);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {pts.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill="currentColor" />
      ))}
      <circle cx={12} cy={12} r={2.1} fill="none" stroke="currentColor" strokeWidth={1.2} opacity={0.55} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <Mark size={20} />
      <span>NoSinglePoint.com</span>
    </span>
  );
}
