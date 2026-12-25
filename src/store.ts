import { create } from 'zustand';

export interface Explosion {
  id: number;
  position: [number, number, number];
  scale: number;
  time: number;
}

export interface BeamShot {
  id: number;
  origin: [number, number, number];
  direction: [number, number, number];
  time: number;
}

export interface Missile {
  id: number;
  position: [number, number, number];
  direction: [number, number, number];
  speed: number;
  alive: boolean;
}

export interface EnemyDrone {
  id: number;
  position: [number, number, number];
  health: number;
  alive: boolean;
}

export type WeatherMode = 'storm' | 'clear' | 'fog' | 'sunset';
export type FlightMode = 'HOVER' | 'BOOST' | 'FLIGHT' | 'DIVE';

interface GameState {
  speed: number;
  altitude: number;
  isBoosting: boolean;
  isHovering: boolean;
  energy: number;
  health: number;
  shield: number;
  flightMode: FlightMode;
  explosions: Explosion[];
  beamShots: BeamShot[];
  missiles: Missile[];
  destroyedBuildings: Set<number>;
  score: number;
  kills: number;
  paused: boolean;
  weather: WeatherMode;
  drones: EnemyDrone[];
  beamActive: boolean;
  playerPos: { x: number; z: number; yaw: number };

  setPlayerPos: (x: number, z: number, yaw: number) => void;
  updateMissiles: (dt: number) => void;
  destroyMissile: (id: number) => void;
  setSpeed: (s: number) => void;
  setAltitude: (a: number) => void;
  setBoosting: (v: boolean) => void;
  setHovering: (v: boolean) => void;
  setEnergy: (e: number) => void;
  setHealth: (h: number) => void;
  setShield: (s: number) => void;
  setFlightMode: (m: FlightMode) => void;
  setBeamActive: (v: boolean) => void;
  fireBeam: (origin: [number, number, number], direction: [number, number, number]) => void;
  fireMissile: (origin: [number, number, number], direction: [number, number, number]) => void;
  firePulse: (origin: [number, number, number]) => void;
  addExplosion: (pos: [number, number, number], scale?: number) => void;
  destroyBuilding: (id: number) => void;
  addScore: (pts: number) => void;
  setPaused: (v: boolean) => void;
  setWeather: (w: WeatherMode) => void;
  spawnDrones: (positions: [number, number, number][]) => void;
  damageDrone: (id: number, dmg: number) => void;
  takeDamage: (dmg: number) => void;
}

let _id = 1;

export const useGameStore = create<GameState>((set, get) => ({
  speed: 0,
  altitude: 0,
  isBoosting: false,
  isHovering: false,
  energy: 100,
  health: 100,
  shield: 100,
  flightMode: 'FLIGHT',
  explosions: [],
  beamShots: [],
  missiles: [],
  destroyedBuildings: new Set(),
  score: 0,
  kills: 0,
  paused: false,
  weather: 'storm',
  drones: [],
  beamActive: false,
  playerPos: { x: 0, z: 0, yaw: 0 },

  setPlayerPos: (x, z, yaw) => set({ playerPos: { x, z, yaw } }),
  setSpeed: (speed) => set({ speed }),
  setAltitude: (altitude) => set({ altitude }),
  setBoosting: (isBoosting) => set({ isBoosting, flightMode: isBoosting ? 'BOOST' : 'FLIGHT' }),
  setHovering: (isHovering) => set({ isHovering, flightMode: isHovering ? 'HOVER' : 'FLIGHT' }),
  setEnergy: (energy) => set({ energy: Math.max(0, Math.min(100, energy)) }),
  setHealth: (health) => set({ health: Math.max(0, Math.min(100, health)) }),
  setShield: (shield) => set({ shield: Math.max(0, Math.min(100, shield)) }),
  setFlightMode: (flightMode) => set({ flightMode }),
  setBeamActive: (beamActive) => set({ beamActive }),

  fireBeam: (origin, direction) => {
    const { energy } = get();
    if (energy < 5) return;
    const id = _id++;
    set(s => ({
      beamShots: [...s.beamShots.slice(-8), { id, origin, direction, time: Date.now() }],
      energy: Math.max(0, s.energy - 5),
    }));
  },

  fireMissile: (origin, direction) => {
    const { energy } = get();
    if (energy < 25) return;
    const id = _id++;
    set(s => ({
      missiles: [...s.missiles, { id, position: origin, direction, speed: 120, alive: true }],
      energy: Math.max(0, s.energy - 25),
    }));
  },

  updateMissiles: (dt) => {
    set(s => ({
      missiles: s.missiles
        .filter(m => m.alive)
        .map(m => ({
          ...m,
          position: [
            m.position[0] + m.direction[0] * m.speed * dt,
            m.position[1] + m.direction[1] * m.speed * dt,
            m.position[2] + m.direction[2] * m.speed * dt,
          ] as [number, number, number],
        })),
    }));
  },

  destroyMissile: (id) => {
    set(s => ({ missiles: s.missiles.map(m => m.id === id ? { ...m, alive: false } : m) }));
  },

  firePulse: (origin) => {
    const { energy } = get();
    if (energy < 30) return;
    set(s => ({ energy: Math.max(0, s.energy - 30) }));
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const r = 25 + Math.random() * 15;
      const pos: [number, number, number] = [
        origin[0] + Math.cos(angle) * r,
        origin[1] + (Math.random() - 0.5) * 10,
        origin[2] + Math.sin(angle) * r,
      ];
      setTimeout(() => get().addExplosion(pos, 1.2), i * 60);
    }
    // Center explosion
    get().addExplosion(origin, 2.5);
  },

  addExplosion: (position, scale = 1) => {
    const id = _id++;
    set(s => ({ explosions: [...s.explosions.slice(-25), { id, position, scale, time: Date.now() }] }));
    setTimeout(() => set(s => ({ explosions: s.explosions.filter(e => e.id !== id) })), 2000);
  },

  destroyBuilding: (id) => {
    set(s => {
      const next = new Set(s.destroyedBuildings);
      if (next.has(id)) return s;
      next.add(id);
      return { destroyedBuildings: next, score: s.score + 500 };
    });
  },

  addScore: (pts) => set(s => ({ score: s.score + pts })),
  setPaused: (paused) => set({ paused }),
  setWeather: (weather) => set({ weather }),

  spawnDrones: (positions) => {
    const drones: EnemyDrone[] = positions.map(p => ({
      id: _id++, position: p, health: 100, alive: true,
    }));
    set(s => ({ drones: [...s.drones, ...drones] }));
  },

  damageDrone: (id, dmg) => {
    set(s => {
      const drones = s.drones.map(d => {
        if (d.id !== id) return d;
        const health = d.health - dmg;
        if (health <= 0) {
          setTimeout(() => get().addExplosion(d.position, 2), 0);
          return { ...d, health: 0, alive: false };
        }
        return { ...d, health };
      });
      const killed = s.drones.filter(d => d.id === id && d.health > 0).length > 0
        && drones.find(d => d.id === id)?.health === 0;
      return { drones, score: s.score + (killed ? 1000 : 50), kills: s.kills + (killed ? 1 : 0) };
    });
  },

  takeDamage: (dmg) => {
    const { shield, health } = get();
    if (shield > 0) {
      const shieldDmg = Math.min(shield, dmg);
      const remaining = dmg - shieldDmg;
      set({ shield: shield - shieldDmg, health: Math.max(0, health - remaining) });
    } else {
      set({ health: Math.max(0, health - dmg) });
    }
  },
}));
