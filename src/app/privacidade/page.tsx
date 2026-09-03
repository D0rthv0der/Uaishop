import { LegalDocument } from "@/components/LegalDocument";
import { LegalPageBack } from "@/components/LegalPageBack";

export default function PrivacidadePage() {
  return (
    <div className="bg-earth-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-earth-200">
        <LegalPageBack />
        <h1 className="text-3xl font-black text-earth-900 mb-6">Política de Privacidade</h1>
        <p className="text-sm text-earth-500 mb-8">Última atualização: 10 de Junho de 2026</p>
        <LegalDocument doc="privacidade" />
      </div>
    </div>
  );
}
