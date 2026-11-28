import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
        404
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900">
        No encontramos esa página
      </h1>
      <p className="mt-3 text-zinc-600">
        El enlace puede estar mal escrito o la ficha ya no está en el archivo.
      </p>
      <Link
        href="/inquilinos"
        className="btn-primary mt-8 inline-flex min-h-11 w-fit items-center px-4"
      >
        Buscar una inmobiliaria
      </Link>
    </main>
  );
}
