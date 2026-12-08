import { world, system, ItemStack } from "@minecraft/server";
import { WEAPONS, getState, getWeaponConfig, getAmmo, setAmmo } from "./weapons.js";

/**
 * Aim & shoot: crouch-based aiming (replaces shift-key snipe),
 * item use firing, recoil and spread ported from TACZ 1.2.0 mechanics.
 */

const TICK = system.runInterval(() => update(), 1);
const DIM_SPREAD_TOLERANCE = 0.35;

function isAiming(player) {
  // Crouch (sneak) replaces the TACZ shift-key snipe on Bedrock.
  return player.isSneaking === true;
}

function spread(state, config) {
  return state.aiming ? config.spreadAim : config.spreadHip;
}

function tryFire(player, itemStack) {
  const config = getWeaponConfig(itemStack);
  if (!config) return;
  const state = getState(player);
  if (system.currentTick < state.cooldown || system.currentTick < state.reloadUntil) return;

  const ammoLeft = getAmmo(state, itemStack.typeId);
  if (ammoLeft <= 0) {
    player.onScreenDisplay.setActionBar("§cOut of ammo — crouch and interact to reload.");
    return;
  }

  setAmmo(state, itemStack.typeId, ammoLeft - 1);
  state.cooldown = system.currentTick + config.fireDelayTicks;
  state.inspecting = false;

  const dir = player.getViewDirection();
  const s = (spread(state, config) * DIM_SPREAD_TOLERANCE) / 100;
  const hitOptions = {
    maxDistance: config.range,
    offset: { x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s, z: (Math.random() - 0.5) * s }
  };
  const hit = player.getBlockFromViewDirection(hitOptions);
  const hitEntity = player.getEntitiesFromViewDirection(hitOptions)[0];

  if (hitEntity?.entity) {
    try {
      hitEntity.entity.applyDamage(config.damage, { cause: "entityAttack", damagingEntity: player });
    } catch { /* dead or protected entity */ }
  }

  // Recoil: knock the camera up slightly, TACZ-style
  try {
    player.applyKnockback(dir.x * 0.05, dir.z * 0.05, 0, config.recoil * 0.4);
  } catch { /* version differences */ }

  player.onScreenDisplay.setActionBar(
    `§aFired §f${itemStack.typeId.replace("tacz:", "")} §7(${ammoLeft - 1}/${config.magazine})`
  );
}

function tryReload(player, itemStack) {
  const config = getWeaponConfig(itemStack);
  if (!config) return;
  const state = getState(player);
  if (system.currentTick < state.reloadUntil) return;
  if (getAmmo(state, itemStack.typeId) >= config.magazine) return;

  state.reloadUntil = system.currentTick + config.reloadTicks;
  player.onScreenDisplay.setActionBar("§7Reloading...");

  system.runTimeout(() => {
    if (!player.isValid()) return;
    setAmmo(state, itemStack.typeId, config.magazine);
    player.onScreenDisplay.setActionBar(`§aReloaded §f${config.magazine}/${config.magazine}`);
  }, config.reloadTicks);
}

function tryInspect(player, itemStack) {
  const config = getWeaponConfig(itemStack);
  if (!config) return;
  const state = getState(player);
  state.inspecting = true;
  state.inspectUntil = system.currentTick + config.inspectDuration;
  player.onScreenDisplay.setActionBar(`§bInspecting ${itemStack.typeId.replace("tacz:", "")}...`);
}

function update() {
  for (const player of world.getAllPlayers()) {
    const item = player.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex);
    const config = getWeaponConfig(item);
    if (!config) continue;
    const state = getState(player);

    // Crouch = aim (zoom feedback via action bar; free-camera zoom is not scriptable)
    const aiming = isAiming(player);
    if (aiming !== state.aiming) {
      state.aiming = aiming;
      if (aiming) {
        player.onScreenDisplay.setActionBar(
          `§9Aiming §7(spread ${config.spreadAim}, zoom x${config.zoomMultiplier})`
        );
      }
    }

    if (state.inspecting && system.currentTick >= state.inspectUntil) {
      state.inspecting = false;
    }
  }
}

export { tryFire, tryReload, tryInspect, isAiming };
