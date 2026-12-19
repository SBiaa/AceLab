/** Ícones de traço da área do cliente (24×24, herdam a cor do texto). */
const PATHS = {
  inicio: "M3 10.5 12 3l9 7.5M5 9v11h5v-6h4v6h5V9",
  aprovar: "M4 12.5 9 17.5 20 6.5",
  resultados: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  pedidos: "M4 5h16v11H8l-4 4V5Z",
  conta: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0",
  post: "M4 4h16v16H4zM4 15l4-4 4 4 3-3 5 5M15 8.5h.01",
  entrega: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5Z",
  check: "M4 12.5 9 17.5 20 6.5",
  olho: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  seta: "M5 12h14m-6-6 6 6-6 6",
  sair: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  site: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18",
  alerta: "M12 3 2 20h20L12 3Zm0 6v5m0 3h.01",
  calendario: "M4 6h16v14H4zM4 10h16M8 3v4m8-4v4",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z",
  comunidade: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.8M21 20a5 5 0 0 0-4.5-5",
  mais: "M12 5v14M5 12h14",
  cadeado: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  ferramentas: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7",
  insights: "M3 17l5-5 4 4 8-8M15 8h5v5",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
