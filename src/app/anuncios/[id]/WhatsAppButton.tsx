"use client";

import type { MouseEvent } from "react";

function isPublicDomain(url: string) {
  try {
    const parsed = new URL(url);
    return !/^(\d{1,3}\.){3}\d{1,3}$/.test(parsed.hostname) && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function WhatsAppButton({
  phone,
  title,
  listingPath,
  publicBaseUrl,
  className,
}: {
  phone: string;
  title: string;
  listingPath: string;
  publicBaseUrl?: string;
  className?: string;
}) {
  function openWhatsApp(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const path = listingPath.startsWith("/") ? listingPath : `/${listingPath}`;
    const configured = (publicBaseUrl || "").replace(/\/$/, "");
    const origin = window.location.origin.replace(/\/$/, "");
    const base = isPublicDomain(configured) ? configured : origin;
    const link = `${base}${path}`;
    const text = `Olá! Tenho interesse no anúncio "${title}" no UaiShop.\n\nAcesse: ${link}`;
    const digits = phone.replace(/\D/g, "");
    const withCountry = digits.startsWith("55") ? digits : `55${digits}`;
    window.open(
      `https://wa.me/${withCountry}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  const digits = phone.replace(/\D/g, "");
  const withCountry = digits.startsWith("55") ? digits : `55${digits}`;

  return (
    <a
      href={`https://wa.me/${withCountry}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={openWhatsApp}
      className={`block w-full rounded-lg bg-primary-700 py-3 text-center font-bold text-white hover:bg-primary-800 ${className ?? "mt-4"}`}
    >
      Chamar no WhatsApp
    </a>
  );
}
