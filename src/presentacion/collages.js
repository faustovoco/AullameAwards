// Diseños de collage para el recap del año: uno distinto por mes.
// Coordenadas en px sobre el escenario de 1920×1080 (la franja de abajo, y > 980,
// queda libre para la línea de tiempo de los meses).
//
// slot: { x, y, w, h, r (rotación °), style, prefer, youtube, z, caption }
//   style:  "frame" (marco con filo dorado) · "polaroid" · "film" (fotograma de cine)
//           "round" (circular) · "screen" (pantalla 16:9) · "bleed" (foto de fondo a sangre)
//   prefer: "video" → si el mes tiene videos, va acá
//   youtube: true → espacio para un video de YouTube
// title: { x, y, w, align } posición del bloque "01 · Enero · título del mes"

const mosaico = {
  nombre: "Mosaico",
  title: { x: 120, y: 130, w: 540, align: "left" },
  slots: [
    { x: 720, y: 80, w: 760, h: 510, prefer: "video" },
    { x: 1510, y: 80, w: 290, h: 245 },
    { x: 1510, y: 345, w: 290, h: 245 },
    { x: 120, y: 500, w: 560, h: 420 },
    { x: 720, y: 620, w: 370, h: 300 },
    { x: 1110, y: 620, w: 690, h: 300 },
  ],
};

const espejar = (l, nombre) => ({
  nombre,
  title: { ...l.title, x: 1920 - l.title.x - l.title.w, align: "right" },
  slots: l.slots.map((s) => ({ ...s, x: 1920 - s.x - s.w, r: s.r ? -s.r : 0 })),
});

export const LAYOUTS = [
  // ENERO
  mosaico,
  // FEBRERO
  {
    nombre: "Polaroids",
    title: { x: 1310, y: 330, w: 520, align: "left" },
    slots: [
      [110, 110, -7], [470, 70, 4], [830, 130, -3], [170, 520, 5], [540, 490, -6], [900, 540, 3],
    ].map(([x, y, r], i) => ({ x, y, w: 330, h: 390, r, style: "polaroid", z: i + 1 })),
  },
  // MARZO
  {
    nombre: "Tira de cine",
    title: { x: 120, y: 110, w: 1000, align: "left" },
    strip: { y: 440, h: 470, drift: -320 },
    slots: [140, 540, 940, 1340, 1740].map((x, i) => ({ x, y: 475, w: 360, h: 400, style: "film", prefer: i === 2 ? "video" : undefined })),
  },
  // ABRIL
  {
    nombre: "Pantalla",
    title: { x: 120, y: 140, w: 440, align: "left" },
    slots: [
      { x: 620, y: 110, w: 1180, h: 664, style: "screen", youtube: true },
      { x: 120, y: 560, w: 220, h: 300, r: -4 },
      { x: 360, y: 610, w: 220, h: 300, r: 5 },
    ],
  },
  // MAYO
  {
    nombre: "Historias",
    title: { x: 120, y: 150, w: 430, align: "left" },
    slots: [[640, 120], [954, 250], [1268, 140], [1582, 270]].map(([x, y], i) => ({
      x, y, w: 290, h: 515, prefer: i === 1 ? "video" : undefined,
    })),
  },
  // JUNIO
  {
    nombre: "Bento",
    title: { x: 120, y: 120, w: 440, align: "left" },
    slots: [
      { x: 600, y: 80, w: 796, h: 414, prefer: "video" },
      { x: 1408, y: 80, w: 392, h: 414 },
      { x: 600, y: 506, w: 392, h: 414 },
      { x: 1004, y: 506, w: 392, h: 414 },
      { x: 1408, y: 506, w: 392, h: 201 },
      { x: 1408, y: 719, w: 392, h: 201 },
    ],
  },
  // JULIO
  {
    nombre: "Cascada",
    title: { x: 1150, y: 110, w: 650, align: "right" },
    slots: [[100, 90, -3], [380, 250, 2], [660, 410, -2], [940, 570, 3], [1240, 600, -1]].map(([x, y, r], i) => ({
      x, y, w: 460, h: 320, r, z: i + 1, prefer: i === 2 ? "video" : undefined,
    })),
  },
  // AGOSTO
  {
    nombre: "Órbita",
    title: { x: 120, y: 110, w: 520, align: "left" },
    slots: [
      { x: 760, y: 170, w: 640, h: 640, style: "round", prefer: "video", z: 2 },
      ...[[1170, 30, -6], [1440, 150, 5], [1560, 450, -4], [1430, 720, 3], [560, 700, 6], [440, 440, -3]].map(([x, y, r]) => ({
        x, y, w: 230, h: 230, r, z: 3,
      })),
    ],
  },
  // SEPTIEMBRE
  {
    nombre: "Pantalla completa",
    title: { x: 120, y: 560, w: 900, align: "left" },
    slots: [
      { x: 0, y: 0, w: 1920, h: 1080, style: "bleed", z: 0 },
      { x: 1380, y: 110, w: 400, h: 280, r: 3, z: 2 },
      { x: 1430, y: 420, w: 380, h: 260, r: -3, z: 2 },
      { x: 1360, y: 710, w: 420, h: 230, r: 2, z: 2 },
    ],
  },
  // OCTUBRE
  espejar(mosaico, "Mosaico espejado"),
  // NOVIEMBRE
  {
    nombre: "Constelación",
    title: { x: 560, y: 380, w: 800, align: "center" },
    slots: [
      [90, 80, -5], [430, 60, 3], [1240, 70, -4], [1570, 90, 5], [70, 420, 4],
      [1590, 420, -3], [130, 730, -2], [520, 750, 5], [1260, 740, -5], [1600, 720, 3],
    ].map(([x, y, r], i) => ({ x, y, w: 260, h: 200, r, z: i + 1, prefer: i === 4 ? "video" : undefined })),
  },
];
