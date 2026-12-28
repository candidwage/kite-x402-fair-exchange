/**
 * Core Type Definitions for kite-x402-fair-exchange
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

export interface X402PaymentRequirement {
  scheme: "x402";
  network: "kite-testnet" | "kite-mainnet";
  chainId: number; // 2368 for Kite Testnet
  payee: string;
  amount: bigint;
  tokenAddress: string;
  nonce: string;
  expiry: number;
}

export interface X402Receipt {
  receiptId: string;
  payer: string;
  payee: string;
  amount: bigint;
  signature: string;
  timestamp: number;
  blockNumber?: number;
}

export interface AgentConfig {
  agentId: string;
  accountAddress: string;
  rpcEndpoint: string;
  settlementThreshold: bigint;
  timeoutMs: number;
}

export interface ExecutionRecord {
  id: string;
  status: "PENDING" | "VERIFIED" | "FAILED";
  timestamp: number;
  payloadDigest: string;
  receipt?: X402Receipt;
}

/**
 * Validates an X402PaymentRequirement before it is used to construct or
 * verify a payment. Throws a descriptive Error on malformed input so callers
 * fail fast rather than proceeding with invalid payment data.
 */
export function validatePaymentRequirement(
  requirement: X402PaymentRequirement
): void {
  if (!requirement || typeof requirement !== "object") {
    throw new Error("Payment requirement must be a non-null object");
  }

  if (requirement.scheme !== "x402") {
    throw new Error(
      `Unsupported payment scheme: ${String(requirement.scheme)}`
    );
  }

  if (!Number.isInteger(requirement.chainId) || requirement.chainId <= 0) {
    throw new Error(`Invalid chainId: ${String(requirement.chainId)}`);
  }

  if (typeof requirement.payee !== "string" || requirement.payee.trim() === "") {
    throw new Error("Payment requirement payee must be a non-empty string");
  }

  if (
    typeof requirement.tokenAddress !== "string" ||
    requirement.tokenAddress.trim() === ""
  ) {
    throw new Error("Payment requirement tokenAddress must be a non-empty string");
  }

  if (typeof requirement.nonce !== "string" || requirement.nonce.trim() === "") {
    throw new Error("Payment requirement nonce must be a non-empty string");
  }

  if (typeof requirement.amount !== "bigint" || requirement.amount <= 0n) {
    throw new Error("Payment requirement amount must be a positive bigint");
  }

  if (!Number.isFinite(requirement.expiry) || requirement.expiry <= 0) {
    throw new Error(`Invalid expiry: ${String(requirement.expiry)}`);
  }
}

/**
 * Edge-case assertions for validatePaymentRequirement.
 *
 * Kept colocated with the validator so regressions in the fail-fast guards
 * are caught without requiring a separate test harness dependency.
 */
export function assertValidatePaymentRequirementEdgeCases(): void {
  const valid: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x0000000000000000000000000000000000000001",
    amount: 1n,
    tokenAddress: "0x0000000000000000000000000000000000000002",
    nonce: "nonce-1",
    expiry: 1_700_000_000,
  };

  // Sanity check: a well-formed requirement must not throw.
  validatePaymentRequirement(valid);

  const invalidCases: Array<{
    label: string;
    mutate: (req: X402PaymentRequirement) => X402PaymentRequirement;
  }> = [
    {
      label: "unsupported scheme",
      mutate: (req) => ({ ...req, scheme: "x402-v2" as unknown as "x402" }),
    },
    {
      label: "non-integer chainId",
      mutate: (req) => ({ ...req, chainId: 2368.5 }),
    },
    {
      label: "empty payee",
      mutate: (req) => ({ ...req, payee: "   " }),
    },
    {
      label: "empty tokenAddress",
      mutate: (req) => ({ ...req, tokenAddress: "" }),
    },
    {
      label: "empty nonce",
      mutate: (req) => ({ ...req, nonce: "" }),
    },
    {
      label: "zero amount",
      mutate: (req) => ({ ...req, amount: 0n }),
    },
    {
      label: "non-finite expiry",
      mutate: (req) => ({ ...req, expiry: Number.NaN }),
    },
  ];

  for (const { label, mutate } of invalidCases) {
    let threw = false;
    try {
      validatePaymentRequirement(mutate({ ...valid }));
    } catch (err) {
      threw = err instanceof Error && err.message.length > 0;
    }
    if (!threw) {
      throw new Error(
        `validatePaymentRequirement did not reject invalid case: ${label}`
      );
    }
  }
}
