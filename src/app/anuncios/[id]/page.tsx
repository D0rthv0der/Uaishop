import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ImageGallery from "./ImageGallery";
import FavoriteButton from "./FavoriteButton";
import { getSession } from "@/lib/auth";
import { formatLocalizacao } from "@/lib/estados";
import { displayPersonName, formatPhoneBR } from "@/lib/validations";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingDescription } from "@/lib/listingDescription";
import { listingYear } from "@/lib/listingYear";
import { formatBRL } from "@/lib/money";
import { UserAvatar } from "@/components/UserAvatar";
import { loginPath } from "@/lib/loginPath";
import { WhatsAppButton } from "./WhatsAppButton";
import { ListingMobileContact } from "./ListingMobileContact";

export default async function AnuncioDetalhePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const session = await getSession();

  const tractor = await prisma.tractor.findUnique({
    where: { id },
    include: {
      model: { include: { brand: true, pais: true } },
      cidade: { include: { estado: true } },
      tipo_servico: true,
      images: true,
      videos: true,
      user: {
        select: {
          nome: true,
          sobrenome: true,
          foto_perfil: true,
          is_active: true,
          ...(session ? { telefone: true } : {}),
        },
      },
      favorites: session
        ? {
            where: { user_id: session.userId },
          }
        : false,
    },
  });

  if (!tractor || !tractor.user.is_active) {
    notFound();
  }

  const isOwner = session?.userId === tractor.user_id;
  const catalogVisible =
    tractor.is_active &&
    tractor.model.is_active &&
    tractor.model.brand.is_active;
  if (!catalogVisible && !isOwner) {
    notFound();
  }

  const hiddenNote = !catalogVisible
    ? !tractor.is_active && (!tractor.model.is_active || !tractor.model.brand.is_active)
      ? "Só você vê este anúncio: ele está pausado e a marca ou o modelo está desativado."
      : !tractor.is_active
        ? "Só você vê este anúncio: ele está pausado."
        : "Só você vê este anúncio: a marca ou o modelo está desativado."
    : null;

  const isFavorite = session ? tractor.favorites.length > 0 : false;
  const preco = formatBRL(tractor.preco);
  const ficha = [
    { label: "Marca", value: tractor.model.brand.nome },
    { label: "Modelo", value: tractor.model.nome },
    { label: "Ano de fabricação", value: String(listingYear(tractor)) },
    { label: "Horas de uso", value: tractor.horas_uso === 0 ? "Novo" : `${tractor.horas_uso} h` },
    { label: "Potência", value: `${tractor.model.potencia} cv` },
    { label: "Tração", value: tractor.model.tracao },
    { label: "Transmissão", value: tractor.model.transmissao },
    { label: "Combustível", value: tractor.model.combustivel },
    { label: "País", value: tractor.model.pais.nome },
    { label: "Tipo de serviço", value: tractor.tipo_servico.nome },
    { label: "Localização", value: formatLocalizacao(tractor.cidade) },
    {
      label: "Publicado em",
      value: new Date(tractor.created_at).toLocaleDateString("pt-BR"),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-8">
      <Breadcrumb
        items={[
          { href: "/", label: "Início" },
          { href: "/tratores", label: "Tratores" },
          {
            href: `/tratores?marca=${encodeURIComponent(tractor.model.brand.nome)}`,
            label: tractor.model.brand.nome,
          },
          { label: tractor.model.nome },
        ]}
      />

      {hiddenNote && (
        <div className="mb-6 rounded-md border border-accent-200 bg-accent-50 p-4 text-sm font-medium text-earth-800">
          <p>{hiddenNote}</p>
          <Link href={`/anuncios/${tractor.id}/editar`} className="mt-2 inline-block font-bold text-primary-800 hover:text-primary-900">
            Editar anúncio
          </Link>
        </div>
      )}

      {aviso === "video" && isOwner && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          O anúncio foi publicado, mas o vídeo não foi enviado. Edite o anúncio para tentar de novo.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ImageGallery images={tractor.images} videos={tractor.videos} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl border border-earth-200 bg-white p-4 sm:p-6">
            <p className="text-sm font-bold uppercase tracking-wide text-accent-600">
              {tractor.model.brand.nome} · {tractor.model.nome}
            </p>
            <h1 className="mt-2 text-2xl font-extrabold text-earth-900 sm:text-3xl">
              {tractor.titulo}
            </h1>
            <p className="mt-4 text-3xl font-black text-primary-700 sm:text-4xl">{preco}</p>
            <p className="mt-2 text-sm text-earth-500">
              {formatLocalizacao(tractor.cidade)} · {tractor.tipo_servico.nome}
            </p>

            {session && catalogVisible && (
              <div className="mt-4">
                <FavoriteButton
                  tractorId={tractor.id}
                  initialIsFavorite={isFavorite}
                  isAuthenticated
                />
              </div>
            )}

            <div className="mt-6 rounded-xl border border-primary-100 bg-primary-50 p-5">
              <h2 className="text-lg font-bold text-primary-900">Falar com o vendedor</h2>
              {session ? (
                <div className="mt-4">
                  <div className="flex items-center gap-4">
                    <UserAvatar
                      src={tractor.user.foto_perfil}
                      name={displayPersonName(tractor.user)}
                      className="h-16 w-16 min-h-16 min-w-16 border-2 border-primary-200"
                      initialClassName="text-2xl"
                    />
                    <div className="min-w-0 text-earth-800">
                      <p className="truncate font-bold text-earth-900">
                        {displayPersonName(tractor.user)}
                      </p>
                      <p className="mt-1 text-sm text-earth-600">
                        {tractor.user.telefone
                          ? formatPhoneBR(tractor.user.telefone)
                          : "O vendedor não informou telefone."}
                      </p>
                    </div>
                  </div>
                  {tractor.user.telefone ? (
                    <div className="hidden lg:block">
                      <WhatsAppButton
                        phone={tractor.user.telefone}
                        title={tractor.titulo}
                        listingPath={`/anuncios/${tractor.id}`}
                        publicBaseUrl={process.env.NEXT_PUBLIC_APP_URL}
                      />
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="mt-4">
                  <div className="flex items-center gap-4">
                    <UserAvatar
                      src={null}
                      name={displayPersonName(tractor.user)}
                      className="h-16 w-16 min-h-16 min-w-16 border-2 border-primary-200"
                      initialClassName="text-2xl"
                    />
                    <p className="text-earth-700">
                      Entre na sua conta para ver o telefone do vendedor.
                    </p>
                  </div>
                  <Link
                    href={loginPath(`/anuncios/${tractor.id}`)}
                    prefetch={false}
                    className="mt-4 hidden rounded-lg bg-primary-700 px-4 py-2.5 font-bold text-white hover:bg-primary-800 lg:inline-block"
                  >
                    Entrar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <section className="mt-10">
        <div className="rounded-2xl border border-earth-200 bg-white p-4 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <h2 className="text-xl font-bold text-earth-900">Descrição</h2>
              <p className="mt-3 whitespace-pre-line text-earth-600">
                {listingDescription(tractor.descricao, tractor.historico_manutencao)}
              </p>
            </div>
            <div className="border-t border-earth-100 pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
              <h2 className="text-xl font-bold text-earth-900">Ficha técnica</h2>
              <ul className="mt-4 divide-y divide-earth-100">
                {ficha.map((item) => (
                  <li key={item.label} className="flex justify-between gap-3 py-3">
                    <span className="shrink-0 text-earth-500">{item.label}</span>
                    <span className="min-w-0 text-right font-medium break-words text-earth-900">{item.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <ListingMobileContact
        loggedIn={Boolean(session)}
        phone={session ? tractor.user.telefone : undefined}
        title={tractor.titulo}
        listingPath={`/anuncios/${tractor.id}`}
        publicBaseUrl={process.env.NEXT_PUBLIC_APP_URL}
      />
    </div>
  );
}
