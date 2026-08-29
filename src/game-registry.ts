import { assertManifest, type GameManifest } from "@experiential/simulation-kit";
import { dutyManifest } from "@experiential/game-duty-desk";

export const GAME_MANIFESTS = [dutyManifest] satisfies GameManifest[];
for (const manifest of GAME_MANIFESTS) assertManifest(manifest);
export const GAME_MANIFEST_BY_ID = new Map(GAME_MANIFESTS.map((manifest) => [manifest.id, manifest]));
