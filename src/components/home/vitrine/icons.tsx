/** Ícones de linha da home (mesmos desenhos do canvas de design). */

const PATHS = {
  burger: ["M4 11a8 5 0 0 1 16 0z", "M3 14.5h18", "M4.5 17.5h15a1 1 0 0 1-1 2h-13a1 1 0 0 1-1-2z"],
  fries: ["M6 10h12l-1.5 11h-9z", "M8 10V4M11 10V3M14 10V4M16.5 10V6"],
  drink: ["M7 8h10l-1.5 13h-7z", "M12 8l2-5h3"],
  cup: ["M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z", "M16 11h2a2 2 0 0 1 0 4h-2", "M8 3v3M12 3v3"],
  scissors: ["M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", "M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", "M8.5 7.8L20 18M8.5 16.2L20 6"],
  comb: ["M3 7h18v4H3z", "M5 11v6M8 11v6M11 11v6M14 11v6M17 11v6M20 11v4"],
  razor: ["M4 15l9-9 5 5-9 9z", "M13 6l2-2 5 5-2 2", "M7 15l2 2"],
  mustache: ["M3 13c2 2 5 1 7-2 1 1 1.5 1 2 1s1 0 2-1c2 3 5 4 7 2-2 0-3-4-6-4-1.5 0-2.5.8-3 1.5C11.5 9.8 10.5 9 9 9c-3 0-4 4-6 4z"],
  dumbbell: ["M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"],
  kettle: ["M8.5 9a3.5 3.5 0 0 1 7 0", "M8 9h8", "M5 15a7 7 0 1 0 14 0 7 7 0 1 0-14 0z"],
  pulse: ["M3 12h4l2-5 4 10 2-5h6"],
  timer: ["M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M12 9v4l3 2", "M10 2h4"],
  dress: ["M9 3h6l-1 5 4 13H6l4-13z", "M10 8h4"],
  tag: ["M3 12V4h8l10 10-8 8z", "M8 7.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1z"],
  hanger: ["M12 8a2 2 0 1 1 2-2", "M12 8L3 16h18z"],
  bag: ["M5 8h14l-1 12H6z", "M9 8V6a3 3 0 0 1 6 0v2"],
  paw: [
    "M8 17c0-2.5 2-4.5 4-4.5s4 2 4 4.5-2 3-4 3-4-.5-4-3z",
    "M5.5 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
    "M9.5 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM14.5 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM18.5 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  ],
  mirror: ["M12 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z", "M12 14v6M9 20h6"],
  box: ["M3 8l9-5 9 5v8l-9 5-9-5z", "M3 8l9 5 9-5M12 13v8"],
  pin: ["M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z", "M12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"],
  trend: ["M3 17l6-6 4 4 8-8", "M15 7h6v6"],
  crown: ["M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  megafone: ["M3 10v4h4l7 4V6l-7 4z", "M17.5 9a4 4 0 0 1 0 6"],
  casa: ["M3 11l9-7 9 7v9H3z", "M10 20v-6h4v6"],
  camera: ["M4 8h4l2-3h4l2 3h4v11H4z", "M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"],
  lupa: ["M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z", "M15.5 15.5L21 21"],
  prato: ["M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", "M2.5 4v5a1.5 1.5 0 0 0 3 0V4M4 10.5V20", "M21 4c-1.6 1-2.4 3-2.4 6H21v10"],
  panela: ["M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z", "M2 10h20", "M9 3.5c0 1.2 1 1.3 1 2.5M14 3.5c0 1.2 1 1.3 1 2.5"],
} as const;

export type IconName = keyof typeof PATHS;

const STAR_PATH = "M50 0C54 28 72 46 100 50C72 54 54 72 50 100C46 72 28 54 0 50C28 46 46 28 50 0Z";

export function Star({ size, color, className }: { size: number; color: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" width={size} height={size} className={className}>
      <path d={STAR_PATH} fill={color} />
    </svg>
  );
}

type IconProps = { name: IconName | "star"; size: number; color: string; sw?: number; fill?: string };

export function Icon({ name, size, color, sw = 1.8, fill = "none" }: IconProps) {
  if (name === "star") return <Star size={size} color={color} />;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={fill}
      stroke={color}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export function Whats({ size, color }: { size: number; color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none">
      <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <path
        d="M9.2 7.8c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2.1.4 0 .5l-.5.7c-.1.2-.1.3 0 .5.5.9 1.3 1.7 2.2 2.2.2.1.3.1.5 0l.6-.7c.1-.2.3-.2.5-.1l1.7.8c.2.1.3.2.3.4 0 .5-.2 1.1-.6 1.5-.6.5-1.5.7-2.6.3-1.8-.6-3.3-2-4.3-3.7-.5-1-.6-1.9-.2-2.6z"
        fill={color}
      />
    </svg>
  );
}
