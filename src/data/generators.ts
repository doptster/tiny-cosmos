// All generator balance lives here. Costs grow geometrically: cost = baseCost * growth^owned.
export type GenId = 'quark' | 'proton' | 'atom' | 'molecule' | 'dust' | 'nursery' | 'pulsar';
export type EraId = 'quantum' | 'stellar';

export interface GeneratorDef {
  id: GenId;
  name: string;
  desc: string;
  era: EraId;
  baseCost: number;
  growth: number;
  /** Energy per second per unit, before multipliers */
  baseProd: number;
  /** Stars per second per unit (only once the Stellar era is unlocked) */
  starProd?: number;
  sprite: string;
}

export const GENERATORS: GeneratorDef[] = [
  { id: 'quark', name: 'Quark Spark', desc: 'A flicker of something from nothing.', era: 'quantum', baseCost: 15, growth: 1.15, baseProd: 0.1, sprite: 'quark' },
  { id: 'proton', name: 'Proton Forge', desc: 'Binds quarks in threes.', era: 'quantum', baseCost: 100, growth: 1.15, baseProd: 1, sprite: 'proton' },
  { id: 'atom', name: 'Atom Weaver', desc: 'Wraps protons in electron clouds.', era: 'quantum', baseCost: 1100, growth: 1.15, baseProd: 8, sprite: 'atom' },
  { id: 'molecule', name: 'Molecule Loom', desc: 'Knits atoms into chains.', era: 'quantum', baseCost: 12000, growth: 1.15, baseProd: 47, sprite: 'molecule' },
  { id: 'dust', name: 'Dust Cloud', desc: 'Drifting matter. In the Stellar era it slowly collapses into Stars.', era: 'quantum', baseCost: 130000, growth: 1.15, baseProd: 260, starProd: 0.004, sprite: 'dust' },
  { id: 'nursery', name: 'Star Nursery', desc: 'A glowing nebula where Stars are born.', era: 'stellar', baseCost: 1.4e6, growth: 1.15, baseProd: 1400, starProd: 0.03, sprite: 'nursery' },
  { id: 'pulsar', name: 'Pulsar Engine', desc: 'A spinning neutron star. Ticks like a clock, pays like a bank.', era: 'stellar', baseCost: 2e7, growth: 1.15, baseProd: 7800, starProd: 0.12, sprite: 'pulsar' },
];

export const GEN_IDS = GENERATORS.map((g) => g.id);
export const GEN_BY_ID = Object.fromEntries(GENERATORS.map((g) => [g.id, g])) as Record<GenId, GeneratorDef>;
