# ARC-A

ARC-A (Autonomous Revenue Cycle Agent) is a full-stack hackathon demo for AI-assisted healthcare claim review with Avalanche-backed finalization, validation, and agent reputation.

The current strongest submission story is:

- AI generates claim draft suggestions from a synthetic encounter note
- Claim finalization is payment-gated
- Finalization, validation, and reputation are written on Avalanche Fuji
- The UI exposes chain metadata, registry addresses, and on-chain agent identity

This repo uses synthetic demo data only. No real PHI.

## Stack

- Backend: Node.js, TypeScript, Fastify, Prisma, PostgreSQL, viem
- Frontend: Vite, React, Tailwind, TanStack Query
- Smart contracts: Solidity + Hardhat
- Payment abstraction: `mock` or `x402`

## What changed for the hackathon-ready path

- Added Solidity source for the four on-chain registries:
  - `AgentIdentityRegistry`
  - `ClaimSettlementRegistry`
  - `ClaimValidationRegistry`
  - `AgentReputationRegistry`
- Added Hardhat compile + deployment workflow for Avalanche Fuji
- Added network metadata and explorer links to API responses
- Added `/api/network` and `/api/agents/:agentId/onchain`
- Improved the frontend to present Avalanche evidence instead of only mock/demo copy
- Fixed `finalize` idempotency after auto-validation
- Added an adapter-friendly `X402_VERIFY_URL` hook for settlement verification

## Project layout

- Backend API: `src/`
- Frontend app: `web/`
- Solidity contracts: `contracts/`
- Hardhat config: `hardhat.config.cjs`
- Deployment script: `scripts/deploy-registries.cjs`
- Generated deployment outputs: `deployments/`

## Quick start

1. Copy env values:

```bash
cp .env.example .env
```

2. Start Postgres:

```bash
docker compose up -d postgres
```

3. Install dependencies:

```bash
pnpm install
cd web && npm install
```

4. Run Prisma:

```bash
pnpm exec prisma migrate deploy
pnpm prisma:seed
```

5. Start the backend:

```bash
pnpm dev
```

6. Start the frontend:

```bash
cd web
npm run dev
```

Backend: `http://localhost:3000`
Frontend: `http://localhost:8080`
Swagger: `http://localhost:3000/docs`

## Deploy the registries to Avalanche Fuji

Fill these values in `.env` first:

- `PRIVATE_KEY`
- `RPC_URL`
- `CHAIN_ID=43113`
- `CHAIN_NAME=Avalanche Fuji`
- optionally:
  - `REGISTRY_OWNER_ADDRESS`
  - `DEFAULT_CODER_AGENT_ADDRESS`
  - `DEFAULT_VALIDATOR_AGENT_ADDRESS`

Compile contracts:

```bash
pnpm contracts:compile
```

Deploy to Fuji:

```bash
pnpm contracts:deploy:fuji
```

This writes a file under `deployments/`, for example:

```text
deployments/fuji.json
```

Copy the deployed addresses into `.env`:

- `AGENT_REGISTRY_ADDRESS`
- `SETTLEMENT_REGISTRY_ADDRESS`
- `VALIDATION_REGISTRY_ADDRESS`
- `REPUTATION_REGISTRY_ADDRESS`

Then switch the backend to real on-chain mode:

```env
BLOCKCHAIN_PROVIDER=evm
```

## Payment modes

### Option A: Reliable live demo

Use:

```env
PAYMENT_PROVIDER=mock
MOCK_PAYMENT_AUTO_PAID=true
```

This gives a deterministic demo path while still writing claim/validation/reputation on Avalanche when `BLOCKCHAIN_PROVIDER=evm`.

### Option B: x402-compatible flow

Use:

```env
PAYMENT_PROVIDER=x402
MOCK_PAYMENT_AUTO_PAID=false
X402_RECEIVER_ADDRESS=0x...
X402_NETWORK=eip155:43113
X402_ASSET=USDC
X402_FACILITATOR_URL=http://localhost:8080
X402_VERIFY_URL=http://localhost:8081/verify
```

`X402_VERIFY_URL` is an adapter hook. It should return JSON like:

```json
{
  "status": "paid",
  "providerPaymentReference": "x402_claim_123",
  "raw": {
    "source": "facilitator"
  }
}
```

If the adapter is unavailable and `MOCK_PAYMENT_AUTO_PAID=true`, ARC-A falls back to deterministic hackathon mode.

## Useful API routes

- `GET /health`
- `GET /ready`
- `GET /api/network`
- `POST /api/encounters`
- `POST /api/encounters/:encounterId/analyze`
- `POST /api/claims/:claimId/finalize`
- `POST /api/claims/:claimId/validate`
- `GET /api/claims/:claimId`
- `GET /api/claims/:claimId/download`
- `GET /api/agents/:agentId`
- `GET /api/agents/:agentId/onchain`
- `GET /api/agents/:agentId/reputation`
- `GET /api/dashboard/summary`

## Demo script for judges

1. Open the landing page
2. Submit a synthetic encounter
3. Review AI-generated CPT and ICD-10 suggestions
4. Trigger payment challenge
5. Finalize the claim
6. Show:
   - tx hash
   - chain name
   - registry addresses in dashboard
   - on-chain agent registration
   - audit events

If using `BLOCKCHAIN_PROVIDER=evm`, the dashboard and validation page expose Avalanche Fuji evidence.

## Commands

```bash
pnpm build
pnpm test
pnpm test:integration
pnpm contracts:compile
pnpm contracts:deploy:fuji
```

Frontend:

```bash
cd web
npm run build
npm test
```

## Verification status

Verified locally in this workspace:

- `pnpm contracts:compile`
- `pnpm build`
- `pnpm test`
- `pnpm test:integration`
- `cd web && npm run build`
- `cd web && npm test`

## Known limitation

On this machine, `pnpm install` hit a Windows file-lock issue during `prisma generate` (`EPERM` while renaming `query_engine-windows.dll.node`). The rest of the project compiled and tests passed, but if that lock recurs on your side, close any process holding Prisma files and rerun:

```bash
pnpm exec prisma generate
```

## Submission positioning

For the cleanest hackathon submission, present ARC-A as:

`AI-assisted claim workflow with Avalanche Fuji attestations and x402-compatible payment gating`

Do not present the current repo as:

- ERC-8004 implementation
- custom Avalanche L1 implementation
- encrypted token / ZK privacy product

unless you add those features explicitly before submission.
