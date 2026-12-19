import { Card } from "@/components/area/ui";
import { requireFerramenta } from "@/server/session";
import { KitForm } from "./KitForm";

export default async function KitPage() {
  await requireFerramenta("kit_google");
  return (
    <>
      <div className="a-stack">
        <h1>Kit de avaliações no Google</h1>
        <p className="a-muted">
          Quanto mais avaliações boas, mais gente escolhe o seu negócio. Cole o link do seu perfil e a gente gera um QR code e um cartaz para imprimir. É só colocar no balcão e pedir.
        </p>
      </div>
      <Card>
        <KitForm />
      </Card>
    </>
  );
}
