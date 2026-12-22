const HALF = [[2, 13], [2, 13], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8], [7, 8]];
const ROWS = [...HALF, ...[...HALF].reverse()];

const SAND_TOP = [
  [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4],
  [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5],
];

const SAND_MID = [
  [7, 11], [8, 12], [7, 13],
];

const SAND_BOTTOM = [
  [7, 14], [8, 14], [6, 15], [7, 15], [8, 15], [9, 15],
  [4, 16], [5, 16], [6, 16], [7, 16], [8, 16], [9, 16], [10, 16], [11, 16],
];

function Logo({ size = 64, animated = false }) {
  return (
    <svg
      className="logo"
      width={size}
      height={size * 1.25}
      viewBox="0 0 16 20"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {animated && (
        <style>
          {`
            .sand-top { animation: sandTop 4.5s infinite ease-in-out; }
            .sand-bottom { animation: sandBottom 4.5s infinite ease-in-out; }
            .sand-mid { animation: sandMid 1.2s infinite linear; transform-origin: center; }

            @keyframes sandTop {
              0%, 10% { opacity: 1; }
              85%, 100% { opacity: 0; }
            }
            @keyframes sandBottom {
              0%, 10% { opacity: 0; }
              85%, 100% { opacity: 1; }
            }
            @keyframes sandMid {
              0% { transform: translateY(0); opacity: 1; }
              100% { transform: translateY(2px); opacity: 0; }
            }
          `}
        </style>
      )}

      <rect x="1" y="0" width="14" height="2" />
      <rect x="1" y="18" width="14" height="2" />
      {ROWS.map(([left, right], i) => (
        <g key={i}>
          <rect x={left} y={i + 2} width="1" height="1" />
          <rect x={right} y={i + 2} width="1" height="1" />
        </g>
      ))}

      <g className={animated ? 'sand-top' : ''}>
        {SAND_TOP.map(([x, y]) => (
          <rect key={`top-${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </g>

      <g className={animated ? 'sand-mid' : ''}>
        {SAND_MID.map(([x, y]) => (
          <rect key={`mid-${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </g>

      <g className={animated ? 'sand-bottom' : ''}>
        {SAND_BOTTOM.map(([x, y]) => (
          <rect key={`bot-${x}-${y}`} x={x} y={y} width="1" height="1" />
        ))}
      </g>
    </svg>
  );
}

export default Logo;
