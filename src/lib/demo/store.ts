import "server-only";
import { buildWorld, seedVersion, type DemoWorld } from "./seed";

/*
 * DEMO STORE - development only. One in-memory world per server process, kept
 * on globalThis so hot reloads don't reset it (unless the seed version
 * changes). Edits are lost on restart.
 */

const globalStore = globalThis as typeof globalThis & { __adminDemoWorld?: DemoWorld };

export function world(): DemoWorld {
  if (globalStore.__adminDemoWorld?.version !== seedVersion) globalStore.__adminDemoWorld = buildWorld();
  return globalStore.__adminDemoWorld;
}

export function nextId(prefix: string) {
  const state = world();
  state.sequence += 1;
  return `${prefix}_${state.sequence.toString(36)}`;
}
