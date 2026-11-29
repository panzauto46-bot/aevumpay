# AevumPay — Stablecoin Payment Links with Automatic Splits & Spend Caps

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Solidity 0.8.24](https://img.shields.io/badge/Solidity-0.8.24-363636.svg)
![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933.svg)
![Network: Aevum Testnet 44005](https://img.shields.io/badge/Network-Aevum%20Testnet%2044005-orange.svg)
![Token: tUSD8](https://img.shields.io/badge/Token-tUSD8-green.svg)

AevumPay is a stablecoin payment app on the **Aevum testnet** (the QDay test network, chain ID `44005`) that lets a creator share one **payment link** with a fixed amount in **tUSD8** (the testnet stablecoin used for payments). When someone pays, a smart contract **splits the payment automatically** across up to 10 recipients by percentage, enforces an optional **spend cap** (a maximum total the link may receive), and records everything on-chain. It was built for the **Aevum Builder Challenge #1 (QDay)** on DoraHacks as one practical, end-to-end stablecoin payment flow.

**Who it is for:** freelancers and creators who split income with collaborators, small merchants who want a shareable payment link without a website, and small teams that receive project payments together. **What it is not:** a wallet, an exchange, or a mainnet product — it runs on a testnet with test tokens only, and it holds no funds.

> **Current status (honest):** the smart contract, backend, and frontend are complete and tested locally (33/33 contract tests pass), but the contract is **not yet deployed to Aevum testnet** — deployment is waiting on testnet faucet funds for the deployer wallet. Until then the frontend runs in **demo mode** (see [Demo mode vs live mode](#demo-mode-vs-live-mode)). The demo video shows the full flow on a local Hardhat chain and is labeled as such.

## Key Features

- **Payment links** — create a link with a title and a fixed tUSD8 amount; share it anywhere (chat, social, invoice). The public pay page is `pay.html?link=<id>`.
- **Automatic splits** — up to 10 recipients per link, shares in basis points (bps; 10000 = 100%), distributed atomically in a single transaction. Rounding dust goes to the first recipient, so shares always sum exactly to the paid amount.
- **Spend caps** — an optional on-chain maximum total per link (`0` = unlimited). Payments beyond the cap revert in the contract with `Spend cap exceeded` — the limit is enforced on-chain, not just in the UI.
- **Instant revoke** — only the link creator can deactivate a link (`revokeLink`) or change its cap (`setSpendCap`). Inactive links cannot be paid.
- **Full transparency** — every action emits an on-chain event (`LinkCreated`, `PaymentReceived`, `LinkRevoked`, `SpendCapUpdated`); history is readable from the block explorer.
- **Guided wallet flow** — MetaMask connection with automatic switch to the Aevum network, real tUSD8 balance read via RPC, and a guided approve → pay flow with plain-language statuses.
- **Receive QR & notifications** — a QR code for receiving, payment history with explorer links, and payment notifications served by the optional backend.
- **Complete UI states** — empty, loading, error, wrong-network, inactive-link, cap-reached, and success states on every screen.

## How It Works

1. **Creator** connects a wallet and creates a payment link: title, amount, recipients + percentages, optional spend cap. The UI validates that shares total exactly 100%.
2. **Payer** opens the link (`pay.html?link=<id>`), sees exactly who receives what, connects a wallet, and pays (approve → pay).
3. **Contract** pulls the tUSD8 via `transferFrom` and distributes the split to all recipients in the same transaction. Funds never sit in the contract — there is no withdraw function.
4. **Dashboard** shows links, totals, and payment history with explorer links. An optional backend indexer caches on-chain events for fast reads; the chain stays the source of truth.

## Architecture

```mermaid
flowchart TB
    subgraph Users
        C[Creator<br/>freelancer / merchant]
        P[Payer]
    end

    subgraph FE["Frontend (frontend-v2/) — plain HTML/CSS/JS, ethers v6"]
        DASH[Dashboard, Links, History]
        CREATE[Create link / Send]
        PAY[Public pay page<br/>pay.html?link=id]
        SET[Link settings: cap + revoke]
    end

    subgraph BE["Backend (backend/, optional) — Express + SQLite"]
        API[REST API<br/>links, payments, notifications]
        IDX[Event indexer<br/>polls chain events]
    end

    subgraph Chain["Aevum testnet (QDay, chain 44005)"]
        CONTRACT[AevumPay.sol<br/>links, splits, caps, revoke]
        TOKEN[tUSD8 ERC-20<br/>6 decimals]
        EXPLORER[Block explorer]
    end

    C -->|connect wallet| DASH
    C --> CREATE
    C --> SET
    P -->|open link| PAY

    CREATE -->|createLink| CONTRACT
    PAY -->|approve + pay| CONTRACT
    SET -->|revokeLink / setSpendCap| CONTRACT
    DASH -->|read state| CONTRACT
    DASH -->|fast reads| API

    CONTRACT -->|transferFrom + split transfers| TOKEN
    CONTRACT -->|emit events| EXPLORER
    IDX -->|poll events| CONTRACT
    IDX --> API
```

**Payment flow (sequence):**

```mermaid
sequenceDiagram
    actor Creator
    actor Payer
    participant UI as Frontend
    participant C as AevumPay.sol
    participant T as tUSD8 (ERC-20)

    Creator->>UI: Title, amount, recipients + bps, spend cap
    UI->>C: createLink(...)
    C-->>UI: Event LinkCreated(linkId)
    UI-->>Creator: Shareable link pay.html?link=id

    Payer->>UI: Open link
    UI->>C: getLink(linkId)
    C-->>UI: Link detail + split breakdown
    Payer->>UI: Pay
    UI->>T: approve(AevumPay, amount)
    UI->>C: pay(linkId)
    C->>C: Checks: active + spend cap
    C->>C: Effects: totalReceived += amount
    C->>T: transferFrom(payer, contract, amount)
    C->>T: transfer to each recipient (dust to first)
    C-->>UI: Event PaymentReceived
    UI-->>Payer: Success + explorer link
```

**Design decisions:** all payment state lives on-chain (transparent, verifiable by judges, no server to trust); the backend is a read-only cache and holds no funds and no private keys; splits use basis points for exact percentages without floating point; distribution is atomic in one transaction so the payer confirms once and no funds can get stuck.

## Aevum Testnet (QDay)

| Item | Value |
|------|-------|
| Network | QDay Aevum (testnet) |
| Chain ID | `44005` (`0xABE5`) |
| RPC URL | `https://rpc-test.qday.info` |
| Block explorer | `https://explorer-test.qday.info` |
| Native gas token | tQDAY (18 decimals) |
| Payment token | tUSD8 (ERC-20, **6 decimals**) — `0x456569838f1d43009A91ebA4263147Afd7233483` |
| EVM version | Shanghai (Cancun opcodes are not available on Aevum) |

These values were verified live against the RPC (chain ID, block number, `decimals()` = 6, `symbol()` = `tUSD8`). Full research notes, faucet options, and source links: [docs/aevum-testnet-research.md](docs/aevum-testnet-research.md).

## Smart Contract

`contracts/contracts/AevumPay.sol` (Solidity `^0.8.20`, compiled with 0.8.24, optimizer 200 runs). The payment token address is injected at deploy time, so the same contract works on any network.

### Functions

| Function | Access | Description |
|----------|--------|-------------|
| `createLink(title, amount, recipients, bps, spendCap)` | Public | Creates a payment link. Validates: amount > 0, 1–10 recipients, no zero addresses, every share > 0 bps, shares sum to exactly 10000. Returns the new `linkId`. |
| `pay(linkId)` | Public, `nonReentrant` | Pays a link. The payer must first `approve` the contract. Checks the link is active and within its spend cap, then pulls the tokens and distributes the split atomically. |
| `revokeLink(linkId)` | Creator only | Deactivates a link; a revoked link can no longer be paid. |
| `setSpendCap(linkId, newCap)` | Creator only | Changes the spend cap (`0` = unlimited). |
| `getLink(linkId)` | View | Full link detail, including the recipient split. |
| `getLinksByCreator(creator)` | View | All link ids created by an address, in creation order. |
| `totalLinks()` | View | Total number of links ever created. |

### Events

| Event | Emitted when |
|-------|--------------|
| `LinkCreated(linkId, creator, amount, spendCap)` | A link is created. |
| `PaymentReceived(linkId, payer, amount, totalReceived)` | A payment succeeds and the split is distributed. |
| `LinkRevoked(linkId)` | The creator deactivates a link. |
| `SpendCapUpdated(linkId, newCap)` | The creator changes a spend cap. |

### Security

- **Checks-effects-interactions:** `totalReceived` is updated before any external token transfer.
- **Reentrancy guard:** a minimal guard protects `pay`.
- **No free withdraw:** funds flow payer → recipients inside the same transaction; nothing can be drained from the contract later.
- **Least privilege:** only a link's creator can revoke it or change its cap.
- **Exact accounting:** split shares use integer basis-point math; rounding dust is added to the first recipient so shares always sum to the paid amount.
- **Clear revert reasons** (`Link inactive`, `Spend cap exceeded`, `Only creator can revoke`, …) so the UI can show plain-language errors.
- `contracts/contracts/MockERC20.sol` is a test-only token stand-in used by the local tests and demo; it is never used on testnet, where the real tUSD8 is required.

## Backend (optional indexer/cache)

`backend/` is a Node/Express + SQLite service (port `3001`) that indexes AevumPay events into a local cache and serves payment notifications. It is **read-only by design**: no funds, no private keys, no ability to change contract state. The chain remains the source of truth. Full details: [backend/README.md](backend/README.md).

### API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Server status, indexer status, data counts. |
| GET | `/api/links?creator=0x...` | List links (optional creator filter). |
| GET | `/api/links/:id` | Link detail + split recipients. |
| GET | `/api/links/:id/payments` | Payment history for one link. |
| GET | `/api/payments?address=0x...` | Payments received by an address (including its split share). |
| POST | `/api/notify/subscribe` | Register an address for payment notifications (body `{"address":"0x..."}`). |
| GET | `/api/notifications?address=0x...` | Payment notifications for an address. |
| POST | `/api/dev/seed` | Demo seed data (development only; 404 in production). |

Amounts are returned both as human units (`amount`, e.g. `"100.0"`) and base units (`amountWei`). The indexer is idempotent (payments are unique per `(tx_hash, log_index)`) and stays inactive — without error — until `AEVUM_RPC_URL` and `AEVUMPAY_CONTRACT_ADDRESS` are set after deployment.

## Frontend

`frontend-v2/` is plain HTML/CSS/JS with **no build step** (ethers.js v6 for wallet and contract calls). Network configuration is centralized in `frontend-v2/js/config.js` — chain ID, RPC, explorer, tUSD8 address/decimals, backend URL, and the AevumPay contract address.

| Page / file | Purpose |
|-------------|---------|
| `index.html` | Main app: home dashboard, create link, links list, recipients, send flow, history + transaction detail, notifications, onboarding. |
| `pay.html?link=<id>` | Public payment page: link title, amount, split breakdown, spend-cap progress, connect + pay (approve → pay), explorer links. Handles not-found, inactive, cap-reached, and success states. |
| `js/wallet.js` | MetaMask connection, automatic switch/add of the Aevum network (chain `44005`), real tUSD8 balance via RPC. |
| `js/api.js` | Backend API client with mock-data fallback when the backend is unreachable. |
| `js/pay.js` | Public pay page logic. |
| `js/config.js` | Central network/token/contract configuration. |
| `js/mock-data.js` | Demo data used when no contract is deployed. |
| `js/abi.js` | AevumPay contract ABI used by the frontend. |

### Demo mode vs live mode

- **Demo mode (current):** `contract.address` in `frontend-v2/js/config.js` is empty because the contract is not deployed yet. The UI runs on backend API data with mock-data fallback; wallet connection and tUSD8 balance reads are real, but on-chain writes (create link / pay / revoke / cap) are simulated.
- **Live mode:** fill in the deployed `contract.address` (and `AEVUMPAY_CONTRACT_ADDRESS` in the backend `.env` file, copied from `backend/.env.example`). On-chain create/send/revoke/cap and the event indexer activate automatically — no other code changes needed.

## Quick Start

Requirements: Node.js >= 20 (backend), npm, and any static file server for the frontend. A browser wallet (MetaMask) is only needed for live testnet use.

### 1. Frontend (no build step)

```bash
cd frontend-v2
python3 -m http.server 8080
# open http://localhost:8080
# public pay page: http://localhost:8080/pay.html?link=1
```

### 2. Backend (optional, port 3001)

```bash
cd backend
npm install
cp .env.example .env   # may stay empty for demo; fill RPC + contract address after deployment
npm run dev            # http://localhost:3001 — health check: GET /api/health
# demo seed (development only):
curl -X POST http://localhost:3001/api/dev/seed
```

### 3. Contract tests (Hardhat)

```bash
cd contracts
npm install
npx hardhat test       # 33 tests: split exactness, rounding dust, spend cap, revoke, access control
```

### 4. Local end-to-end demo (no testnet needed)

```bash
cd contracts
npx hardhat run scripts/demo-local.js
```

Runs the full flow on a local Hardhat chain with `MockERC20`: create a 100 tUSD8 link split 70/30 with a 250 spend cap, pay twice (recipients receive 140 / 60), a third payment reverts on the cap, then revoke makes the next payment revert as inactive.

### 5. Deploy to Aevum testnet

1. Get testnet funds for the deployer wallet. The documented path for challenge participants is the QDay Discord faucet: join the QDay Discord, get the Verified role, then run `/faucet` in the `#faucet` channel — it sends **1 tQDAY + 5 tUSD8** with no mainnet-balance requirement. (The web faucet at `faucet.qday.info` only pays addresses holding a small ETH/USDT/USDC balance on Ethereum mainnet. Details: [docs/aevum-testnet-research.md](docs/aevum-testnet-research.md).)
2. Configure and deploy:

```bash
cd contracts
cp .env.example .env   # fill AEVUM_RPC_URL=https://rpc-test.qday.info, AEVUM_CHAIN_ID=44005,
                       # PRIVATE_KEY (testnet wallet only), TUSD8_ADDRESS=0x456569838f1d43009A91ebA4263147Afd7233483
npx hardhat run scripts/deploy.js --network aevum
# or from the project root:
node scripts/deploy.js --network aevum
```

3. Put the deployed address into `frontend-v2/js/config.js` (`contract.address`) and the backend `.env` file (`AEVUMPAY_CONTRACT_ADDRESS`, see `backend/.env.example`) to switch from demo mode to live testnet mode.

Note: Aevum runs the Shanghai EVM. If a deployment reverts with `invalid opcode`, set `evmVersion: "shanghai"` and `hardfork: "shanghai"` in `contracts/hardhat.config.js` (see the research notes). Source verification on the Aevum explorer is not working yet per the official starter kit, so cite the contract address plus the exact deployed commit instead.

## Project Structure

```
aevumpay/
├── README.md                    # This file
├── LICENSE                      # MIT
├── PRD.md                       # Product requirements (Indonesian)
├── ARCHITECTURE.md              # System architecture & flow diagrams (Indonesian)
├── ROADMAP.md                   # Phase-by-phase progress checklist (Indonesian)
├── frontend-v2/                 # Web UI (plain HTML/CSS/JS, no build step)
│   ├── index.html               # Main app: dashboard, create link, history, notifications
│   ├── pay.html                 # Public payment page (pay.html?link=<id>)
│   ├── ANIMATION-NOTES.md       # UI animation mapping notes
│   ├── css/
│   │   ├── style.css            # Main styles
│   │   └── integration.css      # Wallet/integration styles
│   └── js/
│       ├── config.js            # Central network/token/contract configuration
│       ├── wallet.js            # MetaMask connect + Aevum network switch (ethers v6)
│       ├── api.js               # Backend API client + mock fallback
│       ├── app.js               # Main app logic
│       ├── pay.js               # Public pay page logic
│       ├── abi.js               # AevumPay ABI
│       └── mock-data.js         # Demo-mode data
├── contracts/                   # Hardhat project (Solidity 0.8.24)
│   ├── hardhat.config.js        # Compiler + Aevum network config (from .env)
│   ├── .env.example             # Deploy configuration template (no secrets)
│   ├── contracts/
│   │   ├── AevumPay.sol         # Payment links, atomic splits, spend caps, revoke
│   │   ├── MockERC20.sol        # Test-only token stand-in (local tests/demo)
│   │   └── interfaces/
│   │       └── IERC20.sol       # ERC-20 interface used for tUSD8
│   ├── scripts/
│   │   ├── deploy.js            # Testnet deployment script
│   │   └── demo-local.js        # Local end-to-end demo (Hardhat chain + MockERC20)
│   └── test/
│       └── AevumPay.test.js     # 33 unit tests
├── backend/                     # Express + SQLite event indexer/cache (read-only, optional)
│   ├── README.md                # Backend docs: endpoints, config, design notes
│   ├── .env.example             # Backend configuration template
│   └── src/
│       ├── server.js            # Entry point (listen + start indexer)
│       ├── app.js               # Express app (CORS, JSON, routes)
│       ├── routes.js            # REST endpoints
│       ├── db.js                # SQLite schema + helpers
│       ├── indexer.js           # Polls contract events into SQLite
│       ├── abi.js               # Minimal AevumPay ABI (events + getLink)
│       └── seed.js              # Demo seed data
├── scripts/
│   └── deploy.js                # Project-root wrapper for the Hardhat deploy script
└── docs/
    └── aevum-testnet-research.md  # Verified Aevum testnet facts (RPC, chain ID, tUSD8, faucet)
```

## Tests & Demo

- **Contract tests:** `contracts/test/AevumPay.test.js` — **33 tests, all passing** (`npx hardhat test`). Coverage: deployment, valid/invalid link creation (bps totals, recipient bounds, zero addresses), split accuracy including rounding dust and 1-wei payments, spend-cap enforcement, revoke and access control, cap updates.
- **Backend:** all endpoints exercised with curl against seeded demo data; a token-decimals bug (18 → 6) was found and fixed during integration testing.
- **Frontend:** verified on localhost with screenshot checks of 9 screens (home, create, links, recipients, notifications, transaction detail, pay page states) with no application JS errors.
- **Demo video:** a 2:46 walkthrough (`docs/demo-video.mp4` in the local workspace; binary assets are git-ignored, so the video is attached to the DoraHacks submission rather than committed). It shows the full create → pay → split → cap-revert → revoke flow on a local Hardhat chain with real transaction hashes, and is labeled honestly as "local demo chain; Aevum testnet deployment pending faucet".

## Roadmap & Current Status

| Phase | Scope | Status |
|-------|-------|--------|
| 0 | Planning: PRD, architecture, roadmap | Done |
| 1 | Frontend UI/UX (interactive, all screens + states) | Done (rebuilt as `frontend-v2/` to match the approved design reference) |
| 2 | Smart contract + unit tests | Done — 33/33 tests pass |
| 3 | Aevum testnet integration | Code done (wallet, config, indexer, pay page); **deployment pending faucet funds** |
| 4 | Demo & submission | Demo video done; GitHub repo + DoraHacks submission pending |

Next steps: claim faucet funds → deploy to Aevum testnet → wire the contract address into frontend/backend config → end-to-end testnet verification → re-record the demo with testnet proof → submit before the 11 December 2026 deadline. Full checklist: [ROADMAP.md](ROADMAP.md).

## Documentation

- [PRD.md](PRD.md) — product requirements (Indonesian)
- [ARCHITECTURE.md](ARCHITECTURE.md) — system architecture and flow diagrams (Indonesian)
- [ROADMAP.md](ROADMAP.md) — phase-by-phase progress (Indonesian)
- [docs/aevum-testnet-research.md](docs/aevum-testnet-research.md) — verified Aevum testnet facts with sources (Indonesian)
- [backend/README.md](backend/README.md) — backend endpoints and configuration (Indonesian)

## Security Notes

- Spend caps and revoke are enforced **in the contract**, not just the UI.
- Splits are atomic: either every recipient is paid in one transaction, or nothing moves.
- No free withdraw; funds are distributed in the same transaction they arrive.
- `.env` files, private keys, `node_modules`, Hardhat artifacts/cache, and backend databases are git-ignored and never committed. Only `.env.example` placeholders are in this repo.
- The backend holds no private keys and cannot move funds; it only reads events.

## License

MIT — see [LICENSE](LICENSE). Free to reuse as a building block for other Aevum/QDay payment apps.
