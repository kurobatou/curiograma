// Comprueba que los artículos de Wikipedia de contenido/*.json existan.
// Uso: npm run verificar [-- --resumen]   (--resumen imprime el inicio de cada artículo para contrastar datos)
// La RAE rechaza consultas automáticas: sus enlaces solo se listan para revisarlos a mano.
import { fuentesDe } from '../src/armar.ts'
import { leerContenidos } from './contenido.ts'

interface Respuesta {
  query: {
    normalized?: { from: string; to: string }[]
    redirects?: { from: string; to: string }[]
    pages: { title: string; missing?: boolean; extract?: string; pageprops?: { disambiguation?: string } }[]
  }
}

const conResumen = process.argv.includes('--resumen')
const palabras = leerContenidos().flatMap((c) => c.palabras)
const deWiki = palabras.filter((p) => p.wiki)
const problemas: string[] = []

for (let i = 0; i < deWiki.length; i += 20) {
  const lote = deWiki.slice(i, i + 20)
  if (i) await new Promise((r) => setTimeout(r, 2500)) // sin prisa: Wikipedia limita el ritmo
  const consulta = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1',
    prop: 'extracts|pageprops', ppprop: 'disambiguation',
    exintro: '1', explaintext: '1', exlimit: '20',
    titles: lote.map((p) => p.wiki).join('|'),
  })
  const pedir = () =>
    fetch(`https://es.wikipedia.org/w/api.php?${consulta}`, {
      headers: { 'User-Agent': 'verificador-enlaces/0.1' },
      signal: AbortSignal.timeout(20000),
    })
  let r = await pedir()
  for (let intento = 0; r.status === 429 && intento < 5; intento++) {
    const segundos = Math.max(15, Number(r.headers.get('retry-after')) || 0)
    console.log(`Wikipedia pide esperar; sigo en ${segundos} s`)
    await new Promise((listo) => setTimeout(listo, segundos * 1000))
    r = await pedir()
  }
  if (!r.ok) throw new Error(`Wikipedia respondió ${r.status}; vuelve a intentarlo en unos minutos`)
  const { query } = (await r.json()) as Respuesta
  const paso = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])].map((x) => [x.from, x.to]))

  for (const p of lote) {
    let titulo = p.wiki!
    for (let n = 0; n < 4 && paso.has(titulo); n++) titulo = paso.get(titulo)!
    const pagina = query.pages.find((x) => x.title === titulo)
    if (!pagina || pagina.missing) problemas.push(`${p.palabra}: no existe el artículo «${p.wiki}»`)
    else if (pagina.pageprops && 'disambiguation' in pagina.pageprops)
      problemas.push(`${p.palabra}: «${titulo}» es una página de desambiguación`)
    else if (conResumen) console.log(`• ${p.palabra} [${titulo}]: ${(pagina.extract ?? '').replace(/\s+/g, ' ').slice(0, 380)}`)
  }
}

console.log(`\nWikipedia: ${deWiki.length} enlaces, ${problemas.length} con problemas`)
for (const x of problemas) console.log(`✗ ${x}`)
console.log('\nRAE, para revisar a mano:')
for (const p of palabras.filter((p) => p.rae)) console.log(`  ${fuentesDe(p)[0]!.url}`)
if (problemas.length) process.exitCode = 1
