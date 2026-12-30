// Configuración de «Koi de Medianoche: Expedición Estelar».
// Tres sectores conectados por agujeros de gusano, fenómenos aleatorios y objetivos reales.

export const SPACE_SAVE_KEY = 'koi-jardin-space-v1'

export const SPACE_QUALITY = {
  low: { dpr: 1, stars: 1600, nebulaLayers: 4, asteroids: 90, planets: 4, particles: 90, shadows: false, antialias: false, phenomenaRate: 1.0 },
  medium: { dpr: 1.35, stars: 3600, nebulaLayers: 7, asteroids: 180, planets: 6, particles: 180, shadows: false, antialias: true, phenomenaRate: 1.0 },
  high: { dpr: 1.8, stars: 7000, nebulaLayers: 11, asteroids: 320, planets: 8, particles: 340, shadows: true, antialias: true, phenomenaRate: 1.0 },
}

export const SECTORS = [
  {
    id: 'orbita',
    name: 'Órbita de la Luna',
    tint: 0x0a1936,
    fog: 0x071226,
    nebula: ['#2b6fa8', '#ffb45c', '#1a3b6e'],
    planets: [
      { name: 'Jardín de la Luna', x: -26, y: -4, z: -34, r: 8.5, type: 'ocean', ring: true, atmosphere: '#8fe9ff' },
      { name: 'Loto de Plata', x: 34, y: 8, z: -52, r: 4.2, type: 'moon', atmosphere: '#ffd58a' },
      { name: 'Koi Prime', x: -48, y: 12, z: 20, r: 5.5, type: 'jade', atmosphere: '#5dffb3' },
    ],
    wormhole: { x: 58, y: 2, z: -46, to: 'nebulosa', color: '#8fe9ff' },
  },
  {
    id: 'nebulosa',
    name: 'Nebulosa del Lotus',
    tint: 0x1a0f36,
    fog: 0x120a28,
    nebula: ['#9b4dff', '#ff7bc8', '#1d7fa8'],
    planets: [
      { name: 'Amatista', x: -30, y: 6, z: -28, r: 7.2, type: 'violet', ring: true, atmosphere: '#d4a5ff' },
      { name: 'Perla Rosa', x: 28, y: -8, z: -40, r: 4.8, type: 'rose', atmosphere: '#ffb7d5' },
      { name: 'Santuario', x: 42, y: 10, z: 18, r: 6.4, type: 'jade', atmosphere: '#9affce' },
    ],
    wormhole: { x: -58, y: 4, z: -52, to: 'corazon', color: '#ff9a5c' },
  },
  {
    id: 'corazon',
    name: 'Corazón de la Galaxia',
    tint: 0x2a1020,
    fog: 0x1a0a18,
    nebula: ['#ff7b45', '#ffd58a', '#7b2fd4'],
    planets: [
      { name: 'Sol del Jardín', x: 0, y: 2, z: -72, r: 14, type: 'sun', atmosphere: '#ffd58a' },
      { name: 'Farol Eterno', x: 0, y: -3, z: -18, r: 4.6, type: 'gold', atmosphere: '#ffe08a' },
    ],
    wormhole: { x: 0, y: 0, z: 54, to: 'orbita', color: '#ffd58a' },
  },
]

export const SPACE_OBJECTIVES = [
  { id: 'lanterns', text: 'Recoge 6 faroles estelares', target: 6 },
  { id: 'wormholes', text: 'Atraviesa 2 agujeros de gusano', target: 2 },
  { id: 'flares', text: 'Absorbe 3 fragmentos de erupción solar', target: 3 },
  { id: 'supernova', text: 'Resiste una onda de supernova', target: 1 },
  { id: 'altar', text: 'Restaura el Farol Galactic en el Corazón', target: 1 },
]

export const PHENOMENA = {
  supernovaInterval: [18, 30],
  flareInterval: [9, 16],
  collisionInterval: [14, 24],
  waveInterval: [11, 20],
  wormholeCooldown: 4,
}
