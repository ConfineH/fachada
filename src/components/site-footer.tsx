import Link from "next/link";

import { FachadaMark } from "@/components/fachada-mark";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight">
              <FachadaMark className="h-7 w-auto shrink-0" />
              FACHADA
            </p>
            <p className="mt-3 max-w-sm text-sm text-zinc-600">
              Archivo independiente de reputación de inmobiliarias. Puedes
              publicar en la ficha de forma anónima; la cuenta queda
              identificada para moderar.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Institucional
            </p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-700">
              <li>
                <Link href="/sobre" className="hover:text-brand">
                  Sobre Fachada
                </Link>
              </li>
              <li>
                <Link href="/metodologia" className="hover:text-brand">
                  Cómo publicamos una reseña
                </Link>
              </li>
              <li>
                <Link href="/herramientas" className="hover:text-brand">
                  Calculadoras de alquiler
                </Link>
              </li>
              <li>
                <Link href="/explorar" className="hover:text-brand">
                  Explorar ciudades
                </Link>
              </li>
              <li>
                <Link href="/agencias" className="hover:text-brand">
                  Registro de inmobiliarias
                </Link>
              </li>
              <li>
                <Link href="/agencia/acceso" className="hover:text-brand">
                  Acceso para agencias
                </Link>
              </li>
              <li>
                <Link href="/extension" className="hover:text-brand">
                  Extensión para testers
                </Link>
              </li>
              <li>
                <Link href="/agregar-inmobiliaria" className="hover:text-brand">
                  Sugerir una ficha
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Legal
            </p>
            <ul className="mt-3 space-y-2 text-sm text-zinc-700">
              <li>
                <Link href="/legal/aviso-legal" className="hover:text-brand">
                  Aviso legal
                </Link>
              </li>
              <li>
                <Link href="/legal/privacidad" className="hover:text-brand">
                  Privacidad
                </Link>
              </li>
              <li>
                <Link href="/legal/cookies" className="hover:text-brand">
                  Cookies
                </Link>
              </li>
              <li>
                <Link href="/legal/normas" className="hover:text-brand">
                  Normas de uso
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-6 text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} Fachada. Todos los derechos reservados.</p>
          <p className="font-semibold uppercase tracking-wider text-zinc-400">
            Sin afiliación a portales
          </p>
        </div>
      </div>
    </footer>
  );
}
