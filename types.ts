export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Entity extends Point, Size {
  vx: number;
  vy: number;
}

export interface Platform extends Point, Size {
  id: string;
  type: 'normal' | 'moving' | 'breakable' | 'spring';
  active?: boolean; // For breakable
}

export interface Banana extends Point, Size {
  id: string;
  collected: boolean;
}

export type BonusType = 'magnet';

export interface Bonus extends Point, Size {
  id: string;
  type: BonusType;
  collected: boolean;
  timer: number; // How long it lasts
}

export interface Particle extends Point {
  id: string;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: 'leaf' | 'dust' | 'sparkle';
}

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface GameSettings {
  particlesEnabled: boolean;
  soundEnabled: boolean; // Placeholder for future
}