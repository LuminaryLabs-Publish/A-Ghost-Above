export const LARK_RADIUS = 6120000;
export const LARK_SCALE = 'lark/planet-1';
export const larkOrbit = 5400000;
export const larkCeiling = 6100000;
export const planetFlight = state => state.planetScale === LARK_SCALE && state.id === 2713;
export const flightCeiling = state => planetFlight(state) ? larkCeiling : 70000;
export const orbitAltitude = world => world.expanded ? larkOrbit : world.R * 2.12;
// Clearance-scaled thrust. Existing near-ground throttle/landing speeds stay intact.
export const orbitRate = (alt, expanded, assist=false) => {
  const local = assist ? Math.min(6800, 8 + alt * 1.02) : Math.min(4800, 18 + alt * .72);
  if (!expanded || alt < 1300) return local;
  return Math.max(local, Math.min(620000, (alt - 1300) * (assist ? .63 : .56)));
};
export const cityOriginZ = 870;
export const bridgeOffsets = Object.freeze([41,-64,-169,-295]);
export const cityRiverOffset = () => 0;
export function cityToLark(x,z,river) {
  const worldZ=z+cityOriginZ;
  return [x+river(worldZ)-cityRiverOffset(z),worldZ];
}
export const bridgeHeight = x => 1.31+2.5*(1-(x/18)**2);
export const works = Object.freeze([
  [-34,-438,11,5,13,'mill'],[-38,-499,8,7,9,'pump'],
  [-24,-554,8,4,9,'shed'],[-49,-620,10,4,8,'store'],
  [-23,-698,6,3,5,'landing'],
]);
export const towpath = z => -24-6*Math.sin((z+470)/64);
