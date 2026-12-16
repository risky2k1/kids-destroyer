// Client-safe public API for love-letter generative art modules (/rose, /xmas-tree).
export {
  ATLAS_FONT,
  ATLAS_MAX_TILE_WIDTH,
  ATLAS_TILE_HEIGHT,
  ATLAS_WIDTH,
  buildAtlas,
  layoutTiles,
  type AtlasLayout,
  type Tile,
} from './lib/atlas';
export { hasWebGL, prefersReducedMotion } from './lib/browser';
export { EASE_GLSL, easeInOut } from './lib/easing';
export {
  LANGUAGE_DATA,
  createPhraseDrawer,
  findEntryByLang,
  type LanguageEntry,
} from './lib/phrases';
export { QUAT_GLSL, basisToQuat, nlerpQuat, type Quat, type Vec3 } from './lib/quat';
export { mulberry32 } from './lib/random';
