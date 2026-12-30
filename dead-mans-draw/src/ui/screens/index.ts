/** Which component shows which route. */
import type { ComponentType } from 'preact';
import type { Route } from '../../app/router';
import { Board } from '../board/Board';
import { Contracts } from '../board/Contracts';
import { Outlaw } from '../board/Outlaw';
import { Arrival } from './Arrival';
import { Collection } from './Collection';
import { Ledger } from './Ledger';
import { MapScreen } from './Map';
import { Menu } from './Menu';
import { Modes } from './Modes';
import { Outcome } from './Outcome';
import { Outfit } from './Outfit';
import { Rewards } from './Rewards';
import { Boons, GalleryOver, QuickdrawOver, RunOver } from './Runs';
import { Settings } from './Settings';
import { Territory } from './Territory';
import { Loading, Title } from './Title';
import { Training } from './Training';
import { Versus } from './Versus';
import { Weapons } from './Weapons';

const Nothing = () => null;
export const SCREENS: { [K in Route['at']]: ComponentType<Extract<Route, { at: K }>> } = {
  loading: Loading, title: Title, arrival: Arrival, menu: Menu, map: MapScreen, territory: Territory, versus: Versus, duel: Nothing, outcome: Outcome, rewards: Rewards, gallery: Nothing, quickdraw: Nothing,
  outfit: Outfit, collection: Collection, weapons: Weapons, upgrades: Training, modes: Modes, board: Board, outlaw: Outlaw, contracts: Contracts, ledger: Ledger, settings: Settings, boons: Boons, 'run-over': RunOver, 'gallery-over': GalleryOver, 'quickdraw-over': QuickdrawOver,
};
