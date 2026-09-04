import { LegalDocument } from "@/components/LegalDocument";
import { LegalPageBack } from "@/components/LegalPageBack";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";

export default function TermosPage() {
  return (
    <PageShell narrow>
      <PageHeader
        title="Termos de uso"
        description="Última atualização: 10 de junho de 2026"
      />
      <PageCard>
        <LegalPageBack />
        <LegalDocument doc="termos" />
      </PageCard>
    </PageShell>
  );
}
