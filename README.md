# TT Block Survival — Fabric 1.21.11

Single-player Fabric client mod combining an Infinite Block-style HP challenge with TikTok LIVE survival events.

## Game
- Aim at a block and press **G** to set it as the target.
- Each mining hit removes 1 HP from its 200 HP pool.
- When it reaches 0, keep it at 0 for 10 seconds to complete the round.
- The compact HUD stays in the upper-left and does not cover the center.

## TikTok
Account default: **@namo_mc045**.
The local Node bridge listens on 127.0.0.1:8787 and connects to the LIVE account when a stream is available.
- Gift: increases target HP by 5 per repeat unit (max 100 per event).
- Follow: decreases target HP by 10 and triggers a zombie event.
- Likes and shares reduce HP.
- Start the bridge with Node.js 20+: `cd bridge && npm install && npm start`.

The bridge is a separate local process; the Fabric mod polls it while Minecraft is open.

## Build
Requires Java 21 and Gradle. Run `gradle build`; install the remapped JAR from `build/libs` into the Fabric mods folder.