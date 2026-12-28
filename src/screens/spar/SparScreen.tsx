import { useState } from 'react';
import type { TabScreenProps } from '../../navigation/types';
import type { BotProfile } from '../../engine';
import type { Color } from 'chess.js';
import { Lineup } from './Lineup';
import { Match } from './Match';

/** Free games against the regulars. */
export function SparScreen(_: TabScreenProps<'Spar'>) {
  const [game, setGame] = useState<{ bot: BotProfile; player: Color; round: number } | null>(null);
  if (!game) return <Lineup onPlay={(bot, player) => setGame({ bot, player, round: 1 })} />;
  return (
    <Match
      key={game.round}
      bot={game.bot}
      player={game.player}
      onAgain={() => setGame({ ...game, player: game.player === 'w' ? 'b' : 'w', round: game.round + 1 })}
      onLeave={() => setGame(null)}
    />
  );
}
