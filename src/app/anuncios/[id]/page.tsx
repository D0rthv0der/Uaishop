import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ImageGallery from "./ImageGallery";
import FavoriteButton from "./FavoriteButton";
import { getSession } from "@/lib/auth";
import { Calendar, Clock, Zap, Cog, MessageCircle } from "lucide-react";

export default async function AnuncioDetalhePage({ params }: { params: { id: string } }) {
  const session = await getSession();
  
  const tractor = await prisma.tractor.findUnique({
    where: { id: params.id },
    include: {
      model: { include: { brand: true } },
      images: true,
      user: { select: { nome: true, telefone: true, email: true } },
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
    <div className="bg-earth-100 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-earth-200 overflow-hidden">
          
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Galeria de Imagens */}
            <div className="p-6 border-b lg:border-b-0 lg:border-r border-earth-200">
              <ImageGallery images={tractor.images} />
            </div>

            {/* Informações Principais */}
            <div className="p-6 flex flex-col">
              <div className="mb-2 text-sm font-bold text-accent-600 uppercase tracking-wide">
                {tractor.model.brand.nome} • {tractor.model.nome}
              </div>
              <h1 className="text-3xl font-extrabold text-earth-900 mb-4">{tractor.titulo}</h1>
              
              <div className="text-4xl font-extrabold text-primary-700 mb-6">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
              </div>

              <div className="flex gap-4 mb-8">
                {session && <FavoriteButton tractorId={tractor.id} initialIsFavorite={isFavorite} />}
              </div>

              {/* Grid de Especificações */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200 flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-primary-600 mt-0.5" />
                  <div>
                    <div className="text-xs text-earth-500 uppercase font-semibold">Ano</div>
                    <div className="font-medium text-earth-900">{tractor.model.ano}</div>
                  </div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-primary-600 mt-0.5" />
                  <div>
                    <div className="text-xs text-earth-500 uppercase font-semibold">Horas de Uso</div>
                    <div className="font-medium text-earth-900">{tractor.horas_uso}h</div>
                  </div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200 flex items-start gap-3">
                  <Zap className="w-5 h-5 text-primary-600 mt-0.5" />
                  <div>
                    <div className="text-xs text-earth-500 uppercase font-semibold">Potência</div>
                    <div className="font-medium text-earth-900">{tractor.model.potencia} cv</div>
                  </div>
                </div>
                <div className="bg-earth-50 p-3 rounded-md border border-earth-200 flex items-start gap-3">
                  <Cog className="w-5 h-5 text-primary-600 mt-0.5" />
                  <div>
                    <div className="text-xs text-earth-500 uppercase font-semibold">Tração</div>
                    <div className="font-medium text-earth-900">{tractor.model.tracao}</div>
                  </div>
                </div>
              </div>

              {/* Contato do Vendedor */}
              <div className="mt-auto bg-primary-50 p-6 rounded-lg border border-primary-100">
                <h3 className="text-lg font-bold text-primary-900 mb-2">Falar com o Vendedor</h3>
                {session ? (
                  <div className="space-y-2">
                    <p className="text-earth-800"><span className="font-semibold">Nome:</span> {tractor.user.nome}</p>
                    <p className="text-earth-800"><span className="font-semibold">Telefone:</span> {tractor.user.telefone}</p>
                    <p className="text-earth-800"><span className="font-semibold">Local:</span> {tractor.cidade_estado}</p>
                    <a 
                      href={`https://wa.me/55${tractor.user.telefone.replace(/\D/g, '')}?text=Olá! Tenho interesse no trator ${tractor.titulo} anunciado no UaiShop.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 flex items-center justify-center gap-2 w-full text-center bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-md transition-colors"
                    >
                      <MessageCircle className="w-5 h-5" />
                      Chamar no WhatsApp
                    </a>
                  </div>
                ) : (
                  <div>
                    <p className="text-earth-700 mb-4">Você precisa estar logado para ver os dados de contato do vendedor.</p>
                    <a href="/auth/login" className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-medium py-2 px-4 rounded-md transition-colors">
                      Fazer Login
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Descrição Detalhada */}
          <div className="border-t border-earth-200 p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-earth-900 mb-6">Detalhes do Trator</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-earth-800 mb-2">Descrição do Anunciante</h3>
                  <p className="text-earth-600 whitespace-pre-line">{tractor.descricao}</p>
                </div>
                
                {tractor.historico_manutencao && (
                  <div>
                    <h3 className="text-lg font-semibold text-earth-800 mb-2">Histórico de Manutenção</h3>
                    <p className="text-earth-600 whitespace-pre-line">{tractor.historico_manutencao}</p>
                  </div>
                )}
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-earth-800 mb-2">Ficha Técnica</h3>
                <ul className="divide-y divide-earth-200 border-t border-b border-earth-200">
                  <li className="py-3 flex justify-between">
                    <span className="text-earth-500">País de Fabricação</span>
                    <span className="font-medium text-earth-900">{tractor.model.pais_fabricacao}</span>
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
                    <span className="font-medium text-earth-900">{tractor.tipo_servico}</span>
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
      </div>
    </div>
  );
}
