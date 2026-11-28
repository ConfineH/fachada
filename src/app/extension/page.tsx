import Link from "next/link";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { PublicShell } from "@/components/public-shell";
import { usingSupabase } from "@/lib/container";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta(
    "Extensión para testers",
    "Cómo cargar en Chrome la extensión local de Fachada. Consulta el nombre del anunciante en Idealista y no se publica en la Chrome Web Store.",
    "/extension",
  ),
  robots: { index: false, follow: false },
};

const STEPS = [
  "Deja la carpeta extension/idealista en un sitio fijo. No la borres: Chrome la lee desde ahí.",
  "Abre chrome://extensions y activa el modo de desarrollador (arriba a la derecha). Sin ese modo no aparece el botón.",
  "Pulsa Cargar descomprimida y elige esa carpeta.",
  "Abre un anuncio de alquiler en Idealista. El aviso de Chrome al cargar una extensión sin tienda es normal.",
];

export default function ExtensionPage() {
  return (
    <PublicShell storage={usingSupabase() ? "supabase" : "memory"}>
      <main className="mx-auto max-w-3xl px-6 py-14">
        <Breadcrumbs
          items={[{ name: "Extensión para testers", href: "/extension" }]}
        />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
          Prototipo local
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Extensión para testers
        </h1>
        <p className="mt-4 text-lg text-zinc-600">
          Capa independiente para ver, en un anuncio de Idealista que tú has
          abierto, si ese anunciante tiene ficha en Fachada. No está en la
          Chrome Web Store, no hay campaña y no está afiliada, autorizada ni
          respaldada por Idealista.
        </p>

        <ol className="mt-10 space-y-4 text-sm text-zinc-800">
          {STEPS.map((step, index) => (
            <li key={step}>
              <strong className="text-zinc-900">{index + 1}. </strong>
              {step}
            </li>
          ))}
        </ol>

        <section className="mt-10 space-y-3 text-sm text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-900">Qué muestra</h2>
          <p>
            La extensión envía el nombre visible del anunciante a{" "}
            <code>https://fachada.app/api/agencies/match</code>. No dice que
            no envía datos: envía ese nombre.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>Coincidencia exacta y única: «Coincide con … · N experiencias», o «Sin valoraciones» si aún no hay reseñas.</li>
            <li>Un solo parecido: «Puede coincidir con …. No atribuimos las reseñas.» Enlaza la ficha para que la mires tú.</li>
            <li>Varias fichas posibles: «Varias fichas posibles». No elige una nota.</li>
            <li>Sin ficha, o si el texto es una ciudad: «Sin datos Fachada».</li>
          </ul>
        </section>

        <p className="mt-8 text-sm text-zinc-600">
          Para probar contra este ordenador, en la consola del anuncio:{" "}
          <code>localStorage.setItem(&apos;fachada_api_base&apos;,&apos;http://localhost:3000&apos;)</code>
          . El detalle técnico está en el README de{" "}
          <code>extension/idealista</code>.
        </p>
        <p className="mt-6">
          <Link href="/legal/privacidad" className="link-brand text-sm">
            Privacidad de la extensión
          </Link>
        </p>
      </main>
    </PublicShell>
  );
}
