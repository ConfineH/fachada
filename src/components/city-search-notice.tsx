export function CitySearchNotice({ query }: { query: string }) {
  return (
    <div className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-zinc-800">
      <p className="font-medium text-zinc-900">Búsqueda por ciudad</p>
      <p className="mt-1">
        «{query}» es una ciudad del archivo, no el nombre de una inmobiliaria.
        Abajo están las fichas que trabajan ahí. Para una ficha nueva hace
        falta el nombre comercial.
      </p>
    </div>
  );
}
