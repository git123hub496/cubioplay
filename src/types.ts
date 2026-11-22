export type ElementType =
  | 'ground'
  | 'grass'
  | 'platform'
  | 'spike'
  | 'lava'
  | 'spring'
  | 'coin'
  | 'checkpoint'
  | 'flag'
  | 'coinvault'
  | 'spawn'
  | 'pumpkin'
  | 'jackolantern'
  | 'text'
  | 'arrow'
  | 'chaser'
  | 'hopper'
  | 'flyer'
  | 'turret'
  | 'spikeball'
  | 'portal'
  | 'gravityflip'
  | string;

export type MapGameMode =
  | 'classic'
  | 'coin_hunt'
  | 'speed_trial'
  | 'hardcore'
  | 'low_gravity';

export type SpikeDirection = 'up' | 'down' | 'left' | 'right';

export interface LevelElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  spikeDir?: SpikeDirection;
  moving?: boolean;
  moveRange?: number;
  moveSpeed?: number;
  moveAxis?: 'horizontal' | 'vertical';
  customImg?: string;
  customName?: string;
  behavior?: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  text?: string;
  color?: string;
  rotation?: number;
  fontSize?: number;
  chaseSpeed?: number;
  patrolRange?: number;
  detectionRange?: number;
  fireIntervalMs?: number;
  pluginId?: string;
  pluginItemId?: string;
  pluginBlocks?: PluginWordBlock[];
  pluginCode?: string;
  pluginUseCustomCode?: boolean;
  pluginBaseBehavior?: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  portalChannel?: 'A' | 'B' | 'C' | 'D';
  flipDirection?: 'toggle' | 'up' | 'down';
}

export type BuiltinThemeType =
  | 'Grassland'
  | 'Volcano'
  | 'Cyber'
  | 'Underground'
  | 'Halloween'
  | 'Christmas'
  | 'Thanksgiving';

export type ThemeType = BuiltinThemeType | string;
export type DifficultyType = 'Easy' | 'Normal' | 'Hard' | 'Insane';

export interface CustomTheme {
  id: string;
  name: string;
  description?: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  cloudColor?: string;
  groundColor: string;
  grassTopColor: string;
  grassHighlight: string;
  platformColor: string;
  platformHighlight: string;
  accentColor: string;
  celestialType: 'sun' | 'moon' | 'ringed_planet' | 'star' | 'aurora' | 'none';
  celestialColor: string;
  silhouetteType: 'hills' | 'mountains' | 'spires' | 'city' | 'dunes' | 'none';
  silhouetteColor: string;
  particleType: 'snow' | 'embers' | 'stars' | 'spores' | 'rain' | 'leaves' | 'none';
  particleColor: string;
}

export interface ThemeZone {
  id: string;
  x: number;
  fadeWidth: number;
  theme: ThemeType;
  customTheme?: CustomTheme;
}

export interface RemixedFromInfo {
  id: string;
  title: string;
  authorName: string;
}

export interface GameMap {
  id: string;
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  elements: LevelElement[];
  verified: boolean;
  verifiedTimeMs?: number;
  playCount: number;
  clearCount: number;
  likesCount: number;
  difficulty: DifficultyType;
  theme: ThemeType;
  gameMode?: MapGameMode;
  timeLimitSec?: number;
  customTheme?: CustomTheme;
  themeZones?: ThemeZone[];
  remixedFrom?: RemixedFromInfo;
  createdAt: string;
  isAiGenerated?: boolean;
  aiPrompt?: string;
}

export interface WorldLevelEntry {
  id: string;
  mapId: string;
  title: string;
  theme: ThemeType;
  difficulty: DifficultyType;
  gameMode?: MapGameMode;
  verified: boolean;
  mapSnapshot?: GameMap;
}

export interface GameWorld {
  id: string;
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  levels: WorldLevelEntry[];
  playCount: number;
  clearCount: number;
  likesCount: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EyeStyle =
  | 'normal'
  | 'happy'
  | 'wink'
  | 'kawaii'
  | 'starry'
  | 'love'
  | 'cat'
  | 'surprised'
  | 'sleepy'
  | 'dizzy'
  | 'angry'
  | 'shades'
  | 'gamer'
  | 'cyclops'
  | 'monocle'
  | 'robot';

export type HatStyle =
  | 'none'
  | 'crown'
  | 'cap'
  | 'tophat'
  | 'horns'
  | 'halo'
  | 'headphones'
  | 'ninja'
  | 'catears'
  | 'bunny'
  | 'wizard'
  | 'party'
  | 'viking'
  | 'astronaut'
  | 'sprout'
  | 'bow'
  | 'pumpkin'
  | 'bat'
  | 'ghost'
  | 'witch'
  | 'skull'
  | 'spider'
  | 'santa'
  | 'elf'
  | 'antlers'
  | 'earmuffs'
  | 'winterbeanie'
  | 'tophatsnowman'
  | 'turkeyhat'
  | 'pilgrimhat'
  | 'feathers'
  | 'acornhat'
  | string;

export type TrailStyle =
  | 'none'
  | 'ghost'
  | 'sparkle'
  | 'rainbow'
  | 'fire'
  | 'confetti'
  | 'bubbles'
  | 'lightning'
  | 'hearts';

export interface AvatarConfig {
  name: string;
  color: string;
  eyeStyle: EyeStyle;
  hat: HatStyle;
  trail: TrailStyle;
  customHatImg?: string;
}

export type AppView =
  | 'title'
  | 'editor'
  | 'play'
  | 'explore'
  | 'addon'
  | 'addon-studio'
  | 'plugins'
  | 'plugin-studio'
  | 'world-editor'
  | 'world-play'
  | 'wifi-party';

export interface CustomAddonElement {
  id: string;
  name: string;
  desc?: string;
  imageDataUrl: string;
  behavior: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  defaultW: number;
  defaultH: number;
}

export interface CustomAddonHat {
  id: string;
  name: string;
  imageDataUrl: string;
}

export interface CustomAddonColor {
  id: string;
  name: string;
  hex: string;
}

export interface PublishedAddon {
  id: string;
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  elements: CustomAddonElement[];
  hats: CustomAddonHat[];
  colors: CustomAddonColor[];
  themes?: CustomTheme[];
  installCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
  isAiGenerated?: boolean;
}

export type PluginShapeKind = 'circle' | 'ring' | 'rect' | 'triangle' | 'star' | 'image';

export interface PluginCanvasShape {
  id: string;
  kind: PluginShapeKind;
  x: number;
  y: number;
  radius: number;
  width: number;
  height: number;
  color: string;
  strokeColor?: string;
  strokeWidth?: number;
  opacity?: number;
  rotation?: number;
  imageDataUrl?: string;
  label?: string;
}

export type PluginConditionType =
  | 'touching_player'
  | 'not_touching_player'
  | 'player_falling'
  | 'player_grounded'
  | 'player_near'
  | 'coins_at_least'
  | 'timer_greater_than'
  | 'counter_equals'
  | 'counter_greater_than'
  | 'item_visible'
  | 'random_chance'
  | 'always';

export type PluginWordBlockType =
  | 'on_start'
  | 'on_tick'
  | 'on_touch'
  | 'on_jump'
  | 'on_near'
  | 'if_then'
  | 'if_then_else'
  | 'repeat_times'
  | 'repeat_until'
  | 'forever'
  | 'wait_sec'
  | 'move_item'
  | 'oscillate_item'
  | 'chase_player'
  | 'launch_player'
  | 'give_coin'
  | 'hurt_player'
  | 'win_level'
  | 'set_gravity'
  | 'set_speed'
  | 'grant_shield'
  | 'spawn_particles'
  | 'play_sound'
  | 'show_message'
  | 'hide_item'
  | 'show_item'
  | 'set_var'
  | 'change_var'
  | 'reset_position';

export interface PluginWordBlock {
  id: string;
  type: PluginWordBlockType;
  condition?: PluginConditionType;
  conditionValue?: number;
  count?: number;
  seconds?: number;
  dx?: number;
  dy?: number;
  axis?: 'horizontal' | 'vertical';
  range?: number;
  speed?: number;
  vx?: number;
  vy?: number;
  amount?: number;
  scale?: number;
  color?: string;
  soundName?: 'jump' | 'coin' | 'spring' | 'checkpoint' | 'victory';
  text?: string;
  children?: PluginWordBlock[];
  elseChildren?: PluginWordBlock[];
}

export interface PluginItemDefinition {
  id: string;
  name: string;
  description: string;
  defaultW: number;
  defaultH: number;
  baseBehavior: 'solid' | 'hazard' | 'spring' | 'decor' | 'coin';
  shapes: PluginCanvasShape[];
  imageDataUrl: string;
  blocks: PluginWordBlock[];
  code: string;
  useCustomCode: boolean;
}

export interface PublishedPlugin {
  id: string;
  title: string;
  description: string;
  authorName: string;
  authorId: string;
  items: PluginItemDefinition[];
  installCount: number;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
  isAiGenerated?: boolean;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatar: AvatarConfig;
  isPublic: boolean;
  mapsCleared: number;
  mapsCreated: number;
  partiesPlayed: number;
  partiesWon: number;
  addonsCreated: number;
  updatedAt: string;
}
