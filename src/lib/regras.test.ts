import { describe, expect, it } from "vitest";
import { HOUR_RANGES, parseHourFaixas } from "@/lib/hourRanges";
import { loginLockMessage } from "@/lib/loginThrottle";
import { PRICE_RANGES, parsePriceFaixas } from "@/lib/priceRanges";
import { priceDropHighlight } from "@/lib/listingHighlights";
import {
  capitalizeName,
  isValidCpfCnpj,
  isValidEmail,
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
});

describe("e-mail", () => {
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

describe("faixas de preço e horas", () => {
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

const EMAILS_OK_MAIS = [
  "fazenda.boa@email.com",
  "joao.silva@produtor.com.br",
  "contato@sitiobom.com",
  "maria+aviso@uai.com.br",
  "trator.usado@gmail.com",
  "vendas@agro.net",
  "pedro.h@academico.edu.br",
  "oficina@mecanica.com",
  "campo.verde@rural.org",
  "anuncio@maquina.com.br",
  "luis_ferreira@hotmail.com",
  "safra2024@cooperativa.com",
  "peca@estoque.com.br",
  "admin.loja@uaishop.com",
  "visita@propriedade.com.br",
];

const EMAILS_BAD_MAIS = [
  "fazenda",
  "joao@",
  "maria@fazenda",
  "@uai.com",
  "pedro @gmail.com",
  "trator@@agro.com",
  "contato@",
  "vendas@",
  "inicio@",
  "espaco @dominio.com",
  "sem.ponto@dominio",
  "a@b.",
  "nome@dominio.",
  "user@@mail.com",
  "invalido@",
  "@",
  "a@.",
  "teste@com",
  "mail.com",
  "nome sobrenome@fazenda.com",
];

const NOMES_MAIS: [string, string][] = [
  ["josé da costa", "José da Costa"],
  ["MARIA DO CARMO", "Maria do Carmo"],
  ["antonio das neves", "Antonio das Neves"],
  ["PAULO DOS REIS", "Paulo dos Reis"],
  ["rita e rita", "Rita e Rita"],
  ["carlos alberto", "Carlos Alberto"],
  ["FERNANDA LIMA", "Fernanda Lima"],
  ["otavio", "Otavio"],
  ["lucia de fatima", "Lucia de Fatima"],
  ["JOSE DE ARAUJO", "Jose de Araujo"],
  ["ana clara", "Ana Clara"],
  ["bruno dos santos", "Bruno dos Santos"],
  ["HELENA DAS GRACAS", "Helena das Gracas"],
  ["igor e igor", "Igor e Igor"],
  ["vanessa", "Vanessa"],
  ["TIAGO DA SILVA", "Tiago da Silva"],
  ["patricia de souza", "Patricia de Souza"],
  ["RODRIGO", "Rodrigo"],
  ["camila dos anjos", "Camila dos Anjos"],
  ["eduardo e eduardo", "Eduardo e Eduardo"],
];

const SEPARACOES_MAIS: [string, string, string][] = [
  ["Ana Paula Lima", "Ana Paula", "Lima"],
  ["Carlos", "Carlos", ""],
  ["Jose da Silva Neto", "Jose da Silva", "Neto"],
  ["  Beatriz   ", "Beatriz", ""],
  ["Um Dois Tres Quatro", "Um Dois Tres", "Quatro"],
  ["Marina Costa", "Marina", "Costa"],
  ["", "", ""],
  ["Joao Pedro", "Joao", "Pedro"],
  ["Maria", "Maria", ""],
  ["Luis Fernando Rocha", "Luis Fernando", "Rocha"],
  ["  ", "", ""],
  ["A B", "A", "B"],
  ["Tereza Cristina Souza", "Tereza Cristina", "Souza"],
  ["Paulo", "Paulo", ""],
  ["Rafael Augusto", "Rafael", "Augusto"],
];

const DOCS_OK_MAIS = [
  "16048913001",
  "84732915060",
  "27485916076",
  "91827364050",
  "30582746027",
  "67281934050",
  "48192037037",
  "73910528090",
];

const DOCS_BAD_MAIS = [
  "16048913000",
  "84732915000",
  "00000000000",
  "1234567",
  "99999999999999",
  "1234567890123",
  " ",
];

const TELEFONES_MAIS: [string, string][] = [
  ["64988887777", "(64) 98888-7777"],
  ["(64) 98888-7777", "(64) 98888-7777"],
  ["6498888777", "(64) 9888-8777"],
  ["11988887766", "(11) 98888-7766"],
  ["+55649999998888", "(55) 64999-9998"],
  ["abc64999998888", "(64) 99999-8888"],
  ["64", "(64"],
  ["", ""],
];

describe("mais exemplos de contato", () => {
  it.each(EMAILS_OK_MAIS)("aceita o e-mail %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each(EMAILS_BAD_MAIS)("recusa o e-mail %s", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });

  it.each(TELEFONES_MAIS)("formata o telefone %s", (entrada, esperado) => {
    expect(formatPhoneBR(entrada)).toBe(esperado);
  });
});

describe("mais exemplos de nome e documento", () => {
  it.each(NOMES_MAIS)("capitaliza %j", (entrada, esperado) => {
    expect(capitalizeName(entrada)).toBe(esperado);
  });

  it.each(SEPARACOES_MAIS)("separa %j", (completo, nome, sobrenome) => {
    expect(splitPersonName(completo)).toEqual({ nome, sobrenome });
  });

  it.each(DOCS_OK_MAIS)("aceita o documento %s", (doc) => {
    expect(isValidCpfCnpj(doc)).toBe(true);
  });

  it.each(DOCS_BAD_MAIS)("recusa o documento %s", (doc) => {
    expect(isValidCpfCnpj(doc)).toBe(false);
  });
});
