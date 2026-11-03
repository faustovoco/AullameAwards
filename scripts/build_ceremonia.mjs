// ============================================================
//  Toma tu presentación exportada (Aullame Awards.html) y genera
//  public/ceremonia.html con cambios quirúrgicos:
//   - el array PREMIOS usa los datos reales de la votación si están
//     disponibles (si no, usa tus datos de ejemplo);
//   - MIEMBROS usa los integrantes reales del sitio (nombre y apodo);
//   - cada <image-slot id="foto-ID"> recibe la foto real del integrante.
//  Volvé a correr esto cada vez que re-exportes la presentación desde
//  la herramienta de diseño. Es idempotente: también se puede correr
//  sobre el ceremonia.html ya generado para actualizarle los parches.
//
//  Uso:  node scripts/build_ceremonia.mjs ["ruta/al/export.html"]
//  Default: ../Aullame Awards.html (el que está en el Escritorio)
// ============================================================
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const INPUT = process.argv[2] || path.join(ROOT, "..", "Aullame Awards.html");
const OUTPUT = path.join(ROOT, "public", "ceremonia.html");

// Script que se inyecta en el <head>: pasa los datos reales (guardados en
// sessionStorage por el botón ▶) a variables globales que la presentación lee,
// y completa las fotos de los integrantes en los <image-slot>.
const MARK = "/* Aullame: datos reales inyectados por el sitio */";
const INJECT = `<script>${MARK}(function(){try{
var p=sessionStorage.getItem('AULLAME_PREMIOS'),m=sessionStorage.getItem('AULLAME_MIEMBROS');
if(p){window.AULLAME_PREMIOS=JSON.parse(p);}
if(p&&m){window.AULLAME_MIEMBROS=JSON.parse(m);}
}catch(e){}
function fill(){var M=window.AULLAME_MIEMBROS;if(!M)return;
document.querySelectorAll('image-slot[id^="foto-"]').forEach(function(el){
var x=M[el.id.slice(5)],src=(x&&x.foto)||'';
if(src){if(el.getAttribute('src')!==src)el.setAttribute('src',src);}
else if(el.hasAttribute('src'))el.removeAttribute('src');});}
setInterval(fill,250);
var SONG_SECS=10,song=null,songKey=null;
function stopSong(){if(!song)return;var a=song;song=null;songKey=null;var v0=a.volume,t0=performance.now();
(function f(){var t=(performance.now()-t0)/600;a.volume=Math.max(0,v0*(1-t));if(t<1)requestAnimationFrame(f);else a.pause();})();}
window.__aullamePaso=function(p,premio){
if(p.t==='ganador'&&premio){
if(songKey===p.i&&song)return;
stopSong();
var M=window.AULLAME_MIEMBROS||{},x=M[premio.cancionDe]||M[premio.ganador];
if(!x||!x.cancion)return;
var a=new Audio(x.cancion);song=a;songKey=p.i;a.volume=0;
a.addEventListener('loadedmetadata',function(){if(song!==a)return;
a.currentTime=Math.min(Number(x.cancionInicio)||0,Math.max(0,a.duration-1));
setTimeout(function(){if(song!==a)return;a.play().catch(function(){});var t0=performance.now();
(function f(){if(song!==a)return;var t=(performance.now()-t0)/1000;
a.volume=Math.max(0,Math.min(1,t/0.8,(SONG_SECS-t)/1.5));
if(t<SONG_SECS)requestAnimationFrame(f);else{a.pause();song=null;songKey=null;}})();},1200);});
}else if(p.t!=='segundo'&&p.t!=='final'){stopSong();}};
})();</script>`;
// (intervalo y no MutationObserver: la presentación compilada reemplaza el
//  documento entero al arrancar, y un observer quedaría en el documento viejo)

// Reemplazos de datos: primero la data real (top o self), si no, el ejemplo original.
const PATCHES = [
  { find: "const PREMIOS = [", replace: "const PREMIOS = (window.AULLAME_PREMIOS||(window.top&&window.top.AULLAME_PREMIOS))||[" },
  { find: "const MIEMBROS = {", replace: "const MIEMBROS = (window.AULLAME_MIEMBROS||(window.top&&window.top.AULLAME_MIEMBROS))||{" },
  // en cada cambio de paso avisa al sitio (canción del ganador: suena 10 s al revelarlo)
  { find: "if (!p) return;", replace: "if (!p) return; window.__aullamePaso&&window.__aullamePaso(p, p.i!=null?PREMIOS[p.i]:null);" },
];

function main() {
  if (!fs.existsSync(INPUT)) {
    console.error(`❌ No encuentro el export en:\n   ${INPUT}\n   Pasá la ruta como argumento: node scripts/build_ceremonia.mjs "C:/ruta/al/export.html"`);
    process.exit(1);
  }
  let html = fs.readFileSync(INPUT, "utf8");

  // 1) Patches de datos (si ya estaban aplicados, se dejan como están)
  for (const { find, replace } of PATCHES) {
    if (html.includes(replace)) { console.log(`   = ya aplicado: ${find}`); continue; }
    const count = html.split(find).length - 1;
    if (count === 0) {
      console.error(`❌ No encontré "${find}" en el export.\n   ¿Cambió el nombre de la variable en la presentación?`);
      process.exit(1);
    }
    if (count > 1) console.warn(`⚠️  "${find}" aparece ${count} veces; parcheo solo la primera.`);
    html = html.replace(find, replace); // solo la primera ocurrencia
    console.log(`   + aplicado: ${find}`);
  }

  // 2) Inyección del <head> (reemplaza una inyección anterior si la hay)
  const prev = html.indexOf(`<script>${MARK}`);
  if (prev >= 0) {
    const end = html.indexOf("</script>", prev) + "</script>".length;
    html = html.slice(0, prev) + INJECT + html.slice(end);
  } else if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => m + "\n" + INJECT);
  } else {
    html = INJECT + html;
  }

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, html);

  console.log("✅ Ceremonia generada:");
  console.log("   entrada:", INPUT);
  console.log("   salida :", OUTPUT, `(${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB)`);
  console.log("   → El botón ▶ del sitio ya la lanza con los datos de la votación.");
}
main();
