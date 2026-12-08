import { world, system } from "@minecraft/server";
import { getState, getWeaponConfig } from "./weapons.js";
import { tryFire, tryReload, tryInspect } from "./aim_shoot.js";

/**
 * Interaction layer: item use fires, crouch + interact inspects,
 * reload command provided through chat action for touch users.
 */

// Fire when the player uses (right click / long press) a weapon item
world.beforeEvents.itemUse.subscribe((event) => {
  const player = event.source;
  const config = getWeaponConfig(event.itemStack);
  if (!config) return;
  system.run(() => {
    if (player.isSneaking) {
      tryInspect(player, event.itemStack);
    } else {
      tryFire(player, event.itemStack);
    }
  });
});

// Crouch + interact on a block = reload
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  const player = event.player;
  const item = event.itemStack;
  if (!getWeaponConfig(item)) return;
  if (player.isSneaking) {
    system.run(() => tryReload(player, item));
  }
});

// Manual reload / status commands via chat keywords
world.beforeEvents.chatSend.subscribe((event) => {
  const msg = event.message.trim().toLowerCase();
  if (msg !== "!reload" && msg !== "!ammo") return;
  event.cancel = true;
  const player = event.sender;
  const item = player.getComponent("minecraft:inventory")?.container?.getItem(player.selectedSlotIndex);
  system.run(() => {
    if (msg === "!reload") {
      tryReload(player, item);
    } else {
      const config = getWeaponConfig(item);
      if (!config) return;
      const state = getState(player);
      const ammo = state.ammo.get(item.typeId) ?? config.magazine;
      player.onScreenDisplay.setActionBar(`§7Ammo: §f${ammo}/${config.magazine}`);
    }
  });
});

world.sendMessage("§aTACZ Bedrock mechanics loaded: use = fire, crouch+use = inspect, crouch+block interact = reload, !ammo for status.");
