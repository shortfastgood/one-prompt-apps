export const AIRCRAFT = Object.freeze([
  Object.freeze({
    id: 'kestrel', name: 'Kestrel', designation: 'F-12', role: 'Air superiority',
    type: 'Fighter jet', description: 'Fast on the intercept. Precise through the turn. Own the open sky.',
    maxSpeed: 300, stallSpeed: 60, climb: 160, ceiling: 6000, rollRate: 150,
    pitchRate: 48, yawRate: 24, acceleration: 44, hull: 100, radius: 10,
    fireInterval: 0.095, damage: 25, heatPerShot: 0.085, cooling: 0.23,
    color: [0.66, 0.74, 0.77], accent: [0.91, 0.39, 0.19], span: 17.8, length: 21.2,
  }),
  Object.freeze({
    id: 'peregrine', name: 'Peregrine', designation: 'P-51', role: 'Close pursuit',
    type: 'Propeller warbird', description: 'A lighter touch. A tighter pursuit. Stay close and make every burst count.',
    maxSpeed: 170, stallSpeed: 30, climb: 55, ceiling: 4000, rollRate: 105,
    pitchRate: 57, yawRate: 30, acceleration: 24, hull: 85, radius: 9,
    fireInterval: 0.11, damage: 24, heatPerShot: 0.07, cooling: 0.26,
    color: [0.26, 0.40, 0.40], accent: [0.96, 0.70, 0.31], span: 17.4, length: 13.6,
  }),
  Object.freeze({
    id: 'bastion', name: 'Bastion', designation: 'A-8', role: 'Armored assault',
    type: 'Twin-engine attack aircraft', description: 'Built to take the hit. Heavy armor and a cannon that answers back.',
    maxSpeed: 210, stallSpeed: 45, climb: 75, ceiling: 4500, rollRate: 70,
    pitchRate: 33, yawRate: 20, acceleration: 29, hull: 160, radius: 12,
    fireInterval: 0.14, damage: 38, heatPerShot: 0.10, cooling: 0.22,
    color: [0.46, 0.53, 0.52], accent: [0.73, 0.85, 0.48], span: 25.0, length: 19.4,
  }),
]);

export function getAircraft(id) {
  return AIRCRAFT.find(aircraft => aircraft.id === id) || AIRCRAFT[0];
}

export const LIMITS = [
  { key: 'maxSpeed', label: 'Top speed', maximum: 300, format: v => `${Math.round(v * 3.6)} km/h` },
  { key: 'rollRate', label: 'Roll rate', maximum: 150, format: v => `${v}°/s` },
  { key: 'climb', label: 'Climb rate', maximum: 160, format: v => `${v} m/s` },
  { key: 'hull', label: 'Hull strength', maximum: 160, format: v => `${v} HP` },
  { key: 'stallSpeed', label: 'Stall speed', maximum: 60, format: v => `${Math.round(v * 3.6)} km/h` },
  { key: 'ceiling', label: 'Service ceiling', maximum: 6000, format: v => `${v.toLocaleString('en')} m` },
];
