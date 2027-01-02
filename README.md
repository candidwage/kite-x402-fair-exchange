# kite-x402-fair-exchange

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Zero-Knowledge Contingent Payment & Fair Atomic Exchange Protocol

---

## 🌟 Overview

**`kite-x402-fair-exchange`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ X402FairExchange Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ X402FairExchange Verified Execution & State Anchor ]
```

### 🔐 Verification Flow

1. The gateway issues an `HTTP 402` challenge containing the required payment parameters (amount, asset, recipient, and a unique nonce).
2. The client signs an x402 receipt bound to those exact parameters on Kite Chain, producing a signature the gateway can verify against the challenge.
3. The gateway validates the `X-Payment-Receipt` header — presence, signature against the expected signer, and the receipt's expiry window — and only then executes the requested operation.
4. Malformed, tampered, or expired receipts are rejected before execution, keeping the state anchor consistent and preventing unpaid work from being performed.

> **Note:** Receipts are single-use and bound to the challenge nonce. Replaying a previously accepted receipt will be rejected by the gateway.

> **Note:** A missing or malformed `X-Payment-Receipt` header is rejected before any execution occurs, so no unpaid work is performed.

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/candidwage/kite-x402-fair-exchange.git
cd kite-x402-fair-exchange

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { X402FairExchange, X402PaymentHandler } from "@candidwage/kite-x402-fair-exchange";

// 1. Configure the Agent
//    - agentId: unique identifier for this agent in the KiteAI ecosystem
//    - accountAddress: Kite Chain address that receives/settles payments
//    - rpcEndpoint: Kite Testnet (eip155:2368) JSON-RPC endpoint
//    - settlementThreshold: minimum amount (in base units) before settlement is attempted
//    - timeoutMs: maximum time to wait for receipt verification / RPC calls
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
//    Pass the private key used to sign receipts. `initialize()` prepares the
//    internal state anchor and must be awaited before processing operations.
const engine = new X402FairExchange(config, process.env.AGENT_PRIVATE_KEY!);
await engine.initialize();

// 3. Process an autonomous task
//    `processOperation()` verifies the x402 receipt and returns a result
//    containing a `payloadDigest` that anchors the executed work.
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

### 📝 Usage Notes

* **Initialization order:** `initialize()` sets up the internal state anchor and must be awaited before the first `processOperation()` call. Calling `processOperation()` on an uninitialized engine will fail.
* **`payloadDigest`:** A deterministic digest of the executed work. Persist it alongside your own records if you need to prove which operation a given receipt paid for.
* **`settlementThreshold`:** Expressed in the asset's base units (e.g. wei). Accumulated balances below this value are not settled on-chain.
* **`timeoutMs`:** Applies to both receipt verification and RPC calls; exceeding it rejects the operation rather than executing unpaid work.
* **Receipt header:** Clients retry the request with `X-Payment-Receipt: <signature>`. Receipts are single-use and bound to the challenge nonce, so a new challenge must be requested for each operation. A missing or malformed header is rejected before execution.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions, including rejection paths for malformed or expired receipt headers.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
