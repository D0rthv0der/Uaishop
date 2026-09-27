import { describe, expect, it } from "vitest";
import { brandLogoSrc, brandSlug, HOME_BRAND_ORDER } from "@/lib/brandLogo";
import { catalogQueryString, hasCatalogFilters } from "@/lib/catalogQuery";
import { ESTADOS_BR, formatLocalizacao } from "@/lib/estados";
import { HOUR_RANGES, parseHourFaixas } from "@/lib/hourRanges";
import { loginLockMessage } from "@/lib/loginThrottle";
import { formatBRL } from "@/lib/money";
import { PRICE_RANGES, parsePriceFaixas } from "@/lib/priceRanges";
import { priceDropHighlight } from "@/lib/listingHighlights";
import { scoreTractor } from "@/lib/scoreTractor";
import {
  capitalizeName,
  isValidCpfCnpj,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  formatPhoneBR,
  splitPersonName,
} from "@/lib/validations";
import { getVideoPlayback } from "@/lib/video";

const PHONE_FORMAT: [number, string][] = [
  [0, ""],
  [1, "(6"],
  [2, "(64"],
  [3, "(64) 9"],
  [4, "(64) 99"],
  [5, "(64) 999"],
  [6, "(64) 9999"],
  [7, "(64) 9999-9"],
  [8, "(64) 9999-98"],
  [9, "(64) 9999-988"],
  [10, "(64) 9999-9888"],
  [11, "(64) 99999-8888"],
];

const EMAILS_OK = [
  "produtor@uaishop.com.br",
  "a@b.c",
  "nome.sobrenome@fazenda.com",
  "user+tag@mail.co",
  "pedro123@gmail.com",
  "contato@uai.shop",
  "A@B.CD",
];

const EMAILS_BAD = [
  "sem-arroba",
  "a@b",
  "@dominio.com",
  "a@.com",
  "a b@c.com",
  "",
  "user@",
  "nome@dominio",
];

const NAMES: [string, string][] = [
  ["PEDRO", "Pedro"],
  ["ana da silva", "Ana da Silva"],
  ["JOÃO DE SOUZA", "João de Souza"],
  ["maria das dores", "Maria das Dores"],
  ["", ""],
  ["luiz e luiz", "Luiz e Luiz"],
  ["CARLOS DOS SANTOS", "Carlos dos Santos"],
  ["a", "A"],
  ["da", "da"],
  ["pedro henrique", "Pedro Henrique"],
];

const SPLITS: [string, string, string][] = [
  ["Maria Clara Souza", "Maria Clara", "Souza"],
  ["Pedro", "Pedro", ""],
  ["", "", ""],
  ["  Ana  ", "Ana", ""],
  ["João da Silva", "João da", "Silva"],
  ["a b c d", "a b c", "d"],
  ["   ", "", ""],
  ["Um Dois", "Um", "Dois"],
];

const DOCS_OK = [
  "12345678909",
  "529.982.247-25",
  "39053344705",
  "853.513.468-93",
  "19100000000",
  "98765432100",
  "13579246828",
  "24681357928",
  "11222333000181",
  "11.444.777/0001-61",
  "04252011000110",
  "00000000000191",
];

const DOCS_BAD = [
  "11111111111",
  "00000000000000",
  "123",
  "11144477700",
  "12345678900",
  "11222333000100",
  "",
  "123456789012",
];

const MONEY = [0, 1, 10, 99.9, 1000, 1234.56, 100000, 2500000];

const CATALOG_KEYS = [
  "q",
  "ano",
  "potencia_min",
  "potencia_max",
  "tracao",
  "transmissao",
  "combustivel",
  "tipo_servico",
  "preco_min",
  "preco_max",
  "preco_faixa",
  "marca",
  "estado",
  "horas_min",
  "horas_max",
  "horas_faixa",
  "ordem",
  "filters",
] as const;

const SCORES: [string, string, string, number][] = [
  ["pequena", "cafe", "plano", 70],
  ["pequena", "cafe", "irregular", 85],
  ["pequena", "cafe", "ondulado", 73],
  ["pequena", "graos", "plano", 74],
  ["pequena", "graos", "irregular", 86],
  ["pequena", "graos", "ondulado", 74],
  ["pequena", "pecuaria", "plano", 73],
  ["pequena", "pecuaria", "irregular", 85],
  ["pequena", "pecuaria", "ondulado", 73],
  ["media", "cafe", "plano", 73],
  ["media", "cafe", "irregular", 85],
  ["media", "cafe", "ondulado", 73],
  ["media", "graos", "plano", 93],
  ["media", "graos", "irregular", 100],
  ["media", "graos", "ondulado", 93],
  ["media", "pecuaria", "plano", 94],
  ["media", "pecuaria", "irregular", 100],
  ["media", "pecuaria", "ondulado", 94],
  ["grande", "cafe", "plano", 75],
  ["grande", "cafe", "irregular", 87],
  ["grande", "cafe", "ondulado", 75],
  ["grande", "graos", "plano", 60],
  ["grande", "graos", "irregular", 72],
  ["grande", "graos", "ondulado", 60],
  ["grande", "pecuaria", "plano", 72],
  ["grande", "pecuaria", "irregular", 84],
  ["grande", "pecuaria", "ondulado", 72],
];

const DISCOUNTS: [number, number, boolean, number][] = [
  [80, 100, true, 20],
  [50, 100, true, 50],
  [75, 100, true, 25],
  [90, 100, true, 10],
  [99, 100, true, 1],
  [33, 100, true, 67],
  [1, 3, true, 67],
  [100, 100, false, 0],
];

const LOCK_MESSAGES: [number, string][] = [
  [1, "1 segundo"],
  [2, "2 segundos"],
  [59, "59 segundos"],
  [60, "1 minuto"],
  [61, "2 minutos"],
  [90, "2 minutos"],
  [119, "2 minutos"],
  [120, "2 minutos"],
  [121, "3 minutos"],
  [600, "10 minutos"],
];

const VIDEOS: [string, "youtube" | "vimeo" | "file", string][] = [
  ["https://m.youtube.com/watch?v=abc123", "youtube", "https://www.youtube.com/embed/abc123"],
  ["https://music.youtube.com/watch?v=xyz789", "youtube", "https://www.youtube.com/embed/xyz789"],
  ["https://youtu.be/", "file", "https://youtu.be/"],
  ["https://www.youtube.com/embed/", "file", "https://www.youtube.com/embed/"],
  ["https://www.youtube.com/shorts/", "file", "https://www.youtube.com/shorts/"],
  ["https://vimeo.com/123456789", "vimeo", "https://player.vimeo.com/video/123456789"],
  ["https://vimeo.com/channels/staffpicks/98765", "vimeo", "https://player.vimeo.com/video/98765"],
  ["https://player.vimeo.com/video/555", "vimeo", "https://player.vimeo.com/video/555"],
  ["/uploads/tratores/campo.mp4", "file", "/uploads/tratores/campo.mp4"],
  ["https://cdn.exemplo.com/video.webm", "file", "https://cdn.exemplo.com/video.webm"],
];

describe("telefone", () => {
  it.each(PHONE_FORMAT)("formata %i dígitos como %s", (length, expected) => {
    const digits = "64999998888".slice(0, length);
    expect(formatPhoneBR(digits)).toBe(expected);
  });

  it.each(PHONE_FORMAT)("aceita telefone só com 10 ou 11 dígitos (%i)", (length) => {
    const digits = "64999998888".slice(0, length);
    expect(isValidPhone(digits)).toBe(length === 10 || length === 11);
  });
});

describe("senha e e-mail", () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])(
    "senha com %i caracteres",
    (length) => {
      expect(isValidPassword("a".repeat(length))).toBe(length >= 6);
    }
  );

  it.each(EMAILS_OK)("aceita o e-mail %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each(EMAILS_BAD)("recusa o e-mail %s", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });
});

describe("nome e documento", () => {
  it.each(NAMES)("capitaliza %j", (input, expected) => {
    expect(capitalizeName(input)).toBe(expected);
  });

  it.each(SPLITS)("separa %j em nome e sobrenome", (full, nome, sobrenome) => {
    expect(splitPersonName(full)).toEqual({ nome, sobrenome });
  });

  it.each(DOCS_OK)("aceita o documento %s", (doc) => {
    expect(isValidCpfCnpj(doc)).toBe(true);
  });

  it.each(DOCS_BAD)("recusa o documento %s", (doc) => {
    expect(isValidCpfCnpj(doc)).toBe(false);
  });
});

describe("preço, estado e marca", () => {
  it.each(MONEY)("formata %s em real", (value) => {
    expect(formatBRL(value)).toBe(
      new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value)
    );
  });

  it.each(ESTADOS_BR)("mostra $nome - $uf", ({ uf, nome }) => {
    expect(formatLocalizacao({ nome, estado: { uf } })).toBe(`${nome} - ${uf}`);
  });

  it.each([...HOME_BRAND_ORDER])("encontra o logo de %s", (nome) => {
    const src = brandLogoSrc(nome);
    expect(src).toContain(`/images/marcas/${brandSlug(nome)}`);
  });

  it.each(PRICE_RANGES.map((faixa) => [faixa.id, faixa.min, faixa.max] as const))(
    "lê a faixa de preço %s",
    (id, min, max) => {
      expect(parsePriceFaixas(id)).toEqual([
        expect.objectContaining({ id, min, max }),
      ]);
    }
  );

  it.each(HOUR_RANGES.map((faixa) => [faixa.id, faixa.min, faixa.max] as const))(
    "lê a faixa de horas %s",
    (id, min, max) => {
      expect(parseHourFaixas(id)).toEqual([
        expect.objectContaining({ id, min, max }),
      ]);
    }
  );
});

describe("catálogo e recomendação", () => {
  it.each(CATALOG_KEYS)("o filtro %s entra na query", (key) => {
    const params = { [key]: "  abc " };
    expect(hasCatalogFilters(params)).toBe(true);
    expect(catalogQueryString(params)).toBe(`${key}=abc`);
  });

  it.each(SCORES)(
    "nota um trator de 100 cv em propriedade %s, cultura %s e terreno %s",
    (tamanho, cultura, terreno, expected) => {
      expect(
        scoreTractor(
          { preco: 80_000, tipo_servico: "Plantio", model: { potencia: 100, tracao: "4x4" } },
          { tamanho, cultura, terreno, orcamento: "", tipoServico: "" }
        )
      ).toBe(expected);
    }
  );
});

describe("desconto, bloqueio e vídeo", () => {
  it.each(DISCOUNTS)(
    "desconto de %s para %s",
    (preco, anterior, dropped, discount) => {
      expect(priceDropHighlight(preco, anterior)).toEqual({ dropped, discount });
    }
  );

  it.each(LOCK_MESSAGES)("avisa a espera de %i segundos", (seconds, trecho) => {
    expect(loginLockMessage(seconds)).toContain(trecho);
  });

  it.each(VIDEOS)("reproduz %s como %s", (url, type, src) => {
    expect(getVideoPlayback(url)).toEqual({ type, src });
  });
});
