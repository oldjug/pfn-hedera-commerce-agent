# Pro File Commerce Unlock Agent

A standalone Hedera bounty demo that applies one narrow PFN commerce pattern:

```text
agent -> payment request -> Hedera payment proof -> unlock -> receipt/proof
```
# PFN Hedera Commerce Agent

Public demo repository for ProfileNFT / PFN guarded commerce agent workflows.

## Copyright and License Notice

Copyright © 2026 Oldjug / Pro File NFT LLC. All rights reserved.

This repository is publicly viewable for demonstration, review, and reference only.

No license is granted to copy, modify, redistribute, sublicense, commercialize, deploy, or reuse thi

The product is a gated **Store Manager Starter Pack**. The demo creates an HBAR
payment request for Hedera testnet, verifies the submitted transaction through
the public mirror node, unlocks local digital content, and issues a receipt.

Hosted demo:
[pfn-hedera-commerce-agent.vercel.app](https://pfn-hedera-commerce-agent.vercel.app)

This is not PFN core runtime and does not implement Profile NFT minting,
cross-chain rails, custody, arbitrage, or a full Store Manager.

## Why it fits the Hedera Commerce Agent bounty

The agent turns a protected digital service into a Hedera-native commerce flow:
it prepares an HBAR payment request, keeps signing in the customer's wallet,
uses Hedera mirror-node evidence as the unlock authority, and produces a
receipt tied to the consensus transaction. Hedera is the payment and proof
rail, not a decorative network label.

## Safety model

- Testnet only.
- No private key, seed phrase, wallet session, or custodial account.
- The customer sends HBAR from a wallet they control.
- Payment verification checks transaction success, crypto-transfer type,
  recipient, minimum amount, and exact order memo.
- Order and verification state use expiring server-signed tokens. No database is
  required.
- Content unlock requires a valid signed verification token containing all
  successful proof checks.
- HCS proof is optional. When a topic is configured, the demo reports that an
  external signer is required. It never pretends that a message was submitted.

## Demo limitation

The sprint is intentionally stateless and has no database. A valid transaction
can therefore be submitted again with the same signed order before its
verification authorization expires, but it only unlocks the same starter pack.
A production commerce system must persist and reject previously consumed
transaction IDs or receipt IDs.

## Stack

- Next.js 16 App Router
- React 19
- Hedera Agent Kit 4 in `RETURN_BYTES` mode
- Hiero SDK peer dependency
- Hedera testnet mirror node REST API
- Vitest

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example`.

3. Set a real Hedera testnet recipient account and a random signing secret:

   ```dotenv
   HEDERA_NETWORK=testnet
   HEDERA_RECIPIENT_ACCOUNT_ID=0.0.1234567
   HEDERA_PAYMENT_AMOUNT_HBAR=1
   HEDERA_MIRROR_NODE_URL=https://testnet.mirrornode.hedera.com
   ORDER_SIGNING_SECRET=replace-with-at-least-32-random-characters
   HEDERA_PROOF_TOPIC_ID=
   ```

   Do not add a Hedera private key. The application neither needs nor accepts
   one.

4. Start the app:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Demo flow

1. Select **Request starter pack**.
2. Send the displayed HBAR amount to the displayed testnet recipient.
3. Include the exact order memo.
4. Paste the Hedera transaction ID.
5. Select **Verify**.
6. After all mirror-node checks pass, select **Unlock starter pack**.
7. Review the gated content and receipt/proof card.

The API can also be exercised directly:

- `POST /api/agent`
- `POST /api/orders/create`
- `POST /api/orders/verify`
- `POST /api/orders/unlock`
- `GET /api/hedera/capabilities`

## Hedera AI Studio coverage

The capability endpoint reports the demo's current integration truth:

```json
{
  "agentKit": {
    "status": "included"
  },
  "paymentPath": {
    "status": "active",
    "detail": "HBAR payment request verified through the Hedera testnet mirror node."
  },
  "hcsProof": {
    "status": "manual_signer_required"
  },
  "x402": {
    "status": "documented_future_path",
    "detail": "The current demo does not perform HTTP 402 facilitator verification or settlement."
  }
}
```

This is an honest coverage statement, not a claim that every Hedera AI Studio
component is active. The live path in this sprint is HBAR payment proof through
the mirror node. HCS needs an external signer, and x402 settlement is not wired.

## API outline

Create:

```json
{
  "message": "Create a payment request for the Store Manager Starter Pack."
}
```

Verify:

```json
{
  "message": "Verify this Hedera transaction as paid.",
  "orderToken": "<signed order token>",
  "transactionId": "0.0.123@1700000000.123456789"
}
```

Unlock:

```json
{
  "message": "Unlock and deliver the paid starter pack.",
  "verificationToken": "<signed verification token>"
}
```

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## HCS proof status

The receipt model prepares a deterministic SHA-256 proof hash. If
`HEDERA_PROOF_TOPIC_ID` is configured, the receipt marks the proof
`manual_signer_required`. Actual HCS submission is intentionally outside this
no-custody sprint because topic submission needs an authorized payer/signature.

## Hedera tool feedback

Required Agent Kit feedback:
[lightweight no-custody commerce verification path](https://github.com/hashgraph/hedera-agent-kit-js/issues/930).

## Bounty submission checklist

- [x] Publish the public GitHub repository.
- [x] File Hedera Agent Kit feedback.
- [x] Configure the real Hedera testnet recipient.
- [x] Deploy the hosted demo with server-only environment values.
- [x] Confirm no private key appears in source, logs, or environment examples.
- [ ] Run the complete HBAR payment and unlock flow.
- [ ] Capture the mirror-node transaction proof.
- [ ] Capture the unlocked content and receipt card.
- [ ] Record HCS as optional/signer-required unless a safe external signing flow
      is added in a later lane.
