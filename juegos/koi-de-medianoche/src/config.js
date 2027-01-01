// Configuración central de Koi de Medianoche: El Despertar del Jardín de la Luna.
// Todas las coordenadas son del mundo 3D (X, Z sobre el estanque, Y = altura).

export const WORLD_RADIUS = 62
export const WATER_LEVEL = 0
export const SAVE_KEY = 'koi-jardin-v3'
export const LEGACY_KEY = 'koi-jardin-v2'

export const QUALITY = {
  low: { dpr: 1, shadows: false, waterSeg: 24, particles: 90, fish: 10, shadowsAI: 3, antialias: false, fogNear: 18, fogFar: 78 },
  medium: { dpr: 1.35, shadows: false, waterSeg: 40, particles: 180, fish: 18, shadowsAI: 5, antialias: true, fogNear: 22, fogFar: 95 },
  high: { dpr: 1.8, shadows: true, waterSeg: 64, particles: 320, fish: 26, shadowsAI: 7, antialias: true, fogNear: 26, fogFar: 115 },
}

export const ZONES = [
  { id: 'luna', name: 'Estanque de la Luna', x: 0, z: 0, radius: 24, tint: 0x12304a, ambient: 0.9 },
  { id: 'bosque', name: 'Bosque Sumergido', x: -33, z: -22, radius: 20, tint: 0x0a1e29, ambient: 0.45 },
  { id: 'templo', name: 'Templo Olvidado', x: 33, z: -25, radius: 20, tint: 0x16283d, ambient: 0.75 },
  { id: 'vivero', name: 'Vivero de los Pequeños', x: -30, z: 30, radius: 18, tint: 0x123b3e, ambient: 0.85 },
  { id: 'corazon', name: 'Corazón de la Luna', x: 28, z: 30, radius: 19, tint: 0x1c1e46, ambient: 0.6 },
]

export const SKINS = {
  kohaku: { name: 'Kohaku', base: '#f7efe2', pattern: '#e4572e', glow: '#ffb45c', price: 0, patternType: 'blotch' },
  sanke: { name: 'Sanke', base: '#f5f1e8', pattern: '#d64536', accent: '#20242e', glow: '#ff9f68', price: 40, patternType: 'blotch' },
  yamabuki: { name: 'Yamabuki', base: '#ffcf5c', pattern: '#f08a24', glow: '#ffe08a', price: 70, patternType: 'gradient' },
  midnight: { name: 'Medianoche', base: '#233d6b', pattern: '#8fe9ff', glow: '#7cf7ff', price: 110, patternType: 'stripes' },
  sakura: { name: 'Sakura', base: '#ffe8ef', pattern: '#d96b9b', glow: '#ffb7d5', price: 140, patternType: 'blotch' },
}

export const ACCESSORIES = {
  none: { name: 'Sin accesorio', price: 0 },
  halo: { name: 'Halo de loto', price: 60 },
  crown: { name: 'Corona de luna', price: 120 },
  ribbon: { name: 'Cinta de seda', price: 90 },
}

export const CHARACTERS = {
  guia: { name: 'Sora, el Koi Anciano', color: '#ffd58a' },
  guardiana: { name: 'Née, Guardiana del Vivero', color: '#9affce' },
  sabio: { name: 'Ishi, Espíritu de Piedra', color: '#8fe9ff' },
  eco: { name: 'Eco de la Luna', color: '#c9b3ff' },
}

export const MISSIONS = [
  {
    id: 'm1',
    chapter: 1,
    title: 'Los Faroles Perdidos',
    intro: [
      ['Sora, el Koi Anciano', 'Despierta, pequeño... La luz del jardín se apaga. La Sombra ha robado el fuego de los faroles.'],
      ['Tú', '¿Quién soy? ¿Por qué el agua me resulta familiar?'],
      ['Sora, el Koi Anciano', 'Eso descubrirás nadando. Reúne cinco faroles de loto en el Estanque de la Luna y vuelve a mí.'],
    ],
    objective: 'Recoge 5 faroles de loto y habla con Sora',
    target: 5,
    reward: { coins: 35, item: 'fragmento-1', unlock: 'halo' },
    outro: ['Sora, el Koi Anciano', 'Tu brillo devolvió el primer farol. Recuerda esto: cada luz guarda un fragmento de memoria...'],
  },
  {
    id: 'm2',
    chapter: 2,
    title: 'El Bosque Sumergido',
    intro: [
      ['Sora, el Koi Anciano', 'Al oeste yace el Bosque Sumergido. Las sombras patrullan entre las raíces, pero allí se oculta un paso antiguo.'],
      ['Sora, el Koi Anciano', 'Recoge 4 faroles sin perder toda tu energía y abre la entrada secreta del bosque.'],
    ],
    objective: 'Recoge 4 faroles en el Bosque Sumergido y abre la entrada secreta',
    target: 4,
    reward: { coins: 50, item: 'llave-templo', unlock: 'ribbon' },
    outro: ['Eco de la Luna', 'El paso se abrió... El Templo Olvidado aguarda, pero sus piedras solo responden al orden correcto.'],
  },
  {
    id: 'm3',
    chapter: 3,
    title: 'El Templo Olvidado',
    intro: [
      ['Ishi, Espíritu de Piedra', 'Tres runas duermen en el templo. La inscripción dice: «Primero la Luna, luego el Agua, al fin la Llama».'],
      ['Ishi, Espíritu de Piedra', 'Actívalas en ese orden y recupera el fragmento de energía del altar.'],
    ],
    objective: 'Activa las 3 runas en orden (Luna → Agua → Llama) y toma el fragmento',
    target: 3,
    reward: { coins: 65, item: 'fragmento-energia', unlock: 'crown' },
    outro: ['Ishi, Espíritu de Piedra', 'El fragmento es tuyo. Ahora la Sombra buscará a los más pequeños...'],
  },
  {
    id: 'm4',
    chapter: 4,
    title: 'Los Pequeños Perdidos',
    intro: [
      ['Née, Guardiana del Vivero', 'Tres alevines huyeron entre las rocas. Acércate a ellos para guiarlos y tráelos al Vivero, donde estarán a salvo.'],
      ['Née, Guardiana del Vivero', 'Las sombras los asustan: mantén la zona despejada mientras nadan contigo.'],
    ],
    objective: 'Rescata y lleva 3 alevines al Vivero de los Pequeños',
    target: 3,
    reward: { coins: 75, item: 'semilla-luna' },
    outro: ['Née, Guardiana del Vivero', 'Están a salvo. Con su confianza, el jardín recuperó una parte de su corazón.'],
  },
  {
    id: 'm5',
    chapter: 5,
    title: 'El Corazón de la Luna',
    intro: [
      ['Eco de la Luna', 'Ahora lo recuerdas: naciste de la última luz del jardín. La Sombra acecha en el Corazón de la Luna.'],
      ['Eco de la Luna', 'Purifica los 3 anclas de sombra con la energía de los faroles y restaura el altar. No hace falta destruir: basta con devolver la luz.'],
    ],
    objective: 'Purifica 3 anclas de sombra y restaura el Altar de la Luna',
    target: 3,
    reward: { coins: 150, item: 'corazon-luna' },
    outro: ['Eco de la Luna', 'El jardín despierta. Tu memoria y la luna vuelven a ser una sola luz.'],
  },
]

export const ITEMS = {
  'fragmento-1': { name: 'Fragmento de memoria I', desc: 'Un recuerdo tibio de agua y campanillas.' },
  'llave-templo': { name: 'Llave del Templo', desc: 'Abre el paso hacia las ruinas antiguas.' },
  'fragmento-energia': { name: 'Fragmento de energía', desc: 'Luz concentrada del Templo Olvidado.' },
  'semilla-luna': { name: 'Semilla de luna', desc: 'Confianza de los alevines rescatados.' },
  'corazon-luna': { name: 'Corazón de la Luna', desc: 'El equilibrio restaurado del jardín.' },
  'recuerdo-1': { name: 'Recuerdo: el primer farol', desc: 'Alguien te dio un nombre antes de dormir.' },
  'recuerdo-2': { name: 'Recuerdo: la raíz azul', desc: 'El bosque te protegió cuando eras pequeño.' },
  'recuerdo-3': { name: 'Recuerdo: las tres piedras', desc: 'La luna, el agua y la llama bailaban juntos.' },
  'recuerdo-4': { name: 'Recuerdo: alevines', desc: 'Siempre supiste cuidar a los tuyos.' },
  'recuerdo-5': { name: 'Recuerdo: la Sombra', desc: 'No es maldad: es un jardín olvidado que teme apagarse.' },
  'recuerdo-6': { name: 'Recuerdo: tu origen', desc: 'Eres la luz que el jardín creó para recordarse a sí mismo.' },
}

export const ACHIEVEMENTS = {
  primer_farol: 'Primer destello',
  explorador: 'Explorador del estanque',
  sin_miedo: 'Sin miedo a la sombra',
  coleccionista: 'Memorias completas',
  salvador: 'Guardián de alevines',
  despertar: 'El Despertar del Jardín',
}

export const DIALOG_FALLBACK = 'El agua guarda silencio...'
