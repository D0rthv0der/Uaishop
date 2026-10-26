import { describe, expect, it } from "vitest";
import { priceDropEmailHtml, publicEmailUrl } from "@/lib/mailer";

describe("e-mail de queda de preço", () => {
  it("mostra a marca e a foto do trator", () => {
    const html = priceDropEmailHtml({
      nome: "Pedro <script>",
      titulo: 'New Holland T6.145 "campo"',
      tractorUrl: "https://uaishop.net.br/anuncios/abc",
      oldPrice: "R$ 270.000,00",
      newPrice: "R$ 260.000,00",
      photoUrl: publicEmailUrl("/uploads/tratores/t6.jpg"),
    });

    expect(html).toContain("/images/uaishop-logo.png");
    expect(html).toContain("/uploads/tratores/t6.jpg");
    expect(html).toContain("Pedro &lt;script&gt;");
    expect(html).not.toContain("<script>");
  });

  it("segue sem foto quando o anúncio não tem imagem pública", () => {
    const html = priceDropEmailHtml({
      nome: "Ana",
      titulo: "Trator",
      tractorUrl: "https://uaishop.net.br/anuncios/abc",
      oldPrice: "R$ 10,00",
      newPrice: "R$ 9,00",
    });

    expect(html).toContain("/images/uaishop-logo.png");
    expect(html).not.toContain("/uploads/");
  });
});
