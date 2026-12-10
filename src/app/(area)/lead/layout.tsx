import { redirect } from "next/navigation";
import { AreaShell } from "@/components/area/AreaShell";
import { auth } from "@/auth";
import { requireUser } from "@/server/session";

export default async function LeadLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireUser();
  // Cliente e admin têm as próprias áreas.
  if (actor.papel === "admin") redirect("/admin");
  if (actor.papel === "cliente") redirect("/cliente");
  const s = await auth();
  return (
    <AreaShell
      titulo="Área grátis"
      inicio="/lead"
      nome={s?.user?.name?.split(" ")[0] ?? s?.user?.email ?? ""}
      nav={[
        { href: "/lead", label: "Início" },
        { href: "/lead/kit", label: "Kit de avaliações" },
        { href: "/comunidade", label: "Comunidade" },
      ]}
    >
      {children}
    </AreaShell>
  );
}
