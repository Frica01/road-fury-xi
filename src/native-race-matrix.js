// EVOLUTION I: presentation coverage only; never unlocks a mount or changes simulation.
import {mountProfiles} from './vehiclefx.js';
export const NATIVE_RACE_MAPS=Object.freeze(['road','jungle','tibet']);
export const EVOLUTION_MOUNTS=Object.freeze(['sport','duck','horse','dragon']);
export const NATIVE_RACE_MATRIX=Object.freeze(mountProfiles.map(p=>Object.freeze({
 id:p.id,posture:p.posture,family:p.family,legacyRace:['sport','duck'].includes(p.id),
 raceCandidate:EVOLUTION_MOUNTS.includes(p.id),fallback:'three'
})));
export function nativeRaceMount(id){return EVOLUTION_MOUNTS.includes(id);}
export function nativeRaceMap(id){return NATIVE_RACE_MAPS.includes(id);}
