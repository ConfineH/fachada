# Extensión local Fachada

Prototipo interno, independiente y no afiliado, autorizado ni respaldado por
Idealista. No se publica en Chrome Web Store, no se entrega en campaña y no
se usa para extraer, almacenar o monitorizar anuncios. Solo lee, en la
página que el usuario ha abierto, el nombre visible del anunciante y consulta
la API propia de Fachada.

Instrucciones para testers (cuatro pasos, aviso de Chrome, qué no hace):
[`/extension`](../../src/app/extension/page.tsx) en local o
https://fachada.app/extension

La distribución pública queda bloqueada hasta obtener permiso escrito de
Idealista o rediseñar la integración para no ejecutar código en su sitio.

1. Deja la carpeta `extension/idealista` en un sitio fijo. No la borres.
2. Chrome → `chrome://extensions` → Modo de desarrollador (arriba a la
   derecha; si no, no aparece el botón).
3. **Cargar descomprimida** → esta carpeta.
4. Abre un anuncio de alquiler en Idealista.

Opcional en consola de Idealista, solo para desarrollo local:
`localStorage.setItem('fachada_api_base','http://localhost:3000')`

Por defecto usa `https://fachada.app` (no el host antiguo
`fachada-tau.vercel.app`, que redirige y el navegador corta esa
petición) y `GET /api/agencies/match?name=`.

El badge distingue cuatro casos y no presenta notas cuando el nombre
no es una coincidencia exacta y única:

- exacta: «Coincide con … · N experiencias» (o «Sin valoraciones»);
- probable: «Puede coincidir con …. No atribuimos las reseñas.»;
- ambigua (más de una ficha): «Varias fichas posibles»;
- sin datos, o si el texto es una ciudad: «Sin datos Fachada».

### Selectores del anunciante (28 nov 2026)

No se pudo abrir un anuncio real. `www.idealista.com` respondió 403
(DataDome) a una petición de solo lectura, también con un navegador
automatizado. Los selectores de `content.js` siguen siendo los del
prototipo y no están comprobados contra el DOM actual:

- `[data-testid='advertiser-name']`
- `.professional-name`
- `a[href*='inmobiliaria']`
- `.about-advertiser-name`

El primero que tenga texto se usa entero, badge incluido en lecturas
posteriores solo si el elemento no está marcado. Si Idealista cambió
el marcado, el badge no aparece.

La API responde con CORS `*` para lectura desde la extensión.
