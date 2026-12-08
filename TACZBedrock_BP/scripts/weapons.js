import { world, system, ItemStack } from "@minecraft/server";

/**
 * TACZ 1.2.0-style gun mechanics for Bedrock.
 * Core weapon config, ported from TACZ 1.2.0 data structure
 * (OllieCraft's original TACZ code concepts), adapted to Bedrock Script API.
 */
export const WEAPONS = {
  "tacz:pistol": {
    damage: 12,
    range: 32,
    fireDelayTicks: 6,
    recoil: 1.5,
    spreadHip: 6,
    spreadAim: 1,
    reloadTicks: 40,
    magazine: 12,
    zoomMultiplier: 1.6,
    inspectDuration: 30
  },
  "tacz:rifle": {
    damage: 22,
    range: 64,
    fireDelayTicks: 10,
    recoil: 3,
    spreadHip: 5,
    spreadAim: 0.8,
    reloadTicks: 60,
    magazine: 30,
    zoomMultiplier: 2.2,
    inspectDuration: 40
  }
};

export const playerState = new Map(); // per-player runtime state

export function getState(player) {
  let s = playerState.get(player.id);
  if (!s) {
    s = {
      ammo: new Map(),
      cooldown: 0,
      reloadUntil: 0,
      aiming: false,
      inspecting: false,
      inspectUntil: 0
    };
    playerState.set(player.id, s);
  }
  return s;
}

export function getWeaponConfig(itemStack) {
  if (!itemStack) return undefined;
  return WEAPONS[itemStack.typeId];
}

export function getAmmo(state, typeId) {
  return state.ammo.get(typeId) ?? WEAPONS[typeId]?.magazine ?? 0;
}

export function setAmmo(state, typeId, amount) {
  state.ammo.set(typeId, Math.max(0, amount));
}
