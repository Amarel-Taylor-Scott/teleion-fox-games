import { startGame } from '../engine/app.js';
import { G } from './rules.js'; import { art } from './art.js'; import levels from './levels/index.js'; import { words, songs, stage } from './words.js';
startGame({ G, art, levels, words, songs, stage, voices:['flute','wood','reed','glass'], songOf:L => L.rule ? 'fight' : L.area });
