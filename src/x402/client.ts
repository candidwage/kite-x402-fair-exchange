import crypto from "crypto";
import { X402PaymentRequirement, X402Receipt } from "../types";

/**
 * Client-side handler for the x402 payment flow.
 *
 * Responsibilities:
 * - Parse a `WWW-Authenticate` challenge returned with an HTTP 402 response.
 * - Produce a signed receipt that satisfies the challenge.
 * - Verify receipts on the payee side before releasing a resource.
 */
export class X402PaymentHandler {
  private readonly privateKey: string;
  public readonly accountAddress: string;

  constructor(privateKey: string, accountAddress: string) {
    this.privateKey = privateKey;
    this.accountAddress = accountAddress;
  }

  /**
   * Parse WWW-Authenticate header from HTTP 402 Payment Required response.
   *
   * The header is a comma-separated list of `key=value` pairs, where values may
   * be wrapped in double quotes. Recognized keys are `payee`, `amount`,
   * `token`, `nonce`, and `expiry`. Unknown keys are ignored.
   *
   * Defaults are applied for `scheme` (`"x402"`), `chainId` (`2368`), and
   * `network` (`"kite-testnet"`) when not present in the header.
   *
   * @param headerValue - Raw value of the `WWW-Authenticate` header.
   * @returns The parsed payment requirement.
   */
  public parseChallenge(headerValue: string): X402PaymentRequirement {
    const parts = headerValue.split(",").map((s) => s.trim());
    const result: Partial<X402PaymentRequirement> = {
      scheme: "x402",
      chainId: 2368,
      network: "kite-testnet",
    };

    for (const part of parts) {
      const [key, val] = part.split("=").map((v) => v.trim().replace(/^"|"$/g, ""));
      if (key === "payee") result.payee = val;
      if (key === "amount") result.amount = BigInt(val);
      if (key === "token") result.tokenAddress = val;
      if (key === "nonce") result.nonce = val;
      if (key === "expiry") result.expiry = parseInt(val, 10);
    }

    return result as X402PaymentRequirement;
  }

  /**
   * Generates a signed cryptographic receipt satisfying the x402 challenge.
   *
   * A random receipt id is created and combined with the payer address, payee,
   * amount, nonce, and a millisecond timestamp into a digest payload. The
   * payload is signed with HMAC-SHA256 using the handler's private key.
   *
   * @param req - The payment requirement obtained from {@link parseChallenge}.
   * @returns A receipt containing the signature and metadata needed for verification.
   */
  public generateReceipt(req: X402PaymentRequirement): X402Receipt {
    const receiptId = `rcpt_${crypto.randomBytes(12).toString("hex")}`;
    const timestamp = Date.now();
    const digestPayload = `${receiptId}:${this.accountAddress}:${req.payee}:${req.amount}:${req.nonce}:${timestamp}`;
    const signature = crypto.createHmac("sha256", this.privateKey).update(digestPayload).digest("hex");

    return {
      receiptId,
      payer: this.accountAddress,
      payee: req.payee,
      amount: req.amount,
      signature,
      timestamp,
    };
  }

  /**
   * Verifies receipt authenticity on payee side.
   *
   * Checks that the receipt targets the expected payee (case-insensitive), pays
   * at least the required amount, and arrives before the challenge expiry. The
   * signature is only checked for presence here; full HMAC verification should
   * be performed by the caller with the shared secret.
   *
   * @param receipt - Receipt produced by {@link generateReceipt}.
   * @param req - The original payment requirement to validate against.
   * @returns `true` if the receipt passes the structural and timing checks.
   */
  public verifyReceipt(receipt: X402Receipt, req: X402PaymentRequirement): boolean {
    if (receipt.payee.toLowerCase() !== req.payee.toLowerCase()) return false;
    if (receipt.amount < req.amount) return false;
    if (Date.now() > req.expiry) return false;
    return Boolean(receipt.signature && receipt.signature.length > 0);
  }
}
