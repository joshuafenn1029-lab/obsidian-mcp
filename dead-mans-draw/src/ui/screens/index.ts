/** Which component shows which route. */
import type { ComponentType } from 'preact';
import type { Route } from '../../app/router';
import { Board } from '../board/Board';
import { Contracts } from '../board/Contracts';
import { Outlaw } from '../board/Outlaw';
import { Arrival } from './Arrival';
import { Later } from './Later';
import { MapScreen } from './Map';
import { Menu } from './Menu';
import { Outcome } from './Outcome';
import { Rewards } from './Rewards';
import { Territory } from './Territory';
import { Loading, Title } from './Title';
import { Versus } from './Versus';

const Nothing = () => null;
export const SCREENS: { [K in Route['at']]: ComponentType<Extract<Route, { at: K }>> } = {
  loading: Loading, title: Title, arrival: Arrival, menu: Menu, map: MapScreen, territory: Territory, versus: Versus, duel: Nothing, outcome: Outcome, rewards: Rewards, gallery: Nothing, quickdraw: Nothing,
  outfit: Later, collection: Later, weapons: Later, upgrades: Later, modes: Later, board: Board, outlaw: Outlaw, contracts: Contracts, ledger: Later, settings: Later, boons: Later, 'run-over': Later, 'gallery-over': Later, 'quickdraw-over': Later,
};
