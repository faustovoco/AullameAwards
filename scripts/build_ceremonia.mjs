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
if(p){window.AULLAME_PREMIOS=JSON.parse(p);(window.AULLAME_PREMIOS||[]).forEach(function(x){if(/cooked/i.test(x.nombre||''))x.shitpost=true;});}
if(p&&m){window.AULLAME_MIEMBROS=JSON.parse(m);}
}catch(e){}
function fill(){var M=window.AULLAME_MIEMBROS;if(!M)return;
document.querySelectorAll('image-slot[id^="foto-"]').forEach(function(el){
var x=M[el.id.slice(5)],src=(x&&x.foto)||'';
if(src){if(el.getAttribute('src')!==src)el.setAttribute('src',src);}
else if(el.hasAttribute('src'))el.removeAttribute('src');});}
window.__aullameVerVotos=false;
window.addEventListener('keydown',function(e){if(e.key==='f'||e.key==='F'){window.__aullameVerVotos=!window.__aullameVerVotos;verVotos();}});
function verVotos(){document.querySelectorAll('.aul-votos').forEach(function(el){el.style.display=window.__aullameVerVotos?'block':'none';});}
// encuadre: las fotos se recortan centradas y cortaban cabezas; se corren hacia arriba
// (se ve más la parte de arriba de la foto, donde están las caras)
var FOCO=0.6;
function enfocar(el){try{if(el.hasAttribute('data-reframe')||!el._view)return;var g=el._geom();if(!g)return;el._view.y=Math.max(0,(g.ih*g.base*el._view.s/g.fh-1)*50)*FOCO;}catch(e){}}
function encuadrar(){document.querySelectorAll('image-slot').forEach(function(el){try{if(!el._geom||!el._applyView||!el._view||el.__aulFoco)return;
var orig=el._applyView;el._applyView=function(){enfocar(this);return orig.apply(this,arguments);};el.__aulFoco=1;el._applyView();}catch(e){}});}
function ajustarComentarios(){var g=document.querySelector('[data-aulcomgrid]');if(!g)return;var w=g.parentNode,cs=g.querySelectorAll('[data-aulcom]');if(!cs.length)return;
var fs=parseFloat(cs[0].style.fontSize)||30,n=0;
function sobra(){return w.firstElementChild.offsetHeight+46+g.offsetHeight+30+140>w.clientHeight;}
while(sobra()&&fs>13&&n++<30){fs-=1;for(var i=0;i<cs.length;i++)cs[i].style.fontSize=fs+'px';}}
setInterval(function(){fill();verVotos();encuadrar();ajustarComentarios();if(window.__aullameRuleta)window.__aullameRuleta.tick();},250);
var gPausa=false,BG_VOL=0.07,bg=new Audio('/presentacion/musica.mp3'),bgPausa=false,bgPend=false,bgFade=0;bg.loop=true;bg.volume=0;
bg.addEventListener('loadedmetadata',function(){try{var t=parseFloat(sessionStorage.getItem('AULLAME_MUSICA_T'));if(t>0&&t<bg.duration)bg.currentTime=t;}catch(e){}});
function bgFadeTo(v,ms,fin){var v0=bg.volume,t0=performance.now(),id=++bgFade;(function f(){if(id!==bgFade)return;var t=Math.min(1,(performance.now()-t0)/ms);bg.volume=Math.max(0,Math.min(1,v0+(v-v0)*t));if(t<1)requestAnimationFrame(f);else if(fin)fin();})();}
function bgTick(){if(gPausa||bgPausa||bgPend||!bg.paused)return;bgPend=true;bg.play().then(function(){bgPend=false;bgFadeTo(BG_VOL,1500);}).catch(function(){bgPend=false;});}
function bgPausar(){bgPausa=true;bgFadeTo(0,500,function(){if(bgPausa)bg.pause();});}
function bgSeguir(){bgPausa=false;bgTick();}
setInterval(bgTick,400);window.__aullameBg=bg;
var SONG_SECS=10,song=null,songKey=null,np=null;
var gMul=1,gId=0,curI=null,gPausaI=null;
function gFade(v,ms,fin){var v0=gMul,t0=performance.now(),id=++gId;(function f(){if(id!==gId)return;var t=Math.min(1,(performance.now()-t0)/ms);gMul=v0+(v-v0)*t;if(t<1)requestAnimationFrame(f);else if(fin)fin();})();}
window.addEventListener('keydown',function(e){if(e.key!=='g'&&e.key!=='G')return;if(window.__aullameEdit&&window.__aullameEdit.activo())return;
gPausa=!gPausa;gPausaI=curI;
if(gPausa){bgFadeTo(0,700,function(){if(gPausa)bg.pause();});gFade(0,700,function(){if(gPausa&&song)song.pause();});}
else{if(song){song.play().catch(function(){});}else if(!bgPausa){if(bg.paused)bgTick();else bgFadeTo(BG_VOL,700);}gFade(1,700);}});
function npMostrar(txt){if(!txt)return;if(!np){np=document.createElement('div');np.id='aul-np';
np.style.cssText='position:fixed;left:28px;bottom:26px;z-index:2147482000;display:flex;align-items:center;gap:12px;max-width:44vw;padding:10px 18px 10px 14px;border-radius:999px;background:rgba(8,12,13,.72);border:1px solid rgba(232,200,116,.35);color:#ece7db;font:15px/1.25 Georgia,serif;backdrop-filter:blur(6px);opacity:0;transform:translateY(10px);transition:opacity .6s,transform .6s;pointer-events:none';
np.innerHTML='<span style="display:flex;gap:3px;align-items:flex-end;height:16px"><i></i><i></i><i></i></span><span style="display:flex;flex-direction:column;min-width:0"><b style="font:600 10px/1 sans-serif;letter-spacing:.22em;color:#e8c874;text-transform:uppercase;margin-bottom:4px">Sonando</b><span class="t" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></span></span>';
var st=document.createElement('style');st.textContent='#aul-np i{display:block;width:3px;background:#e8c874;border-radius:2px;animation:aulnp .9s ease-in-out infinite}#aul-np i:nth-child(2){animation-delay:.2s}#aul-np i:nth-child(3){animation-delay:.4s}@keyframes aulnp{0%,100%{height:4px}50%{height:16px}}';
document.head.appendChild(st);document.body.appendChild(np);}
np.querySelector('.t').textContent=txt;np.offsetWidth;np.style.opacity=1;np.style.transform='none';}
function npOcultar(){if(np){np.style.opacity=0;np.style.transform='translateY(10px)';}}
function stopSong(){npOcultar();if(!song)return;var a=song;song=null;songKey=null;bgSeguir();var v0=a.volume,t0=performance.now();
(function f(){var t=(performance.now()-t0)/600;a.volume=Math.max(0,v0*(1-t));if(t<1)requestAnimationFrame(f);else a.pause();})();}
var edS=document.createElement('script');edS.src='/ceremonia-edit.js';edS.onload=function(){window.__aullameEdit.precargar(fotosEdit());};(document.head||document.documentElement).appendChild(edS);
var ruS=document.createElement('script');ruS.src='/ceremonia-ruleta.js';(document.head||document.documentElement).appendChild(ruS);
var deS=document.createElement('script');deS.src='/ceremonia-desempate.js';(document.head||document.documentElement).appendChild(deS);
function fotosEdit(){var M=window.AULLAME_MIEMBROS||{},o=[];Object.keys(M).forEach(function(k){if(/^m[0-9]+$/.test(k)&&M[k]&&M[k].foto)o.push(M[k].foto);});return o;}
window.__aullamePaso=function(p,premio){
window.__aullamePasoActual={p:p,premio:premio};
if(window.__aullameRuleta)window.__aullameRuleta.paso(p.t==='ruleta');
curI=p.i;
// la pausa con G dura solo esa terna: al pasar a otro premio la música vuelve sola
if(gPausa&&p.i!==gPausaI){gPausa=false;gFade(1,700);if(!song&&!bgPausa){if(bg.paused)bgTick();else bgFadeTo(BG_VOL,700);}}
if(p.t==='edit'){stopSong();bgPausar();if(window.__aullameEdit)window.__aullameEdit.iniciar(fotosEdit(),function(){window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));});return;}
if(window.__aullameEdit&&window.__aullameEdit.activo()){window.__aullameEdit.detener();if(p.t!=='ganador')bgSeguir();}
if(p.t==='ganador'&&premio){
if(songKey===p.i&&song)return;
stopSong();
var M=window.AULLAME_MIEMBROS||{};tocar(M[premio.cancionDe]||M[premio.ganador],p.i,false);
}else if(p.t==='ruleta'||p.t==='cierre'){if(songKey!=='ruleta')stopSong();}
else if(p.t!=='segundo'&&p.t!=='final'){stopSong();}};
// toca la canción de un integrante (su tramo; entera desde el inicio si completa=true)
function tocar(x,key,completa){
if(!x||!x.cancion)return;
var a=new Audio(x.cancion);song=a;songKey=key;a.volume=0;
a.addEventListener('loadedmetadata',function(){if(song!==a)return;
var ini=Math.min(Number(x.cancionInicio)||0,Math.max(0,a.duration-1)),fin=Number(x.cancionFin);
var dur=completa?a.duration-ini:((fin>ini)?Math.min(fin,a.duration)-ini:SONG_SECS);dur=Math.max(3,dur);
a.currentTime=ini;
setTimeout(function(){if(song!==a)return;bgPausar();if(!gPausa)a.play().catch(function(){});npMostrar(x.cancionNombre||'');
(function f(){if(song!==a)return;var t=a.currentTime-ini;
a.volume=Math.max(0,Math.min(1,t/0.8,(dur-t)/1.5))*gMul;
if(t<dur&&!a.ended)requestAnimationFrame(f);else{a.pause();song=null;songKey=null;npOcultar();bgSeguir();}})();},completa?0:700);});}
// desempate en vivo: suena el tramo del ganador del desempate (sigue en el podio)
window.__aullameTocarId=function(id){var M=window.AULLAME_MIEMBROS||{},a=window.__aullamePasoActual;stopSong();tocar(M[id],a&&a.p?a.p.i:'des',false);};
// la ruleta: al frenar suena la canción del organizador y sigue hasta el final
window.__aullameTocarDe=function(nombre){var M=window.AULLAME_MIEMBROS||{};for(var k in M){if(M[k]&&String(M[k].nombre||'').toLowerCase()===String(nombre).toLowerCase()){stopSong();tocar(M[k],'ruleta',true);return;}}};
function ids(arr,key){return(arr&&arr.length)?arr:(key?String(key).split('+').filter(Boolean):[]);}
function joinN(n){return n.length<=1?(n[0]||''):n.slice(0,-1).join(', ')+' & '+n[n.length-1];}
window.__aullameParcial=function(premio,m,n,datos){
var T=((premio&&premio.tabla)||[]).slice().sort(function(a,b){return b.pos-a.pos;});n=n||3;
return{parcialFilas:T.map(function(r,k){var ver=k<n,num=ver||datos;return{pos:k+1,
nombre:ver?m(r.id).nombre:'???',dias:ver?(r.dias||''):(datos?'?':'·'),p:ver?r.p:(datos?'?':'·'),v:num?r.v:'·',wr:num?r.wr:'·',adj:num?r.adj:'·',
color:ver?'#ece7db':(datos?'#e8c874':'#6f8583'),op:num?'1':'.45',
anim:(ver&&!datos&&k===n-1)?'aw-up .6s both':((!ver&&datos)?'aw-up .7s both '+(0.2+(k-n)*0.5).toFixed(2)+'s':'none')};}),
parcialNota:datos?'Ya están los números… ¿quién es quién?':(T.length-n>0?(T.length-n===2?'Quedan el último y el anteúltimo…':'Quedan '+(T.length-n)+' por conocer…'):'')};};
// comentarios: siempre en UNA sola pantalla (hasta 8); la letra se achica para que entren
window.__aullameComPags=function(L){L=L||[];return L.length?[L.slice(0,8).map(function(x,k){return k;})]:[];};
window.__aullameVals=function(premio,m,paso){
var G=premio?ids(premio.ganadores,premio.ganador):[],S=premio?ids(premio.segundos,premio.segundo):[],T=premio?ids(premio.terceros,premio.tercero):[];
var big={1:470,2:380,3:310}[G.length]||250;
var u=Math.min(330,Math.floor(1300/Math.max(1,G.length+0.72*S.length+0.58*T.length)));
function fotos(list,size,podio,d0){return list.map(function(id,k){return{slotId:'foto-'+id,nombre:m(id).nombre,size:size+'px',podio:podio+'px',delay:(d0+k*0.15).toFixed(2)+'s'};});}
function vt(list){var V=premio&&premio.votos;if(!V||!list.length)return'';var n=V[list[0]];if(n==null)return'';return n+(n===1?' voto':' votos');}
// estadísticas: "dato | 1° | 2°" = fila de la comparación ("Puesto | …" = títulos); sin | = frase
var comp={cols:['1° puesto','2° puesto'],filas:[],frases:[]};
((premio&&premio.pistas)||[]).forEach(function(l){var c=String(l).split('|').map(function(x){return x.trim();});
if(c.length<2){comp.frases.push(String(l));return;}
if(/^(puesto|#)$/i.test(c[0])){comp.cols=[c[1]||'',c[2]||''];return;}comp.filas.push(c);});
var ROT=['-1.3deg','.9deg','-.5deg','1.2deg','.6deg','-1deg','1.1deg','-.7deg'],DX=['0px','22px','-14px','10px','-18px','6px','16px','-8px'];
return{
hayComparacion:comp.filas.length>0,compCol1:comp.cols[0],compCol2:comp.cols[1],
comparacionFilas:comp.filas.map(function(r,k){var oro=/ajustado/i.test(r[0]);return{dato:r[0],v1:r[1]||'',v2:r[2]||'',
color:oro?'#e8c874':'#ece7db',labelColor:oro?'#e8c874':'#8fa09e',peso:oro?'700':'400',tam:oro?'64px':'48px',delay:(0.5+k*0.35).toFixed(2)+'s'};}),
pistasLista:comp.frases.map(function(t,k){return{texto:t,delay:(0.8+comp.filas.length*0.35+k*1.2).toFixed(2)+'s'};}),
comPagina:(paso&&paso.pags>1)?((paso.pag+1)+' de '+paso.pags):'',
comentariosLista:(function(L){var mx=0;L.forEach(function(t){var s=String((t&&typeof t==='object')?t.texto:t);if(s.length>mx)mx=s.length;});var tot=0;L.forEach(function(t){tot+=String((t&&typeof t==='object')?t.texto:t).length;});var tam=L.length>4?Math.min(mx<=45?30:mx<=70?26:23,tot<=420?30:tot<=750?26:23):(tot<=500?30:tot<=900?28:26);return L.map(function(t,k){var o=(t&&typeof t==='object')?t:{texto:t},d=!!o.destacado;return{tam:tam+'px',texto:o.texto,rot:ROT[k],dx:DX[k],delay:(0.3+k*0.18).toFixed(2)+'s',caja:d?'border: 4px solid #f3d27a; background: rgba(232, 200, 116, .16); box-shadow: 0 0 46px rgba(243, 210, 122, .42), inset 0 0 22px rgba(243, 210, 122, .12); color: #fffaf0; font-weight: 600;':'border: 2px solid rgba(232, 200, 116, .42); background: rgba(10, 19, 21, .72); box-shadow: none; color: #bdb7ab;'};});})((function(){var L=(premio&&premio.comentarios)||[];if(paso&&paso.pags>1){var P=window.__aullameComPags(L)[paso.pag]||[];return P.map(function(k){return L[k];});}return L.slice(0,8);})()),
votos1:vt(G),votos2:vt(S),votos3:vt(T),
ganadoresFotos:fotos(G,big,u,0.1),
segundosFotos:fotos(S,0,Math.round(u*0.72),0.2),
tercerosFotos:fotos(T,0,Math.round(u*0.58),0.3),
haySegundo:S.length>0,hayTercero:T.length>0,
terceroNombre:joinN(T.map(function(id){return m(id).nombre;})),
podio1Titulo:G.length>1?'Ganadores':'Ganador',
podio2Titulo:S.length>1?'Segundos puestos':'Segundo puesto',
podio3Titulo:T.length>1?'Terceros puestos':'Tercer puesto',
ganadorFont:{1:'128px',2:'104px',3:'84px'}[G.length]||'70px',
palmaresFilas:Math.max(1,Math.ceil(((window.AULLAME_PREMIOS||[]).filter(function(x){return !x.mayor;}).length||7)/2)),
tablaFilas:(function(){var L=((premio&&premio.tabla)||[]).slice().sort(function(x,y){return (y.pos||0)-(x.pos||0);});
return L.map(function(r,k){
var perdio=r.dest==='perdio',top=k<3&&!perdio,peor=k===L.length-1;
return{pos:k+1,nombre:m(r.id).nombre,dias:r.dias||'',adj:r.adj||'',v:r.v,p:r.p,wr:r.wr,delay:(k*0.08).toFixed(2)+'s',
rowBg:peor?'rgba(192, 57, 43, .16)':(perdio?'rgba(192, 57, 43, .07)':(top?'rgba(46, 204, 113, .07)':'transparent')),
vBg:r.empate?'rgba(232, 200, 116, .16)':'transparent',vColor:r.empate?'#e8c874':'#ece7db',
wrBg:perdio?'rgba(192, 57, 43, .45)':(top?'rgba(46, 204, 113, .38)':'transparent'),
wrColor:perdio?'#ffd2cb':(top?'#d4ffe2':'#ece7db'),wrWeight:(perdio||top)?'700':'400'};});})(),
tablaNota:(premio&&premio.tablaNota)||''};};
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

// La plantilla y la lógica viven dentro de un string del bundle: comillas como \",
// saltos de línea como \n y "</" como "<\u002F". enc() pasa texto normal a ese formato.
const enc = (s) => s.split('"').join('\\"').split("\n").join("\\n").split("</").join("<\\u002F");

// Cambios de estructura (texto normal; se codifican con enc):
const TPL_PATCHES = [
  // ruleta del organizador 2027, antes del cierre
  { find: `pasos.push({ t: "cierre" });`, replace: `pasos.push({ t: "ruleta" }); pasos.push({ t: "cierre" });` },
  { find: `esPortada: t === "portada",`, replace: `esRuleta: t === "ruleta", esPortada: t === "portada",` },
  // comentarios en varias pantallas si no entran en una (paginado)
  { optional: true, find: `if (p.mayor) pasos.push({ t: "segundo", i }, ...(p.comentarios && p.comentarios.length ? [{ t: "comentarios", i }] : []), { t: "final", i });`, replace: `if (p.mayor) pasos.push({ t: "segundo", i }, ...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })), { t: "final", i });` },
  { optional: true, find: `else pasos.push({ t: "segundo", i }); if (p.tabla) pasos.push({ t: "tabla", i }); if (!p.mayor && p.comentarios && p.comentarios.length) pasos.push({ t: "comentarios", i });`, replace: `else pasos.push({ t: "segundo", i }); if (p.tabla) pasos.push({ t: "tabla", i }); if (!p.mayor) pasos.push(...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })));` },
  { optional: true, find: `...(window.__aullameVals ? window.__aullameVals(premio, m) : {}),`, replace: `...(window.__aullameVals ? window.__aullameVals(premio, m, paso) : {}),` },
  // El Cooked: lluvia de emojis y palabras en vez del confeti
  { optional: true, find: `/* sin campanita */ this.confeti();`, replace: `/* sin campanita */ if (p.i != null && PREMIOS[p.i] && PREMIOS[p.i].shitpost && window.__aullameLluvia) window.__aullameLluvia(); else this.confeti();` },
  // pantalla de cierre
  { find: `both;">Se apaga el reflector`, replace: `both;">Se cierra el año 2026` },
  { find: `Gracias por un año de anécdotas impresentables. Nos vemos en la III Edición.`, replace: `Gracias por un año increíble. Nos vemos en la III Edición, 2027.` },
  // pie de la pantalla final de ganadores
  { find: `(premio ? premio.nombre : "Palmarés")`, replace: `(premio ? premio.nombre : "Aullame Awards 2026")` },
  // sin la campanita (fanfarria) al salir el ganador: suena directo la canción de cada uno
  { find: `this.fanfarria();
      this.confeti();`, replace: `/* sin campanita */ if (p.i != null && PREMIOS[p.i] && PREMIOS[p.i].shitpost && window.__aullameLluvia) window.__aullameLluvia(); else this.confeti();` },
  // El Cooked: después del 3-2-1 corre el edit shitpost y recién ahí el ganador
  { optional: true, find: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }, { t: "ganador", i });`,
    replace: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });` },
  // migraciones desde parches anteriores (si no están, se saltean)
  { optional: true, find: `pasos.push({ t: "placa", i }); if (p.pistas && p.pistas.length) pasos.push({ t: "pistas", i }); if (p.tabla && p.tabla.length > 4) for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });`,
    replace: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });` },
  { optional: true, find: `...(window.__aullameParcial ? window.__aullameParcial(premio, m, paso.n) : {}),`, replace: `...(window.__aullameParcial ? window.__aullameParcial(premio, m, paso.n, paso.datos) : {}),` },
  { optional: true, find: `pasos.push({ t: "placa", i }); if (p.pistas && p.pistas.length) pasos.push({ t: "pistas", i }); pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });`,
    replace: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });` },
  { optional: true, find: `pasos.push({ t: "placa", i }, { t: "suspenso", i }, { t: "ganador", i });`,
    replace: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });` },
  { optional: true, find: `if (p.mayor) pasos.push({ t: "segundo", i }, { t: "final", i });`,
    replace: `if (p.mayor) pasos.push({ t: "segundo", i }, ...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })), { t: "final", i });` },
  { optional: true, find: `else pasos.push({ t: "segundo", i }); if (p.tabla) pasos.push({ t: "tabla", i });`,
    replace: `else pasos.push({ t: "segundo", i }); if (p.tabla) pasos.push({ t: "tabla", i }); if (!p.mayor) pasos.push(...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })));` },
  // clic en la mitad izquierda vuelve un paso, en la derecha avanza (como en la presentación)
  { find: "avanzar: this.avanzar,", replace: "avanzar: (e) => (e && e.clientX != null && e.clientX < window.innerWidth / 2 ? this.retroceder() : this.avanzar())," },
  { find: 'if (e.key === "ArrowLeft") {', replace: 'if (e.key === "ArrowLeft" || e.key === "Backspace" || e.key === "PageUp") {' },
  // no hay ternados: placa → suspenso → ganador → podio (el mayor, además, cierra con su final)
  { find: `pasos.push({ t: "placa", i }, { t: "nominados", i }, { t: "suspenso", i }, { t: "ganador", i });`,
    replace: `pasos.push({ t: "placa", i }); const conTabla = p.tabla && p.tabla.length > 4; if (p.pistas && p.pistas.length && !conTabla) pasos.push({ t: "pistas", i }); if (conTabla) { for (let n = 3; n <= p.tabla.length - 2; n++) pasos.push({ t: "tablaParcial", i, n }); pasos.push({ t: "tablaParcial", i, n: p.tabla.length - 2, datos: true }); } pasos.push({ t: "suspenso", i }); if (p.shitpost) pasos.push({ t: "edit", i }); pasos.push({ t: "ganador", i });` },
  { find: `if (p.mayor) pasos.push({ t: "final", i });`,
    replace: `if (p.mayor) pasos.push({ t: "segundo", i }, ...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })), { t: "final", i });` },
  // premios con tabla (ej: El Choto): pantalla extra con el ranking completo tras el podio
  { find: `else pasos.push({ t: "segundo", i });`,
    replace: `else pasos.push({ t: "segundo", i }); if (p.tabla) pasos.push({ t: "tabla", i }); if (!p.mayor) pasos.push(...(window.__aullameComPags ? window.__aullameComPags(p.comentarios) : (p.comentarios && p.comentarios.length ? [null] : [])).map((pag, k, all) => ({ t: "comentarios", i, pag: k, pags: all.length })));` },
  { find: `esCierre: t === "cierre",`,
    replace: `esCierre: t === "cierre", esTabla: t === "tabla",` },
  { find: `esTabla: t === "tabla",`, replace: `esTabla: t === "tabla", esPistas: t === "pistas", esComentarios: t === "comentarios",` },
  { find: `esComentarios: t === "comentarios",`, replace: `esComentarios: t === "comentarios", esTablaParcial: t === "tablaParcial", ...(window.__aullameParcial ? window.__aullameParcial(premio, m, paso.n, paso.datos) : {}),` },
  // valores extra para las plantillas (fotos de todos los empatados, tercer puesto, títulos)
  { find: `ganadorSlot: premio ? "foto-" + premio.ganador : "",`,
    replace: `...(window.__aullameVals ? window.__aullameVals(premio, m, paso) : {}), ganadorSlot: premio ? "foto-" + premio.ganador : "",` },
  // pantalla del ganador: una foto por cada ganador (empate → todas)
  { find: `        <div style="width: 470px; height: 470px; border: 1px solid #e8c874; padding: 14px; background: #0a1315; box-shadow: 0 0 90px rgba(233, 200, 116, .22); animation: aw-in .8s .1s both;">
          <image-slot id="{{ ganadorSlot }}" shape="rect" placeholder="{{ ganadorNombre }}"></image-slot>
        </div>`,
    replace: `        <div style="display: flex; justify-content: center; gap: 36px;">
          <sc-for list="{{ ganadoresFotos }}" as="g" hint-placeholder-count="1">
            <div style="width: {{ g.size }}; height: {{ g.size }}; border: 1px solid #e8c874; padding: 14px; background: #0a1315; box-shadow: 0 0 90px rgba(233, 200, 116, .22); animation: aw-in .8s both; animation-delay: {{ g.delay }};">
              <image-slot id="{{ g.slotId }}" shape="rect" placeholder="{{ g.nombre }}"></image-slot>
            </div>
          </sc-for>
        </div>` },
  { find: `font-size: 128px; line-height: 1; margin: 0; animation: aw-up .8s .25s both;`,
    replace: `font-size: {{ ganadorFont }}; line-height: 1; margin: 0; text-align: center; max-width: 1700px; animation: aw-up .8s .25s both;` },
];

// Pantalla "segundo" → PODIO (1°, 2° y 3° con todas las fotos de los empatados).
// Se reemplaza el bloque entero, desde su <sc-if> hasta el del palmarés.
const PODIO_START = `<sc-if value="{{ esSegundo }}"`;
const PODIO_END = `<sc-if value="{{ esRecuento }}"`;
const podioCol = (titulo, color, lista, borde, sombra, nombre, fs, delay, votos) => `
          <div style="display: flex; flex-direction: column; align-items: center; gap: 20px; animation: aw-up .7s ${delay} both;">
            <div style="font-size: 24px; letter-spacing: .3em; text-transform: uppercase; color: ${color};">{{ ${titulo} }}</div>
            <div style="display: flex; gap: 16px;">
              <sc-for list="{{ ${lista} }}" as="f" hint-placeholder-count="1">
                <div style="width: {{ f.podio }}; height: {{ f.podio }}; border: 1px solid ${borde}; padding: 10px; background: #0a1315;${sombra}">
                  <image-slot id="{{ f.slotId }}" shape="rect" placeholder="{{ f.nombre }}"></image-slot>
                </div>
              </sc-for>
            </div>
            <div style="font-family: var(--font-heading); font-size: ${fs}; line-height: 1.05; text-align: center; max-width: 640px; color: ${color === "#e8c874" ? "#ece7db" : color};">{{ ${nombre} }}</div>
            <div class="aul-votos" style="display: none; font-size: 30px; letter-spacing: .18em; text-transform: uppercase; color: #2fd0c4; animation: aw-up .4s both;">{{ ${votos} }}</div>
          </div>`;
const PODIO = `<sc-if value="{{ esSegundo }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 56px;">
        <div style="font-size: 26px; letter-spacing: .42em; text-transform: uppercase; color: #e8c874;">{{ premioNombre }}</div>
        <div style="display: flex; align-items: flex-end; justify-content: center; gap: 80px;">${
          podioCol("podio1Titulo", "#e8c874", "ganadoresFotos", "#e8c874", " box-shadow: 0 0 70px rgba(233, 200, 116, .18);", "ganadorNombre", "60px", "0s", "votos1")}
          <sc-if value="{{ haySegundo }}" hint-placeholder-val="{{ true }}">${
          podioCol("podio2Titulo", "#8fa09e", "segundosFotos", "rgba(47, 208, 196, .35)", "", "segundoNombre", "44px", ".2s", "votos2")}
          </sc-if>
          <sc-if value="{{ hayTercero }}" hint-placeholder-val="{{ true }}">${
          podioCol("podio3Titulo", "#6f8583", "tercerosFotos", "rgba(143, 160, 158, .3)", "", "terceroNombre", "36px", ".35s", "votos3")}
          </sc-if>
        </div>
      </div>
    </sc-if>

    `;

// Palmarés en DOS columnas compactas (con 15+ premios la lista original no entra en pantalla).
const RECUENTO_START = `<sc-if value="{{ esRecuento }}"`;
const RECUENTO_END = `<sc-if value="{{ esFinal }}"`;
const RECUENTO = `<sc-if value="{{ esRecuento }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 34px; padding: 0 150px;">
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div style="font-size: 22px; letter-spacing: .42em; text-transform: uppercase; color: #2fd0c4;">Aullame Awards 2026</div>
          <h3 style="font-family: var(--font-heading); font-weight: 400; font-size: 72px; line-height: 1; margin: 0;">Los ganadores de la noche</h3>
        </div>
        <div style="display: grid; grid-auto-flow: column; grid-template-rows: repeat({{ palmaresFilas }}, auto); grid-template-columns: 1fr 1fr; column-gap: 90px;">
          <sc-for list="{{ palmares }}" as="p" hint-placeholder-count="7">
            <div style="display: flex; align-items: baseline; gap: 22px; padding: 13px 0; border-bottom: 1px solid rgba(233, 200, 116, .18); animation: aw-up .6s both; animation-delay: {{ p.delay }};">
              <div style="font-family: var(--font-heading); font-size: 24px; color: #2fd0c4; width: 44px; flex: none; font-feature-settings: 'tnum';">{{ p.num }}</div>
              <div style="font-size: 26px; color: #8fa09e; flex: none;">{{ p.categoria }}</div>
              <div style="font-family: var(--font-heading); font-size: 32px; flex: 1; text-align: right; line-height: 1.15;">{{ p.ganador }}</div>
            </div>
          </sc-for>
        </div>
      </div>
    </sc-if>

    `;

// Pantalla "tabla": ranking completo del premio (peor → mejor en El Choto) con el desempate
// coloreado. Se inserta antes del cierre; solo se muestra si el premio trae "tabla".
const TABLA_BEFORE = `<sc-if value="{{ esCierre }}"`;
const tcell = (w) => `font-size: 28px; text-align: center; padding: 4px 0; border-radius: 8px;${w}`;
const TABLA = `<sc-if value="{{ esTabla }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 20px; padding: 0 200px 70px;">
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div style="font-size: 22px; letter-spacing: .42em; text-transform: uppercase; color: #2fd0c4;">{{ premioNombre }} · la tabla completa</div>
          <h3 style="font-family: var(--font-heading); font-weight: 400; font-size: 56px; line-height: 1; margin: 0;">Del primero al último</h3>
        </div>
        <div style="display: flex; flex-direction: column;">
          <div style="display: grid; grid-template-columns: 64px 1fr 140px 130px 130px 130px 170px; padding: 0 18px 10px; font-size: 18px; letter-spacing: .2em; text-transform: uppercase; color: #8fa09e; border-bottom: 1px solid rgba(233, 200, 116, .35);">
            <div>#</div><div>Participante</div><div style="text-align: center;">Juntadas</div><div style="text-align: center;">Partidas</div><div style="text-align: center;">Victorias</div><div style="text-align: center;">WR%</div><div style="text-align: center; color: #e8c874;">Ajustado ▾</div>
          </div>
          <sc-for list="{{ tablaFilas }}" as="r" hint-placeholder-count="8">
            <div style="display: grid; grid-template-columns: 64px 1fr 140px 130px 130px 130px 170px; align-items: center; padding: 6px 18px; border-bottom: 1px solid rgba(233, 200, 116, .14); background: {{ r.rowBg }}; animation: aw-up .5s both; animation-delay: {{ r.delay }};">
              <div style="font-family: var(--font-heading); font-size: 30px; color: #2fd0c4; font-feature-settings: 'tnum';">{{ r.pos }}</div>
              <div style="font-family: var(--font-heading); font-size: 36px; line-height: 1.1;">{{ r.nombre }}</div>
              <div style="${tcell(" color: #8fa09e;")}">{{ r.dias }}</div>
              <div style="${tcell(" color: #8fa09e;")}">{{ r.p }}</div>
              <div style="${tcell(" color: #ece7db;")}">{{ r.v }}</div>
              <div style="${tcell(" color: #ece7db;")}">{{ r.wr }}</div>
              <div style="${tcell(" background: {{ r.wrBg }}; color: {{ r.wrColor }}; font-weight: 700; box-shadow: inset 0 0 0 1px rgba(232, 200, 116, .4);")}">{{ r.adj }}</div>
            </div>
          </sc-for>
        </div>
        <div style="display: flex; gap: 34px; font-size: 21px; color: #8fa09e;">
          <span><span style="display: inline-block; width: 18px; height: 18px; border-radius: 4px; box-shadow: inset 0 0 0 2px rgba(232, 200, 116, .75); vertical-align: middle; margin-right: 10px;"></span>Ajustado = WR% corregido por cantidad de partidas · define el orden</span>
          <span><span style="display: inline-block; width: 18px; height: 18px; border-radius: 4px; background: rgba(46, 204, 113, .8); vertical-align: middle; margin-right: 10px;"></span>Los mejores</span>
          <span><span style="display: inline-block; width: 18px; height: 18px; border-radius: 4px; background: rgba(192, 57, 43, .8); vertical-align: middle; margin-right: 10px;"></span>Podio</span>
        </div>
        <p style="font-size: 22px; color: #e8c874; margin: 0; line-height: 1.4;">{{ tablaNota }}</p>
      </div>
    </sc-if>

    `;

// Estadísticas antes del ganador (premios por datos) y comentarios anónimos después del podio.
// Se insertan antes de la tabla: orden en el html = PISTAS, COMENTARIOS, TABLA, CIERRE.
const PISTAS_START = `<sc-if value="{{ esPistas }}"`;
const COMENT_START = `<sc-if value="{{ esComentarios }}"`;
const TABLA_START = `<sc-if value="{{ esTabla }}"`;
const PISTAS = `<sc-if value="{{ esPistas }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 56px; padding: 0 180px;">
        <div style="display: flex; flex-direction: column; gap: 14px; align-items: center;">
          <div style="font-size: 24px; letter-spacing: .42em; text-transform: uppercase; color: #2fd0c4;">{{ premioNombre }} · los números</div>
          <h3 style="font-family: var(--font-heading); font-weight: 400; font-size: 72px; line-height: 1; margin: 0;">Antes de conocer al ganador…</h3>
        </div>
        <sc-if value="{{ hayComparacion }}" hint-placeholder-val="{{ true }}">
          <div style="display: flex; flex-direction: column; width: 1150px;">
            <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; padding: 0 26px 14px; border-bottom: 1px solid rgba(233, 200, 116, .45);">
              <div></div>
              <div style="font-size: 24px; letter-spacing: .28em; text-transform: uppercase; text-align: center; color: #8fa09e;">{{ compCol1 }}</div>
              <div style="font-size: 24px; letter-spacing: .28em; text-transform: uppercase; text-align: center; color: #8fa09e;">{{ compCol2 }}</div>
            </div>
            <sc-for list="{{ comparacionFilas }}" as="r" hint-placeholder-count="5">
              <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; align-items: center; padding: 14px 26px; border-bottom: 1px solid rgba(233, 200, 116, .14); animation: aw-up .7s both; animation-delay: {{ r.delay }};">
                <div style="font-size: 30px; color: {{ r.labelColor }}; font-weight: {{ r.peso }};">{{ r.dato }}</div>
                <div style="font-family: var(--font-heading); font-size: {{ r.tam }}; line-height: 1; text-align: center; color: {{ r.color }};">{{ r.v1 }}</div>
                <div style="font-family: var(--font-heading); font-size: {{ r.tam }}; line-height: 1; text-align: center; color: {{ r.color }};">{{ r.v2 }}</div>
              </div>
            </sc-for>
          </div>
        </sc-if>
        <div style="display: flex; flex-direction: column; gap: 30px; align-items: center;">
          <sc-for list="{{ pistasLista }}" as="p" hint-placeholder-count="4">
            <div style="display: flex; align-items: center; gap: 30px; animation: aw-up .9s both; animation-delay: {{ p.delay }};">
              <span style="width: 54px; height: 1px; background: #e8c874; flex: none;"></span>
              <span style="font-family: var(--font-heading); font-size: 50px; line-height: 1.15; text-align: center; color: #ece7db;">{{ p.texto }}</span>
              <span style="width: 54px; height: 1px; background: #e8c874; flex: none;"></span>
            </div>
          </sc-for>
        </div>
      </div>
    </sc-if>

    `;
const COMENT = `<sc-if value="{{ esComentarios }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 46px; padding: 0 170px 30px;">
        <div style="display: flex; flex-direction: column; gap: 12px; align-items: center;">
          <div style="font-size: 22px; letter-spacing: .42em; text-transform: uppercase; color: #2fd0c4;">{{ premioNombre }}</div>
          <h3 style="font-family: var(--font-heading); font-weight: 400; font-style: italic; font-size: 66px; line-height: 1; margin: 0;">Comentarios que dejaron</h3>
          <div style="font-size: 20px; letter-spacing: .32em; text-transform: uppercase; color: #8fa3a1; min-height: 20px;">{{ comPagina }}</div>
        </div>
        <div data-aulcomgrid="1" style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 76px; row-gap: 26px; align-items: center;">
          <sc-for list="{{ comentariosLista }}" as="c" hint-placeholder-count="8">
            <div style="transform: rotate({{ c.rot }}) translateX({{ c.dx }});">
              <div data-aulcom="1" style="padding: .62em 1.05em; min-height: 2.7em; display: flex; align-items: center; font-size: {{ c.tam }}; line-height: 1.28; overflow-wrap: anywhere; word-break: break-word; font-style: italic; animation: aw-up .6s both; animation-delay: {{ c.delay }}; {{ c.caja }}"><span>“{{ c.texto }}”</span></div>
            </div>
          </sc-for>
        </div>
      </div>
    </sc-if>

    `;

// El Choto: antes del ganador, la tabla se revela fila por fila del mejor al peor.
// Arranca con los 3 mejores; los que faltan se ven como "???". Cuando solo quedan
// el último y el anteúltimo, el siguiente clic pasa a la cuenta regresiva.
const PARCIAL_START = `<sc-if value="{{ esTablaParcial }}"`;
const pcell = (extra) => `font-size: 28px; text-align: center; padding: 4px 0;${extra}`;
const PARCIAL = `<sc-if value="{{ esTablaParcial }}" hint-placeholder-val="{{ true }}">
      <div style="position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: 22px; padding: 0 200px 60px;">
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <div style="font-size: 22px; letter-spacing: .42em; text-transform: uppercase; color: #2fd0c4;">{{ premioNombre }} · la tabla</div>
          <h3 style="font-family: var(--font-heading); font-weight: 400; font-size: 56px; line-height: 1; margin: 0;">Del mejor… al peor</h3>
        </div>
        <div style="display: flex; flex-direction: column;">
          <div style="display: grid; grid-template-columns: 64px 1fr 140px 130px 130px 130px 170px; padding: 0 18px 10px; font-size: 18px; letter-spacing: .2em; text-transform: uppercase; color: #8fa09e; border-bottom: 1px solid rgba(233, 200, 116, .35);">
            <div>#</div><div>Participante</div><div style="text-align: center;">Juntadas</div><div style="text-align: center;">Partidas</div><div style="text-align: center;">Victorias</div><div style="text-align: center;">WR%</div><div style="text-align: center; color: #e8c874;">Ajustado</div>
          </div>
          <sc-for list="{{ parcialFilas }}" as="r" hint-placeholder-count="8">
            <div style="display: grid; grid-template-columns: 64px 1fr 140px 130px 130px 130px 170px; align-items: center; padding: 6px 18px; border-bottom: 1px solid rgba(233, 200, 116, .14); opacity: {{ r.op }}; animation: {{ r.anim }};">
              <div style="font-family: var(--font-heading); font-size: 30px; color: #2fd0c4; font-feature-settings: 'tnum';">{{ r.pos }}</div>
              <div style="font-family: var(--font-heading); font-size: 36px; line-height: 1.1; color: {{ r.color }};">{{ r.nombre }}</div>
              <div style="${pcell(" color: #8fa09e;")}">{{ r.dias }}</div>
              <div style="${pcell(" color: #8fa09e;")}">{{ r.p }}</div>
              <div style="${pcell(" color: #ece7db;")}">{{ r.v }}</div>
              <div style="${pcell(" color: #ece7db;")}">{{ r.wr }}</div>
              <div style="${pcell(" color: #e8c874; font-weight: 700;")}">{{ r.adj }}</div>
            </div>
          </sc-for>
        </div>
        <p style="font-size: 24px; color: #e8c874; margin: 0; font-style: italic;">{{ parcialNota }}</p>
      </div>
    </sc-if>

    `;

// Ruleta del organizador del año que viene (la dibuja public/ceremonia-ruleta.js)
const RULETA_START = `<sc-if value="{{ esRuleta }}"`;
const RULETA = `<sc-if value="{{ esRuleta }}" hint-placeholder-val="{{ true }}">
      <div data-aulruleta="1" style="position: absolute; inset: 0;"></div>
    </sc-if>

    `;

// pone (o actualiza) un bloque que va justo antes de "antes"
function bloque(html, inicio, contenido, antes, nombre) {
  if (html.includes(enc(contenido))) { console.log(`   = ya aplicado: ${nombre}`); return html; }
  const a = html.indexOf(enc(inicio));
  if (a >= 0) {
    const b = html.indexOf(enc(antes), a);
    console.log(`   + actualizado: ${nombre}`);
    return html.slice(0, a) + enc(contenido) + html.slice(b);
  }
  const b = html.indexOf(enc(antes));
  if (b < 0) { console.error(`❌ No encontré dónde poner: ${nombre}`); process.exit(1); }
  console.log(`   + aplicado: ${nombre}`);
  return html.slice(0, b) + enc(contenido) + html.slice(b);
}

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
    html = html.replace(find, () => replace); // solo la primera ocurrencia
    console.log(`   + aplicado: ${find}`);
  }

  // 1b) Cambios de estructura en la plantilla/lógica (texto codificado del bundle)
  for (const p of TPL_PATCHES) {
    const find = enc(p.find), replace = enc(p.replace);
    if (html.includes(replace)) { console.log(`   = ya aplicado: ${p.find.trim().slice(0, 60)}…`); continue; }
    if (!html.includes(find)) {
      if (p.optional) continue;
      console.error(`❌ No encontré en la plantilla:\n   ${p.find.trim().slice(0, 120)}\n   ¿Cambió el diseño exportado?`);
      process.exit(1);
    }
    html = html.replace(find, () => replace);
    console.log(`   + aplicado: ${p.find.trim().slice(0, 60)}…`);
  }

  // 1c) Pantalla de podio (reemplaza el bloque "segundo" completo)
  const a = html.indexOf(enc(PODIO_START)), b = html.indexOf(enc(PODIO_END));
  if (a < 0 || b < a) { console.error("❌ No encontré la pantalla de segundo puesto en la plantilla."); process.exit(1); }
  if (html.slice(a, b) === enc(PODIO)) console.log("   = ya aplicado: podio");
  else { html = html.slice(0, a) + enc(PODIO) + html.slice(b); console.log("   + aplicado: podio (1°, 2° y 3°)"); }

  // 1e) Pantalla de tabla (antes del cierre)
  if (html.includes(enc(TABLA))) console.log("   = ya aplicado: tabla");
  else if (html.includes(enc(`<sc-if value="{{ esTabla }}"`))) {
    // versión anterior de la tabla: reemplazarla entera
    const ta = html.indexOf(enc(`<sc-if value="{{ esTabla }}"`)), tb = html.indexOf(enc(TABLA_BEFORE));
    html = html.slice(0, ta) + enc(TABLA) + html.slice(tb); console.log("   + actualizado: tabla");
  } else {
    const tb = html.indexOf(enc(TABLA_BEFORE));
    if (tb < 0) { console.error("❌ No encontré la pantalla de cierre en la plantilla."); process.exit(1); }
    html = html.slice(0, tb) + enc(TABLA) + html.slice(tb); console.log("   + aplicado: tabla (ranking completo)");
  }

  // 1f) Estadísticas (premios por datos) y comentarios: antes de la tabla
  html = bloque(html, COMENT_START, COMENT, TABLA_START, "comentarios");
  html = bloque(html, PISTAS_START, PISTAS, COMENT_START, "estadísticas antes del ganador");
  html = bloque(html, PARCIAL_START, PARCIAL, PISTAS_START, "tabla que se revela fila por fila");
  html = bloque(html, RULETA_START, RULETA, TABLA_BEFORE, "ruleta del organizador 2027");

  // 1d) Palmarés en dos columnas
  const ra = html.indexOf(enc(RECUENTO_START)), rb = html.indexOf(enc(RECUENTO_END));
  if (ra < 0 || rb < ra) { console.error("❌ No encontré la pantalla del palmarés en la plantilla."); process.exit(1); }
  if (html.slice(ra, rb) === enc(RECUENTO)) console.log("   = ya aplicado: palmarés");
  else { html = html.slice(0, ra) + enc(RECUENTO) + html.slice(rb); console.log("   + aplicado: palmarés en dos columnas"); }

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
