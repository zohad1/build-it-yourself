import type { ReactNode } from 'react';

/** The twelve parts of the engine, drawn where they belong on it. Order as in the lessons. */

export interface Drawing {
  /** Where the part is: x, y, width, height. */
  box: [number, number, number, number];
  shape: ReactNode;
}

function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  const spokes = r > 30 ? 10 : 6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} className="hollow" strokeWidth={r / 4.6} />
      {Array.from({ length: spokes }, (_, i) => (
        <path
          key={i}
          d={`M0 0V${-r}`}
          className="hollow"
          strokeWidth={r / 9}
          transform={`rotate(${(i * 360) / spokes})`}
        />
      ))}
      <circle r={r / 3.6} />
      <circle r={r / 11} className="groove" />
    </g>
  );
}

export const PARTS: Record<string, Drawing> = {
  name: {
    box: [152, 180, 296, 100],
    shape: [206, 300, 394].map((x) => <Wheel key={x} x={x} y={230} r={44} />),
  },
  store: {
    box: [108, 184, 430, 58],
    shape: (
      <>
        <path d="M112 184H534V204H112Z" />
        <path d="M462 200H526Q534 200 534 208V232Q534 240 526 240H462Z" />
        <path d="M474 208V232M486 208V232M498 208V232M510 208V232" className="line" />
        <path d="M124 194H450" className="line" strokeDasharray="1 13" strokeLinecap="round" />
      </>
    ),
  },
  load: {
    box: [196, 216, 290, 28],
    shape: (
      <>
        <rect x="198" y="222" width="204" height="14" rx="7" />
        <rect x="390" y="225" width="92" height="8" rx="4" />
        {[206, 300, 394].map((x) => (
          <g key={x}>
            <circle cx={x} cy={229} r="11" />
            <circle cx={x} cy={229} r="4" className="groove" />
          </g>
        ))}
      </>
    ),
  },
  tree: {
    box: [228, 100, 296, 86],
    shape: (
      <>
        <path d="M230 104H494Q522 104 522 144Q522 184 494 184H230Z" />
        <path d="M286 104V184M356 104V184M426 104V184M494 105V183" className="line" />
        <path d="M242 118H480" className="shine" />
      </>
    ),
  },
  readTree: {
    box: [160, 96, 74, 92],
    shape: (
      <>
        <path d="M162 98H222Q232 98 232 108V186H162Z" />
        <rect x="176" y="132" width="42" height="34" rx="6" className="line" />
        <path d="M184 142H210M184 149H210M184 156H210" className="line" />
      </>
    ),
  },
  snapshot: {
    box: [76, 44, 104, 144],
    shape: (
      <>
        <path d="M76 58Q76 46 90 46H168Q180 46 180 58V64H76Z" />
        <path
          d="M86 60H168V186H86ZM102 78V116Q102 122 108 122H146Q152 122 152 116V78Q152 74 148 74H106Q102 74 102 78Z"
          fillRule="evenodd"
        />
        <path d="M98 140H156V172H98Z" className="line" />
      </>
    ),
  },
  head: {
    box: [504, 72, 52, 46],
    shape: (
      <>
        <path d="M512 104H522V118H512Z" />
        <path d="M504 82Q504 76 510 76H532L552 70V114L532 108H510Q504 108 504 102Z" />
        <path d="M532 78V106" className="line" />
      </>
    ),
  },
  commit: {
    box: [434, 28, 56, 80],
    shape: (
      <>
        <path d="M444 106L450 54H474L480 106Z" />
        <path d="M438 32Q438 28 442 28H482Q486 28 486 32L478 56H446Z" />
        <path d="M447 84H477" className="line" />
      </>
    ),
  },
  history: {
    box: [-116, 98, 184, 156],
    shape: (
      <>
        <path d="M-96 124Q-88 104 -70 110Q-58 96 -40 106Q-22 96 -8 108Q10 100 24 112Q42 108 48 124Z" />
        <path d="M-112 122H60V208H-112Z" />
        <path d="M-98 136H46V192H-98ZM-50 136V192M-2 136V192" className="line" />
        <path d="M56 194H68V204H56Z" />
        <Wheel x={-70} y={230} r={22} />
        <Wheel x={18} y={230} r={22} />
      </>
    ),
  },
  status: {
    box: [322, 46, 50, 60],
    shape: (
      <>
        <path d="M340 88H354V106H340Z" />
        <circle cx="347" cy="70" r="23" />
        <circle cx="347" cy="70" r="16" className="line" />
        <path d="M347 70L356 60" className="line" strokeLinecap="round" />
      </>
    ),
  },
  switch: {
    box: [252, 122, 46, 66],
    shape: (
      <>
        <path d="M254 176H284V188H254Z" className="edge" />
        <path d="M264 180L284 134L291 137L272 183Z" className="edge" />
        <circle cx="288" cy="132" r="9" className="edge" />
      </>
    ),
  },
  clone: {
    box: [532, 178, 48, 40],
    shape: (
      <>
        <path d="M534 188H556V200H534Z" />
        <path d="M556 180H566V208H556Z" />
        <path
          d="M540 200V208Q540 216 548 216H566Q574 216 574 208"
          className="hollow"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </>
    ),
  },
};
