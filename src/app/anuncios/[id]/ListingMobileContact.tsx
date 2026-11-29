"use client";

import Link from "next/link";
import { loginPath } from "@/lib/loginPath";
import { WhatsAppButton } from "./WhatsAppButton";

export function ListingMobileContact({
  loggedIn,
  phone,
  title,
  listingPath,
  publicBaseUrl,
}: {
  loggedIn: boolean;
  phone?: string;
  title: string;
  listingPath: string;
  publicBaseUrl?: string;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-earth-200 bg-white/95 px-3 pt-2 pr-16 backdrop-blur lg:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {loggedIn && phone ? (
        <WhatsAppButton
          phone={phone}
          title={title}
          listingPath={listingPath}
          publicBaseUrl={publicBaseUrl}
          className="mt-0"
        />
      ) : loggedIn ? (
        <p className="py-3 text-center text-sm font-semibold text-earth-700">
          O vendedor não informou telefone.
        </p>
      ) : (
        <Link
          href={loginPath(listingPath)}
          prefetch={false}
          className="block w-full rounded-lg bg-primary-700 py-3 text-center font-bold text-white hover:bg-primary-800"
        >
          Entrar para falar com o vendedor
        </Link>
      )}
    </div>
  );
}
