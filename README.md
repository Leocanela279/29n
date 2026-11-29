# 29N · Resultados Elecciones Generales 2026

Portal para seguir en directo las Elecciones Generales del 29 de noviembre de 2026: hemiciclo, resultados por candidatura, mapa de ganador por provincia y evolución del escrutinio.

## Arrancar en local

```bash
npm install
npm run dev        # http://localhost:3000
```

- `/` muestra los datos en directo del Ministerio del Interior.
- `/?demo=1` muestra los resultados reales del 23J de 2023 (útil para probar la UI antes de que empiece el escrutinio).

## Fuente de datos

`src/lib/interior.ts` lee el mismo backend JSON que usa la web oficial `resultados.29neleccionesgenerales.es`:

| Endpoint | Contenido |
| --- | --- |
| `/backend-difu/nomenclator/getPartidosColorAgrup` | Catálogo de partidos (siglas, color) |
| `/backend-difu/scope/data/getScopeData/{scope}/1/2/1/1/30` | Escrutinio de España + las 52 circunscripciones |
| `/backend-difu/scope/data/getScopeData/{scope}/1/2/0/0` | Avances de participación |

`/api/results` normaliza los datos y responde con `Cache-Control: s-maxage=15`, así el CDN de Vercel sirve a todos los usuarios y el Ministerio recibe muy pocas peticiones.

## Desplegar en Vercel

```bash
npx vercel login
npx vercel --prod
```

O importa el repositorio en vercel.com/new (detecta Next.js sin configuración).

### Evolución del escrutinio (opcional)

Sin base de datos, cada navegador guarda su propio histórico mientras la página está abierta. Para un histórico compartido:

1. Crea la tabla con `supabase/schema.sql`.
2. Añade en Vercel `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.

## Stack

Next.js 16 · React 19 · Tailwind 4 · d3-geo + es-atlas (mapa) · Recharts (evolución)
