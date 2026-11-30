import Link from "next/link";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { PublicShell } from "@/components/public-shell";
import { usingSupabase } from "@/lib/container";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "Cómo publicamos una reseña",
    "Puedes publicar en la ficha de forma anónima. Con el correo verificado y un filtro limpio, la reseña sale al momento como experiencia declarada. Experiencia acreditada solo si una persona revisa pruebas.",
  "/metodologia",
);

export default function MetodologiaPage() {
  return (
    <PublicShell storage={usingSupabase() ? "supabase" : "memory"}>
      <main className="mx-auto max-w-3xl px-6 py-14">
        <Breadcrumbs
          items={[{ name: "Cómo publicamos una reseña", href: "/metodologia" }]}
        />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
          Archivo público
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Cómo publicamos una reseña
        </h1>
        <p className="mt-4 text-lg text-zinc-600">
          Puedes publicar en la ficha de forma anónima o con seudónimo. Con el
          correo verificado y un texto que pasa el filtro, la reseña sale al
          momento. Eso no es un sello de «reseña verificada»: la experiencia
          sigue siendo declarada hasta que una persona revise una prueba.
        </p>

        <section className="mt-10 space-y-8 text-zinc-700">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              1. Cuenta identificada
            </h2>
            <p className="mt-2">
              Para dejar una reseña hay que entrar con un correo (código o
              Google). En la ficha pública no lo mostramos: aparece un
              seudónimo o un identificador neutro. El correo queda en nuestros
              registros para moderar y para limitar abusos. Eso demuestra el
              control de la cuenta, no que la experiencia ocurriera. No
              prometemos el anonimato absoluto.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              2. Experiencia declarada o acreditada
            </h2>
            <p className="mt-2">
              El autor indica cuándo ocurrió la experiencia y de qué tipo fue
              (visita, alquiler, gestión…) y declara que fue propia, sin
              incentivo ni conflicto de interés. «Experiencia declarada»
              significa eso. Solo usamos «experiencia acreditada» cuando
              Fachada ha revisado pruebas suficientes; esas pruebas nunca se
              publican.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              3. Inquilino y propietario
            </h2>
            <p className="mt-2">
              Cada reseña declara si quien escribe es inquilino o propietario.
              Las medias se calculan por separado porque el servicio no es el
              mismo.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              4. Incidencias etiquetadas
            </h2>
            <p className="mt-2">
              Además del texto libre, se pueden marcar temas recurrentes:
              honorarios, seguros impuestos, fianza, reparaciones, comunicación
              o renovación. Sirven para comparar patrones, no para litigar.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              5. Publicación y revisión
            </h2>
            <p className="mt-2">
              Fachada aloja la reseña. El modo vigente la publica al enviarla:
              no hay una cola previa para todas las reseñas. Si el correo está
              verificado y el filtro no ve enlaces, teléfonos, documentos,
              insultos, acusaciones de delito ni nombres de personas, se
              publica en ese momento. Si detecta una acusación de delito o un
              nombre, no se publica y la revisa una persona. Enlaces, teléfonos,
              documentos e insultos no entran en esa cola: hay que corregirlos
              antes de enviar. Cualquiera puede denunciar un texto. Un aviso
              por datos personales, por contenido ofensivo o por acusación de
              delito lo oculta hasta esa revisión solo si el correo de quien
              avisa está verificado. El resto de avisos no la ocultan. Si
              editas la reseña, vuelve a publicarse cuando el texto nuevo pasa
              el filtro, el correo sigue verificado y no queda un aviso abierto
              ni una restricción anterior. Un aviso abierto, aunque no hubiera
              ocultado el original, retiene la edición hasta que se cierra. Una
              crítica no se retira por ser negativa. La decisión se motiva y
              puede revisarse. La inmobiliaria puede responder.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              6. Fichas de agencia
            </h2>
            <p className="mt-2">
              Si el nombre coincide de forma exacta con una sola ficha, y la
              ciudad ya está en esa ficha, el domicilio no contradice el suyo
              y el CIF no es otro, la reseña se añade a esa ficha. El mismo
              nombre en otra ciudad, en otro domicilio o con otro CIF puede
              ser otra empresa: una persona lo revisa antes de atribuir la
              reseña. Una ficha nueva sale al momento, marcada como
              provisional, cuando el nombre comercial no es una ciudad, hay
              una ciudad y un domicilio de calle o el perfil de la agencia en
              Idealista o Fotocasa, y no hay otra identidad en conflicto. Una
              búsqueda o un anuncio suelto no identifican la oficina. Si la
              identidad es dudosa, la coincidencia es ambigua o faltan esos
              datos, una persona la revisa antes de publicarla. Una web
              corporativa no distingue una oficina. Eso no cambia cómo se
              publica o se retira una reseña. Un representante puede reclamar
              la ficha, responder reseñas y completar enlaces a Idealista,
              Fotocasa o la web. Eso no borra valoraciones de inquilinos o
              propietarios.
            </p>
          </div>
          <div id="marca">
            <h2 className="text-xl font-semibold text-zinc-900">
              7. Misma marca, otra empresa
            </h2>
            <p className="mt-2">
              Una inmobiliaria con varias ciudades es una sola ficha. La nota
              de la tarjeta es de toda la empresa. Dentro de la ficha puedes
              filtrar por la ciudad del piso; eso no cambia la nota de arriba.
            </p>
            <p className="mt-2">
              Algunas marcas, como las franquicias, agrupan empresas con CIF
              distinto. Comparten nombre, formación y normas. No comparten caja
              ni responsabilidad. Cuando hay más de un CIF, Fachada enseña la
              nota de esa empresa y, aparte y más pequeña, la del conjunto de
              la marca. Esa cifra junta las reseñas de todas esas empresas. No
              significa que la oficina que estás leyendo hiciera lo que cuenta
              la reseña de otra.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              8. Qué pertenece a Fachada
            </h2>
            <p className="mt-2">
              La reseña pertenece a su autor y la respuesta a la inmobiliaria.
              La estructura de la ficha, el cálculo de medias y los resúmenes
              los elabora Fachada. Siempre indicamos cuántas experiencias hay
              y ofrecemos un canal de corrección o aviso.
            </p>
          </div>
        </section>

        <p className="mt-10 text-sm text-zinc-600">
          Fachada no gestiona reclamaciones económicas. Para eso están
          asociaciones de consumidores. Nosotros archivamos reputación de
          gestión.
        </p>
        <p className="mt-6">
          <Link href="/sobre" className="link-brand text-sm">
            Sobre Fachada
          </Link>
          {" · "}
          <Link href="/legal/aviso-legal" className="link-brand text-sm">
            Aviso legal
          </Link>
        </p>
      </main>
    </PublicShell>
  );
}
