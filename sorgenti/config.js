// Tutti i numeri del gioco stanno qui: cambiali per bilanciare la difficoltà.
const CFG = {
  LOGO: 'A', // proposta di logo eedo nei crediti: A, B, C o D
  TILE: 48, VW: 1280, VH: 720, ROWS: 15,
  HP: 100, LIVES: 5, INV: 1.8, PIT: 20,
  WALK: 235, SPRINT: 390, SWIM: 215, SWIM_SPRINT: 360, GRAV: 2100, JUMP: 850,
  STAMINA: 8, REC_WALK: 0.8, REC_IDLE: 0.3,
  T: { wind: 12, red: 15, purple: 20, glasses: 40, torch: 5, dice: 2, star: 15, buried: 60, robotShield: 8, ink: 3, mussel: 2, tired: 5 },
  RED: 1.25, PURPLE: 0.6, MUSSEL_SLOW: 0.5, FRISBEE: 300, STAR_CHANCE: 0.07,
  DMG: { cat: 25, hairball: 30, robotFire: 15, mole: 20, dirt: 10, mussel: 10, shark: 40, bowl: 20, bolt: 10, car: 30, rock: 25, drill: 35, sub: 20, charge: 35, bite: 45 },
  FOOD: { crocchette: 30, biscotto: 10, wurstel: 20, pollo: 40, bistecca: 50 },
  BOSS_HP: [3, 5, 4, 5, 5, 4], ROBOT_HP: 3,
};
const NAMES = {
  wind: 'PALLA DI VENTO', fire: 'PALLINA INFUOCATA', frisbee: 'OSSO-FRISBEE', armor: 'ARMATURA ALATA', red: 'COLLARE ROSSO',
  purple: 'COLLARE CON LE PULCI', glasses: 'OCCHIALI', torch: 'TORCIA', dice: 'DADO', star: 'VULCANE!',
  crocchette: 'CROCCHETTE', biscotto: 'BISCOTTO', wurstel: 'WÜRSTEL', pollo: 'POLLO', bistecca: 'BISTECCA',
};
