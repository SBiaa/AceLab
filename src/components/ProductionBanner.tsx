export function ProductionBanner() {
  return (
    <div
      role="status"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 9999,
        width: "100%",
        padding: "8px 16px",
        background: "#1a1a1a",
        color: "#fff",
        fontSize: "13px",
        fontWeight: 600,
        textAlign: "center",
        letterSpacing: "0.02em",
      }}
    >
      🚧 Site em produção — algumas áreas ainda estão em construção
    </div>
  );
}
