# AevumPay — Demo Video Script

**Video:** `docs/demo-video.mp4` — 1280×720 (720p), 30 fps, H.264 + silent AAC track, **2:46** (166.4 s), 5.2 MB.
**Format:** real UI screenshots + real terminal output, assembled as a narrated-by-text slideshow (English captions for judges, no voice-over).

> **Honest status (also stated in the video itself):** this demo runs on a
> **local Hardhat chain + local backend seed** in frontend demo mode.
> The AevumPay contract is **not yet deployed to the Aevum testnet —
> deployment is pending faucet funds**. Nothing in the video claims
> testnet transactions. The on-chain proof screens are a real local run
> of `contracts/scripts/demo-local.js` (Hardhat in-process network,
> MockERC20 as the tUSD8 stand-in, Hardhat's built-in public test
> accounts — no private keys involved).

## Shot list

| Time | Scene | What is shown | Source |
|------|-------|---------------|--------|
| 0:00 | Title | AevumPay — payment links, automatic splits, spend caps; local-demo disclaimer | Title card |
| 0:05 | Step 1 · Home | Balance, Send/Request pills, Transactions sheet. Rows are split shares from the backend seed (70 = 70% of 100, 225 = 50% of 450) | Real screenshot, `frontend-v2/index.html` + backend `:3001` seed |
| 0:16 | Step 2 · Create link | Request keypad: 100 tUSD8 typed in, live split preview (70.00 / 30.00), "Swipe right to create link" | Real screenshot after real clicks + swipe |
| 0:28 | Link created | Green confirmation: "Payment link created — payments split automatically 70/30" | Real screenshot |
| 0:35 | Step 3 · Links | Link cards: received total, spend cap, freeze/cap/settings actions, on/off toggle (one card already at cap 250 and Off) | Real screenshot |
| 0:45 | Link details | Split breakdown per recipient, cap, shareable `pay.html?link=…` URL | Real screenshot |
| 0:54 | Step 4 · Pay page | Public `pay.html?link=1`: amount, "who gets what" (70.00/30.00), cap progress 300/500 (60%), Pay button. Demo-mode banner visible | Real screenshot, backend link #1 |
| 1:07 | Paid | Payment success screen ("funds split automatically in one transaction") — demo-mode simulation, labelled as such | Real screenshot |
| 1:14 | On-chain proof 1/2 | Terminal: deploy MockERC20 + AevumPay, create link #0 (100 tUSD8, 70/30, cap 250), two payments → balances 70/30 then 140/60, with tx hashes | Real run: `npx hardhat run scripts/demo-local.js` |
| 1:31 | On-chain proof 2/2 | 3rd payment **reverts** `"Spend cap exceeded"`; creator revokes; next payment **reverts** `"Link inactive"`; final state: 200 received, contract balance 0 | Same real run |
| 1:47 | Spend cap UI | Pay page at 450/500 (90%): "cap reached — contract rejects further payments" (UI state; on-chain rejection proven at 1:31) | Real screenshot (backend response patched to the near-cap state) |
| 1:56 | Revoke UI | Revoked link's pay page shows inactive | Real screenshot, backend link #3 |
| 2:04 | Step 5 · Notifications | Recipients notified with their share + tx hash (backend indexer) | Real screenshot |
| 2:13 | History | Transaction detail: payer, time, tx hash, status | Real screenshot |
| 2:23 | Tests 1/2 + 2/2 | `npx hardhat test` — **33 passing** (re-run fresh for this demo) | Real test output |
| 2:37 | Closing | Feature recap + status line (tested 33/33 locally; testnet deployment pending faucet) | Closing card |

## Mapping to PRD §9 demo criteria

1. ✅ Creator makes a 100 tUSD8 link with 70/30 split — 0:16 (UI) and 1:14 (on-chain `createLink`).
2. ✅ Payer opens the link, sees the split, pays — 0:54 → 1:07.
3. ✅ Recipient balances increase per percentage — 1:14 terminal (70/30 → 140/60).
4. ✅ Over-cap payment rejected — 1:31 on-chain revert + 1:47 UI state.
5. ✅ Creator deactivates the link; pay page changes status — 1:31 (revoke tx) + 1:56 UI.
6. ✅ Payment history with tx hashes — 2:04, 2:13 (and hashes in the 1:14 run).

## How it was produced (reproducible)

All build assets live in `docs/demo-build/`:

```bash
# 1. On-chain proof (local Hardhat network, no keys, no testnet)
cd contracts && npx hardhat run scripts/demo-local.js   # -> demo-build/hardhat-demo-output.txt
cd contracts && npx hardhat test                          # 33 passing

# 2. Backend + seed, frontend
cd backend && npm run dev                                 # :3001
curl -X POST http://localhost:3001/api/dev/seed
cd frontend-v2 && python3 -m http.server 8080

# 3. Screenshots (playwright-core + cached Chromium, real clicks/swipe;
#    a fake injected wallet lets the demo-mode pay flow complete)
cd docs/demo-build && node shoot.js                       # -> shots/*.png

# 4. Compose 1280x720 frames with English captions (PIL)
python3 compose.py                                        # -> frames/*.png + frames.json

# 5. Assemble MP4 (ffmpeg xfade chain, 0.6 s crossfades)
python3 build_video.py                                    # -> ../demo-video.mp4
```

Notes for reproduction: the pay-page screenshots use a stub
`window.ethereum` provider (demo mode — no real wallet, no real
transaction), and ethers UMD is served from the backend's local
`node_modules` because the jsdelivr CDN was unreachable from the build
VM. The "cap reached" pay-page shot patches the backend link response
to a near-cap state; the actual cap enforcement is proven by the
on-chain revert at 1:31.

## Limitations

- No voice-over; explanation is on-screen text (by design — readable
  without audio).
- Frontend scenes are stills with crossfades, not live screen
  recording; every still is a real screenshot of the running app after
  real interactions (clicks, keypad typing, swipe-to-confirm).
- The app UI itself is in Indonesian (product decision); video captions
  translate the key points into English.
- Testnet deployment, explorer links and real tUSD8 balances will
  replace the local chain once faucet funds arrive — the same script
  flow then runs unchanged against Aevum.
