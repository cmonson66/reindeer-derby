import { GameDef } from './types';
import { derby } from './derby';
import { catchGame } from './catch';
import { chimney } from './chimney';
import { snowball } from './snowball';
import { wrap } from './wrap';
import { carol } from './carol';
import { boss } from './boss';

// The route from the North Pole to home. Reorder or remove stops here.
export const GAMES: GameDef[] = [derby, catchGame, chimney, snowball, wrap, carol, boss];
