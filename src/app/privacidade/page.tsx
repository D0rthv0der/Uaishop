import { LegalDocument } from "@/components/LegalDocument";
import { LegalPageBack } from "@/components/LegalPageBack";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";

export default function PrivacidadePage() {
  return (
    <PageShell narrow>
      <PageHeader
        title="Política de privacidade"
        description="Última atualização: 10 de junho de 2026"
      />
      <PageCard>
        <LegalPageBack />
        <LegalDocument doc="privacidade" />
      </PageCard>
    </PageShell>
  );
}
