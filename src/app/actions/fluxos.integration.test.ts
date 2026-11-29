import { unlink } from "fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { loginAction, requestPasswordReset, resetPassword, verifyResetCode } from "@/app/actions/auth";
import { acknowledgePriceDrop } from "@/app/actions/favorite";
import { tickPriceMonitor } from "@/app/actions/notification";
import { attachTractorVideo, createTractor, toggleTractorActive, updateTractor } from "@/app/actions/tractor";
import { prisma } from "@/lib/prisma";
import { resolveUploadCandidates } from "@/lib/storage";
import { clearHttpMocks } from "@/test/next-mocks";
import { brasilId, cleanupTestData, createUser, ensureBasics, signIn } from "@/test/db";

const caixa = vi.hoisted(() => ({
  mensagens: [] as { to: string; subject: string; html: string }[],
  falhar: false,
}));

vi.mock("@/lib/mailer", async () => {
  const atual = await vi.importActual<typeof import("@/lib/mailer")>("@/lib/mailer");
  return {
    ...atual,
    sendMail: async (mensagem: { to: string; subject: string; html: string }) => {
      if (caixa.falhar) {
        caixa.falhar = false;
        throw new Error("falha de teste");
      }
      caixa.mensagens.push(mensagem);
    },
  };
});

const emailAntes = {
  chave: process.env.BREVO_API_KEY,
  remetente: process.env.BREVO_FROM_EMAIL,
};

function ligarEmailLocal() {
  process.env.BREVO_API_KEY = "teste-local";
  process.env.BREVO_FROM_EMAIL = "teste@uaishop.local";
}

function restaurarEmail() {
  if (emailAntes.chave === undefined) delete process.env.BREVO_API_KEY;
  else process.env.BREVO_API_KEY = emailAntes.chave;
  if (emailAntes.remetente === undefined) delete process.env.BREVO_FROM_EMAIL;
  else process.env.BREVO_FROM_EMAIL = emailAntes.remetente;
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

async function foto(nome: string, marca: number) {
  const { default: sharp } = await import("sharp");
  const bytes = await sharp({
    create: {
      width: 640,
      height: 480,
      channels: 3,
      background: { r: (marca * 17) % 256, g: (marca * 31) % 256, b: (marca * 47) % 256 },
    },
  })
    .png()
    .toBuffer();
  return new File([bytes], nome, { type: "image/png" });
}

function codigoDoUltimoEmail() {
  const html = caixa.mensagens.at(-1)?.html ?? "";
  const encontrado = html.match(/>(\s*)(\d{6})(\s*)</);
  if (!encontrado?.[2]) throw new Error("Código ausente no e-mail de teste.");
  return encontrado[2];
}

describe.sequential("publicar, editar, senha e queda de preço", () => {
  let vendedor: Awaited<ReturnType<typeof createUser>>;
  let leitor: Awaited<ReturnType<typeof createUser>>;
  let modeloId = "";
  let servicoId = "";

  beforeAll(async () => {
    ligarEmailLocal();
    await ensureBasics();
    await cleanupTestData();
    vendedor = await createUser({ email: "vendedor-fluxo@teste.uaishop.local" });
    leitor = await createUser({ email: "leitor-fluxo@teste.uaishop.local" });
    const pais = await brasilId();
    const marca = await prisma.brand.create({ data: { nome: "IT Fluxo Marca" } });
    const modelo = await prisma.model.create({
      data: {
        brand_id: marca.id,
        pais_id: pais,
        nome: "IT Fluxo Modelo",
        ano: 2018,
        potencia: 110,
        tracao: "4x4",
        transmissao: "Mecânica",
        combustivel: "Diesel",
      },
    });
    modeloId = modelo.id;
    servicoId = (await prisma.tipoServico.findUniqueOrThrow({ where: { nome: "Plantio" } })).id;
  }, 30_000);

  beforeEach(async () => {
    caixa.mensagens.length = 0;
    caixa.falhar = false;
    clearHttpMocks();
    await prisma.tractor.deleteMany({ where: { user_id: vendedor.id } });
    await signIn(vendedor);
  });

  afterAll(async () => {
    const imagens = await prisma.tractorImage.findMany({
      where: { tractor: { titulo: { startsWith: "IT " } } },
      select: { image_url: true },
    });
    const videos = await prisma.tractorVideo.findMany({
      where: { tractor: { titulo: { startsWith: "IT " } } },
      select: { video_url: true },
    });
    const fotosPerfil = await prisma.user.findMany({
      where: { email: { endsWith: "@teste.uaishop.local" }, foto_perfil: { not: null } },
      select: { foto_perfil: true },
    });
    const urls = [
      ...imagens.map((item) => item.image_url),
      ...videos.map((item) => item.video_url),
      ...fotosPerfil.map((item) => item.foto_perfil),
    ].filter((url): url is string => Boolean(url));
    for (const url of urls) {
      for (const caminho of resolveUploadCandidates(url)) {
        await unlink(caminho).catch(() => undefined);
      }
    }
    await cleanupTestData();
    restaurarEmail();
  });

  function anuncio(extra: Record<string, string> = {}) {
    return {
      titulo: "IT Trator",
      preco: "180000",
      model_id: modeloId,
      horas_uso: "400",
      ano_fabricacao: "2018",
      descricao: "Trator de integração",
      tipo_servico_id: servicoId,
      cidade: "Rio Verde",
      estado_uf: "GO",
      aceite_termos: "on",
      ...extra,
    };
  }

  function comFotos(fields: Record<string, string>, arquivos: File[], video?: File) {
    const data = form(fields);
    for (const arquivo of arquivos) data.append("fotos", arquivo);
    if (video) data.set("video", video);
    return data;
  }

  it("publica o anúncio com fotos e vídeo e mantém as fotos na edição", async () => {
    const titulo = "IT Trator com foto";
    const publicado = await createTractor(
      comFotos(anuncio({ titulo, preco: "180000" }), await Promise.all([foto("frente.png", 1), foto("lado.png", 2)]))
    );
    expect(publicado).toMatchObject({ success: true });
    if (!("id" in publicado)) throw new Error("publicação sem id");
    const video = new File(
      [
        Uint8Array.from([
          0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 0, 0, 0x69, 0x73, 0x6f,
          0x6d,
        ]),
      ],
      "campo.mp4",
      { type: "video/mp4" }
    );
    expect(await attachTractorVideo(publicado.id, form({}))).toEqual({ success: true });
    expect(await attachTractorVideo(publicado.id, comFotos({}, [], video))).toEqual({ success: true });
    expect(await attachTractorVideo(publicado.id, comFotos({}, [], video))).toEqual({
      error: "Este anúncio já tem um vídeo. Remova o atual para enviar outro.",
    });

    const imagens = await prisma.tractorImage.findMany({ where: { tractor_id: publicado.id } });
    expect(imagens).toHaveLength(2);
    expect(imagens.every((item) => item.image_url.startsWith("/uploads/") && item.tipo === "anuncio")).toBe(
      true
    );
    const gravado = await prisma.tractorVideo.findFirstOrThrow({ where: { tractor_id: publicado.id } });
    expect(gravado.video_url).toMatch(
      new RegExp(`^/uploads/videos/${publicado.id}-video-\\d+\\.mp4$`)
    );

    await signIn(leitor);
    const guardouAntes = await createUser({ email: "queda-antes@teste.uaishop.local" });
    const guardouDepois = await createUser({ email: "queda-depois@teste.uaishop.local" });
    await prisma.favorite.createMany({
      data: [
        { user_id: leitor.id, tractor_id: publicado.id, preco_no_momento: 180000 },
        { user_id: guardouAntes.id, tractor_id: publicado.id, preco_no_momento: 200000 },
        { user_id: guardouDepois.id, tractor_id: publicado.id, preco_no_momento: 140000 },
      ],
    });
    await signIn(vendedor);
    expect(
      await updateTractor(
        form(
          anuncio({
            id: publicado.id,
            titulo: "IT Trator editado",
            preco: "150000",
            remover_video: gravado.id,
          })
        )
      )
    ).toEqual({ success: true });

    const editado = await prisma.tractor.findUniqueOrThrow({ where: { id: publicado.id } });
    expect(editado.titulo).toBe("IT Trator editado");
    expect(editado.preco).toBe(150000);
    expect(await prisma.tractorImage.count({ where: { tractor_id: publicado.id } })).toBe(2);
    expect(await prisma.tractorVideo.count({ where: { tractor_id: publicado.id } })).toBe(0);

    const aviso = await prisma.notification.findFirstOrThrow({
      where: { user_id: leitor.id, tractor_id: publicado.id, tipo: "queda_preco" },
    });
    expect(aviso.preco_anterior).toBe(180000);
    expect(aviso.preco_novo).toBe(150000);
    const avisoAnterior = await prisma.notification.findFirstOrThrow({
      where: { user_id: guardouAntes.id, tractor_id: publicado.id, tipo: "queda_preco" },
    });
    expect(avisoAnterior.preco_anterior).toBe(200000);
    expect(avisoAnterior.preco_novo).toBe(150000);
    expect(
      await prisma.notification.count({
        where: { user_id: guardouDepois.id, tractor_id: publicado.id, tipo: "queda_preco" },
      })
    ).toBe(0);
    expect(aviso.lida).toBe(false);
    expect(aviso.email_enviado).toBe(true);
    const avisoEmail = caixa.mensagens.find(
      (item) => item.to === leitor.email && item.subject.includes("Preço reduziu")
    );
    expect(avisoEmail?.html).toContain("/images/uaishop-logo.png");
    expect(avisoEmail?.html).toContain("/uploads/");

    await signIn(leitor);
    const favorito = await prisma.favorite.findFirstOrThrow({
      where: { user_id: leitor.id, tractor_id: publicado.id },
    });
    expect(await acknowledgePriceDrop(favorito.id)).toEqual({ success: true });
    expect((await prisma.notification.findUniqueOrThrow({ where: { id: aviso.id } })).lida).toBe(true);
    expect((await prisma.favorite.findUniqueOrThrow({ where: { id: favorito.id } })).preco_no_momento).toBe(150000);
  });

  it("não avisa queda de preço com o anúncio pausado", async () => {
    const publicado = await createTractor(
      comFotos(
        anuncio({ titulo: "IT Pausado", preco: "90000" }),
        await Promise.all([foto("p1.png", 70), foto("p2.png", 71)])
      )
    );
    if (!("id" in publicado)) throw new Error("publicação sem id");
    await prisma.favorite.create({
      data: { user_id: leitor.id, tractor_id: publicado.id, preco_no_momento: 90000 },
    });
    expect(await toggleTractorActive(publicado.id)).toEqual({ success: true, is_active: false });
    expect(
      await updateTractor(form(anuncio({ id: publicado.id, titulo: "IT Pausado", preco: "70000" })))
    ).toEqual({ success: true });
    expect(
      await prisma.notification.count({
        where: { user_id: leitor.id, tractor_id: publicado.id, tipo: "queda_preco" },
      })
    ).toBe(0);
    expect(caixa.mensagens).toHaveLength(0);
  });

  it("avisa a queda ao consultar os favoritos e não repete na mesma janela", async () => {
    clearHttpMocks();
    expect(await tickPriceMonitor()).toEqual({ skipped: true, created: 0 });

    await signIn(vendedor);
    const publicado = await createTractor(
      comFotos(
        anuncio({ titulo: "IT Monitor", preco: "80000" }),
        await Promise.all([foto("a.png", 50), foto("b.png", 51)])
      )
    );
    if (!("id" in publicado)) throw new Error("publicação sem id");
    await prisma.favorite.create({
      data: { user_id: leitor.id, tractor_id: publicado.id, preco_no_momento: 100000 },
    });
    await prisma.monitoramentoPreco.upsert({
      where: { id: "unico" },
      create: { id: "unico", last_run_at: new Date(0) },
      update: { last_run_at: new Date(0) },
    });

    await signIn(leitor);
    const rodada = await tickPriceMonitor();
    expect(rodada.skipped).toBe(false);
    expect(rodada.created).toBeGreaterThanOrEqual(1);
    expect(
      await prisma.notification.findFirst({
        where: { user_id: leitor.id, tractor_id: publicado.id, tipo: "queda_preco", preco_novo: 80000 },
      })
    ).toBeTruthy();

    const deNovo = await tickPriceMonitor();
    expect(deNovo).toEqual({ skipped: true, created: 0 });
  });

  it("responde igual quando o e-mail de recuperação falha", async () => {
    const pessoa = await createUser({ email: "falha-email@teste.uaishop.local" });
    caixa.falhar = true;
    expect(await requestPasswordReset(form({ email: pessoa.email }))).toEqual({ success: true });
    expect(caixa.mensagens).toHaveLength(0);
    expect(await prisma.passwordResetToken.count({ where: { user_id: pessoa.id } })).toBe(0);
    expect(await verifyResetCode(form({ codigo: "000000" }))).toEqual({
      error: "Código inválido ou expirado. Solicite um novo.",
    });
  });

  it("não envia código para uma conta desativada", async () => {
    const pessoa = await createUser({ active: false, email: "fechada@teste.uaishop.local" });
    const antes = caixa.mensagens.length;
    expect(await requestPasswordReset(form({ email: pessoa.email }))).toEqual({ success: true });
    expect(caixa.mensagens).toHaveLength(antes);
    expect(await prisma.passwordResetToken.count({ where: { user_id: pessoa.id } })).toBe(0);
  });

  it("acha a conta de recuperação mesmo com maiúsculas no e-mail", async () => {
    await createUser({ email: "Caixa@teste.uaishop.local" });
    expect(await requestPasswordReset(form({ email: "caixa@teste.uaishop.local" }))).toEqual({
      success: true,
    });
    expect(caixa.mensagens.at(-1)?.to).toBe("caixa@teste.uaishop.local");
  });

  it("troca a senha com o código do e-mail e entra com a senha nova", async () => {
    const pessoa = await createUser({ email: "senha-fluxo@teste.uaishop.local" });
    clearHttpMocks();
    expect(await requestPasswordReset(form({ email: "" }))).toEqual({
      error: "Informe o e-mail cadastrado.",
    });
    expect(await requestPasswordReset(form({ email: "ninguem-fluxo@teste.uaishop.local" }))).toEqual({
      success: true,
    });
    expect(await verifyResetCode(form({ codigo: "123456" }))).toEqual({
      error: "Código inválido ou expirado. Solicite um novo.",
    });

    clearHttpMocks();
    expect(await requestPasswordReset(form({ email: pessoa.email }))).toEqual({ success: true });
    expect(caixa.mensagens.at(-1)?.to).toBe(pessoa.email);
    expect(await requestPasswordReset(form({ email: pessoa.email }))).toEqual({ success: true });
    expect(caixa.mensagens).toHaveLength(1);

    const codigo = codigoDoUltimoEmail();
    expect(await verifyResetCode(form({ codigo: "12" }))).toEqual({
      error: "Informe o código de 6 dígitos enviado no e-mail.",
    });
    const errado = codigo === "000000" ? "111111" : "000000";
    const tentativa = await verifyResetCode(form({ codigo: errado }));
    expect(tentativa).toEqual({
      error: "Código inválido ou expirado. Solicite um novo.",
    });
    expect(await verifyResetCode(form({ codigo }))).toEqual({ success: true });
    expect(await resetPassword(form({ nova_senha: "senha987", confirmacao: "outra987" }))).toEqual({
      error: "As senhas não coincidem.",
    });
    expect(await resetPassword(form({ nova_senha: "123", confirmacao: "123" }))).toEqual({
      error: "A senha deve ter pelo menos 8 caracteres.",
    });
    await expect(
      resetPassword(form({ nova_senha: "senha987", confirmacao: "senha987" }))
    ).rejects.toThrow("REDIRECT:/auth/login?recuperada=1");

    clearHttpMocks();
    expect(await loginAction(form({ email: pessoa.email, senha: "senha987" }))).toEqual({
      ok: true,
      next: "/",
    });
  });
});
