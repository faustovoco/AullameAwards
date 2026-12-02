// Música de fondo de la presentación: en la portada suena fuerte, en el resto bajita.
// Siempre en loop (nunca pasa de slide sola). Si suena un video (mouse encima o
// abierto en el visor) se pausa en el segundo en que estaba y después sigue.
import { gsap } from "gsap";

const VOL = { portada: 1, resto: 0.12 };

export function crearMusica(src) {
  const a = new Audio(src);
  a.preload = "auto";
  a.loop = true;
  let modo = "portada", activa = false;
  const motivos = new Set(); // por qué está pausada (hover, visor)
  const vol = { v: 0 };
  const fundir = (hasta, dur = 1.2, fin) =>
    gsap.to(vol, { v: hasta, duration: dur, ease: "sine.inOut", overwrite: true,
      onUpdate: () => { a.volume = Math.max(0, Math.min(1, vol.v)); }, onComplete: fin });

  return {
    estado: () => ({ sonando: !a.paused, volumen: +a.volume.toFixed(2), segundo: +a.currentTime.toFixed(1), modo, pausas: [...motivos] }),
    // necesita un clic previo del usuario (si no, el navegador no deja sonar)
    async iniciar() {
      activa = true;
      vol.v = 0; a.volume = 0;
      await a.play();
      fundir(VOL[modo], 1.5);
    },
    setModo(m) {
      if (m === modo) return;
      modo = m;
      if (activa && !motivos.size) fundir(VOL[modo], 1.6);
    },
    pausar(motivo) {
      motivos.add(motivo);
      gsap.killTweensOf(vol);
      a.pause();
    },
    reanudar(motivo) {
      motivos.delete(motivo);
      if (!activa || motivos.size || !a.paused) return;
      vol.v = 0; a.volume = 0;
      a.play().then(() => fundir(VOL[modo], .8)).catch(() => {});
    },
    detener() {
      activa = false;
      fundir(0, .8, () => a.pause());
    },
    // el segundo en que va (la ceremonia sigue la canción desde ahí, bajita)
    guardarSegundo() { try { sessionStorage.setItem("AULLAME_MUSICA_T", String(a.currentTime)); } catch {} },
  };
}
