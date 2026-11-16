import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <LogoMark size={48} />
      <h1 className="mt-6 text-2xl font-extrabold text-earth-900">
        Página não encontrada
      </h1>
      <p className="mt-2 max-w-md text-earth-600">
        Esse endereço não existe ou o conteúdo foi removido.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary-800 px-5 py-3 text-sm font-bold text-white hover:bg-primary-900"
      >
        Voltar ao início
      </Link>
    </div>
  );
}
