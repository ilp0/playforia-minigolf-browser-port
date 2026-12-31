// Regression test for the inside-corner rule in handleWallCollision
// (web/src/game/physics.ts). Two shots that pull in opposite directions:
//
//  1. AdventureIV, action (0, 33): a ball going straight up (vx exactly 0)
//     must stop at the first wall, not phase through four of them.
//  2. GeloplegiaII from its right-hand start: the hole-in-one players made
//     in the original game arrives at a top-left corner with vx slightly
//     > 0 and vy < 0 and needs the original diagonal reflection.
//
// Run: node --experimental-strip-types scripts/test-corner-rule.mjs

import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const aiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(resolve(aiRoot, p)).href);
const { loadTrackHeadless } = await imp("headless/track-loader.ts");
const { Episode } = await imp("src/env.ts");

const SOLID = (v) => v === 16 || v === 17 || v === 18;

/** One no-wobble stroke; returns the final status and how many ticks the ball centre spent inside solid wall. */
function shoot(track, action) {
  const ep = new Episode(track, { maxStrokes: 1 });
  ep.applyShot(action);
  let inWall = 0;
  for (let i = 0; i < 9000 && ep.state().status === "in_motion"; i++) {
    ep.tick(1);
    const s = ep.state();
    const x = s.ballX | 0, y = s.ballY | 0;
    if (x >= 0 && x < 735 && y >= 0 && y < 375 && SOLID(track.map.collision[y * 735 + x])) inWall++;
  }
  return { status: ep.state().status, inWall };
}

{
  const r = shoot(loadTrackHeadless("AdventureIV.track"), { dx: 0, dy: 33 });
  assert.equal(r.inWall, 0, "AdventureIV (0, 33): ball must not travel inside walls");
  assert.notEqual(r.status, "holed", "AdventureIV (0, 33): must not be a hole-in-one through walls");
  console.log("ok  AdventureIV (0, 33) stops at the wall");
}

{
  const track = loadTrackHeadless("GeloplegiaII.track");
  [track.startX, track.startY] = [502.5, 322.5]; // the second common start
  const r = shoot(track, { dx: 22 - 502.5, dy: 295 - 322.5 }); // mouse at (22, 295)
  assert.equal(r.status, "holed", "GeloplegiaII: the corner bounce into the hole must work");
  assert.equal(r.inWall, 0, "GeloplegiaII: and not by going through a wall");
  console.log("ok  GeloplegiaII hole-in-one from the right-hand start");
}
