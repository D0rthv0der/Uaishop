import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ImageGallery from "./ImageGallery";
import FavoriteButton from "./FavoriteButton";
import { getSession } from "@/lib/auth";
import { formatLocalizacao } from "@/lib/estados";
import { displayPersonName, formatPhoneBR } from "@/lib/validations";
import { PageShell } from "@/components/PageHeader";

export default async function AnuncioDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  
  const tractor = await prisma.tractor.findUnique({
    where: { id },
    include: {
      model: { include: { brand: true, pais: true } },
      cidade: { include: { estado: true } },
      tipo_servico: true,
      images: true,
      videos: true,
      user: { select: { nome: true, sobrenome: true, telefone: true, email: true } },
      favorites: session ? {
        where: { user_id: session.userId }
      } : false,
    },
  });

  if (!tractor || !tractor.is_active) {
    notFound();
  }

  const isFavorite = session ? tractor.favorites.length > 0 : false;

  return (
    <PageShell>
        <div className="bg-white rounded-xl shadow-sm border border-earth-200 overflow-hidden">
          
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Galeria de Imagens */}
            <div className="p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-earth-200">
              <ImageGallery images={tractor.images} videos={tractor.videos} />
            </div>

            {/* Informações Principais */}
            <div className="p-4 sm:p-6 flex flex-col">
              <div className="mb-2 text-sm font-bold text-accent-600 uppercase tracking-wide">
                {tractor.model.brand.nome} • {tractor.model.nome}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-earth-900 mb-4">{tractor.titulo}</h1>
              
              <div className="text-3xl sm:text-4xl font-extrabold text-primary-700 mb-6">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
              </div>

              <div className="flex gap-4 mb-8">
                {session && <FavoriteButton tractorId={tractor.id} initialIsFavorite={isFavorite} />}
              </div>

              {/* Grid de Especificações */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200">
                  <div className="text-xs text-earth-500 uppercase font-semibold">Ano</div>
                  <div className="font-medium text-earth-900">{tractor.model.ano}</div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200">
                  <div className="text-xs text-earth-500 uppercase font-semibold">Horas de uso</div>
                  <div className="font-medium text-earth-900">{tractor.horas_uso}h</div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200">
                  <div className="text-xs text-earth-500 uppercase font-semibold">Potência</div>
                  <div className="font-medium text-earth-900">{tractor.model.potencia} cv</div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200">
                  <div className="text-xs text-earth-500 uppercase font-semibold">Tração</div>
                  <div className="font-medium text-earth-900">{tractor.model.tracao}</div>
                </div>
              </div>

              {/* Contato do Vendedor */}
              <div className="mt-auto bg-primary-50 p-6 rounded-lg border border-primary-100">
                <h3 className="text-lg font-bold text-primary-900 mb-2">Falar com o vendedor</h3>
                {session ? (
                  <div className="space-y-2">
                    <p className="text-earth-800"><span className="font-semibold">Nome:</span> {displayPersonName(tractor.user)}</p>
                    <p className="text-earth-800"><span className="font-semibold">Telefone:</span> {formatPhoneBR(tractor.user.telefone)}</p>
                    <p className="text-earth-800"><span className="font-semibold">Local:</span> {formatLocalizacao(tractor.cidade)}</p>
                    <a 
                      href={`https://wa.me/55${tractor.user.telefone.replace(/\D/g, '')}?text=Olá! Tenho interesse no trator ${tractor.titulo} anunciado no UaiShop.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 block w-full text-center bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-md transition-colors"
                    >
                      Chamar no WhatsApp
                    </a>
                  </div>
                ) : (
                  <div>
                    <p className="text-earth-700 mb-4">Entre na sua conta para ver o telefone do vendedor.</p>
                    <a href="/auth/login" className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-medium py-2 px-4 rounded-md transition-colors">
                      Entrar
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Descrição Detalhada */}
          <div className="border-t border-earth-200 p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-earth-900 mb-6">Mais sobre o trator</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-earth-800 mb-2">O que o vendedor diz</h3>
                  <p className="text-earth-600 whitespace-pre-line">{tractor.descricao}</p>
                </div>
                
                {tractor.historico_manutencao && (
                  <div>
                    <h3 className="text-lg font-semibold text-earth-800 mb-2">Manutenção</h3>
                    <p className="text-earth-600 whitespace-pre-line">{tractor.historico_manutencao}</p>
                  </div>
                )}
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-earth-800 mb-2">Dados do trator</h3>
                <ul className="divide-y divide-earth-200 border-t border-b border-earth-200">
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">País</span>
                    <span className="font-medium text-earth-900">{tractor.model.pais.nome}</span>
                  </li>
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">Transmissão</span>
                    <span className="font-medium text-earth-900">{tractor.model.transmissao}</span>
                  </li>
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">Combustível</span>
                    <span className="font-medium text-earth-900">{tractor.model.combustivel}</span>
                  </li>
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">Tipo de Serviço</span>
                    <span className="font-medium text-earth-900">{tractor.tipo_servico.nome}</span>
                  </li>
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">Publicado em</span>
                    <span className="font-medium text-earth-900">{new Date(tractor.created_at).toLocaleDateString('pt-BR')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

        </div>
    </PageShell>
  );
}
