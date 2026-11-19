/** Mostra a mensagem de sucesso/erro vinda da URL (?ok= / ?erro=) após uma ação. */
export function Msg({ ok, erro }: { ok?: string; erro?: string }) {
  if (!ok && !erro) return null;
  return (
    <p className={`a-msg ${erro ? "err" : "ok"}`} role={erro ? "alert" : "status"}>
      {erro ?? ok}
    </p>
  );
}
