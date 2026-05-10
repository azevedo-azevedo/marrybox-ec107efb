import * as React from 'react';
import { Monogram } from './Logo';

export function FauxQR({
  size = 200,
  dark = false,
  withLogo = true,
}: {
  size?: number;
  dark?: boolean;
  withLogo?: boolean;
}) {
  const N = 25;
  const cells = React.useMemo(() => {
    const out: { x: number; y: number; on: boolean }[] = [];
    let seed = 7;
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const inFinder = (xx: number, yy: number) => xx < 7 && yy < 7;
        const finder =
          inFinder(x, y) || inFinder(N - 1 - x, y) || inFinder(x, N - 1 - y);
        const onRing = (xx: number, yy: number) =>
          xx === 0 || xx === 6 || yy === 0 || yy === 6;
        const onDot = (xx: number, yy: number) =>
          xx >= 2 && xx <= 4 && yy >= 2 && yy <= 4;
        let on = false;
        if (finder) {
          const fx = x >= N - 7 ? N - 1 - x : x;
          const fy = y >= N - 7 ? N - 1 - y : y;
          on = onRing(fx, fy) || onDot(fx, fy);
        } else on = rand() > 0.52;
        out.push({ x, y, on });
      }
    return out;
  }, []);
  const cell = size / N;
  const fg = dark ? '#F7F4EF' : '#1A1714';
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${N} ${N}`}
        shapeRendering="crispEdges"
      >
        {cells.map(
          (c, i) =>
            c.on && <rect key={i} x={c.x} y={c.y} width="1" height="1" fill={fg} />,
        )}
      </svg>
      {withLogo && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="rounded-full flex items-center justify-center"
            style={{
              width: cell * 5,
              height: cell * 5,
              background: dark ? '#0E0C0A' : '#F7F4EF',
              border: `1px solid ${dark ? '#F7F4EF' : '#1A1714'}`,
            }}
          >
            <Monogram size={cell * 3.4} color={fg} />
          </div>
        </div>
      )}
    </div>
  );
}
