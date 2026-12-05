// EVOLUTION I: presentation coverage only; never unlocks a mount or changes simulation.
import {mountProfiles} from './vehiclefx.js';
export const NATIVE_RACE_MAPS=Object.freeze(['road','jungle','tibet']);
export const EVOLUTION_I_MOUNTS=Object.freeze(['sport','duck','horse','dragon']);
export const FLIGHT_EVOLUTION_MOUNTS=Object.freeze(['cloud','sword','broom','carpet','owl','eagle']);
export const MACHINE_EVOLUTION_MOUNTS=Object.freeze(['cruiser','hover','trike','shuttle']);
export const COMEDY_EVOLUTION_MOUNTS=Object.freeze(['chair','fish','toilet','banana','cart','bath']);
export const EVOLUTION_MOUNTS=Object.freeze([...EVOLUTION_I_MOUNTS,...FLIGHT_EVOLUTION_MOUNTS,...MACHINE_EVOLUTION_MOUNTS,...COMEDY_EVOLUTION_MOUNTS]);
export const NATIVE_RACE_MATRIX=Object.freeze(mountProfiles.map(p=>Object.freeze({
 id:p.id,posture:p.posture,family:p.family,legacyRace:['sport','duck'].includes(p.id),
 stage:EVOLUTION_I_MOUNTS.includes(p.id)?1:FLIGHT_EVOLUTION_MOUNTS.includes(p.id)?2:MACHINE_EVOLUTION_MOUNTS.includes(p.id)||COMEDY_EVOLUTION_MOUNTS.includes(p.id)?3:0,
 raceCandidate:EVOLUTION_MOUNTS.includes(p.id),fallback:'three'
})));
export function nativeRaceMount(id){return EVOLUTION_MOUNTS.includes(id);}
export function nativeRaceMap(id){return NATIVE_RACE_MAPS.includes(id);}
