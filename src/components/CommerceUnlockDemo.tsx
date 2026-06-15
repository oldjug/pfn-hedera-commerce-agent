"use client";

import { useState } from "react";

import type {
  CommerceOrder,
  CommerceReceipt,
  GatedContent,
  PaymentProof,
  VerificationCheck,
} from "@/lib/commerce/types";

type PaymentRequestResponse = {
  ok: true;
  order: CommerceOrder;
  orderToken: string;
  paymentInstructions: {
    network: string;
    asset: string;
    recipientAccountId: string;
    amountHbar: string;
    memo: string;
    note: string;
  };
};

type VerificationResponse = {
  ok: true;
  proof: PaymentProof;
  verificationToken: string;
};

type UnlockResponse = {
  ok: true;
  content: GatedContent;
  receipt: CommerceReceipt;
};

type ApiError = {
  ok: false;
  error: string;
  checks?: VerificationCheck[];
};

async function postAgent<T extends { ok: true }>(body: Record<string, string>) {
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as T | ApiError;

  if (!response.ok || result.ok === false) {
    throw result;
  }

  return result as T;
}

function stageTone(
  isComplete: boolean,
  isActive: boolean,
): "complete" | "active" | "locked" {
  if (isComplete) return "complete";
  if (isActive) return "active";
  return "locked";
}

export function CommerceUnlockDemo() {
  const [paymentRequest, setPaymentRequest] =
    useState<PaymentRequestResponse | null>(null);
  const [verification, setVerification] =
    useState<VerificationResponse | null>(null);
  const [unlock, setUnlock] = useState<UnlockResponse | null>(null);
  const [transactionId, setTransactionId] = useState("");
  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  async function requestPayment() {
    setBusyStep("request");
    setError(null);

    try {
      const result = await postAgent<PaymentRequestResponse>({
        message: "Create a payment request for the Store Manager Starter Pack.",
      });
      setPaymentRequest(result);
      setVerification(null);
      setUnlock(null);
    } catch (caught) {
      setError(caught as ApiError);
    } finally {
      setBusyStep(null);
    }
  }

  async function verifyPayment() {
    if (!paymentRequest) return;
    setBusyStep("verify");
    setError(null);

    try {
      const result = await postAgent<VerificationResponse>({
        message: "Verify this Hedera transaction as paid.",
        orderToken: paymentRequest.orderToken,
        transactionId,
      });
      setVerification(result);
      setUnlock(null);
    } catch (caught) {
      setError(caught as ApiError);
    } finally {
      setBusyStep(null);
    }
  }

  async function unlockContent() {
    if (!verification) return;
    setBusyStep("unlock");
    setError(null);

    try {
      const result = await postAgent<UnlockResponse>({
        message: "Unlock and deliver the paid starter pack.",
        verificationToken: verification.verificationToken,
      });
      setUnlock(result);
    } catch (caught) {
      setError(caught as ApiError);
    } finally {
      setBusyStep(null);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">PF</span>
          <span>Commerce Unlock Agent</span>
        </div>
        <span className="network-pill">
          <span className="network-dot" />
          Hedera testnet
        </span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">Issue #77 bounty sprint</p>
          <h1>Pay. Prove. Unlock.</h1>
          <p className="lede">
            A small Hedera commerce agent that creates an HBAR payment request,
            verifies transaction proof through the mirror node, unlocks gated
            digital content, and issues a local receipt.
          </p>

          <div className="doctrine-row" aria-label="Demo safeguards">
            <span className="doctrine">No custody</span>
            <span className="doctrine">No private keys</span>
            <span className="doctrine">Mirror-node verified</span>
            <span className="doctrine">Testnet only</span>
          </div>

          <article className="product-card">
            <div className="product-art" aria-hidden="true">
              STARTER
            </div>
            <div className="product-copy">
              <p className="eyebrow">Gated digital product</p>
              <h2>Store Manager Starter Pack</h2>
              <p>
                Practical worksheets for product setup, order operations, and
                receipt-proof handoff.
              </p>
              <div className="product-meta">
                <span>Digital delivery</span>
                <span>HBAR payment</span>
                <span>Proof-gated</span>
              </div>
            </div>
          </article>
        </div>

        <aside className="agent-card">
          <div className="agent-header">
            <div>
              <p className="eyebrow">Agent workspace</p>
              <h2>Commerce flow</h2>
              <p>Agent Kit return-bytes posture. User signs externally.</p>
            </div>
            <span className="status-pill">
              {unlock ? "Unlocked" : verification ? "Verified" : "Ready"}
            </span>
          </div>

          <div className="agent-body">
            <section
              className="stage-card"
              data-tone={stageTone(Boolean(paymentRequest), !paymentRequest)}
            >
              <div className="stage-heading">
                <h3>Payment request</h3>
                <span className="step-number">01</span>
              </div>
              {!paymentRequest ? (
                <>
                  <p>
                    Ask the agent to prepare a signed, expiring HBAR payment
                    request for this product.
                  </p>
                  <button
                    className="primary-button"
                    disabled={busyStep !== null}
                    onClick={requestPayment}
                    type="button"
                  >
                    {busyStep === "request"
                      ? "Preparing..."
                      : "Request starter pack"}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Send exactly as instructed from a Hedera testnet wallet you
                    control.
                  </p>
                  <dl className="proof-grid">
                    <div className="proof-row">
                      <dt>Amount</dt>
                      <dd>{paymentRequest.order.amountHbar} HBAR</dd>
                    </div>
                    <div className="proof-row">
                      <dt>Recipient</dt>
                      <dd>{paymentRequest.order.recipientAccountId}</dd>
                    </div>
                    <div className="proof-row">
                      <dt>Memo</dt>
                      <dd>{paymentRequest.order.memo}</dd>
                    </div>
                    <div className="proof-row">
                      <dt>Order</dt>
                      <dd>{paymentRequest.order.orderId}</dd>
                    </div>
                  </dl>
                </>
              )}
            </section>

            <section
              className="stage-card"
              data-tone={stageTone(Boolean(verification), Boolean(paymentRequest))}
            >
              <div className="stage-heading">
                <h3>Verify proof</h3>
                <span className="step-number">02</span>
              </div>
              <p>
                Paste the Hedera transaction ID. The agent checks success,
                recipient, minimum amount, and exact order memo.
              </p>
              <div className="input-row">
                <input
                  aria-label="Hedera transaction ID"
                  className="transaction-input"
                  disabled={!paymentRequest || busyStep !== null}
                  onChange={(event) => setTransactionId(event.target.value)}
                  placeholder="0.0.123@1700000000.123456789"
                  value={transactionId}
                />
                <button
                  className="secondary-button"
                  disabled={
                    !paymentRequest ||
                    !transactionId.trim() ||
                    busyStep !== null
                  }
                  onClick={verifyPayment}
                  type="button"
                >
                  {busyStep === "verify" ? "Checking..." : "Verify"}
                </button>
              </div>
              {verification ? (
                <ul className="check-list">
                  {verification.proof.checks.map((check) => (
                    <li key={check.key}>
                      <span className="check">OK</span>
                      <span>{check.label}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section
              className="stage-card"
              data-tone={stageTone(Boolean(unlock), Boolean(verification))}
            >
              <div className="stage-heading">
                <h3>Unlock delivery</h3>
                <span className="step-number">03</span>
              </div>
              {!unlock ? (
                <>
                  <p>
                    Content remains locked until the server validates a signed
                    successful verification token.
                  </p>
                  <button
                    className="primary-button"
                    disabled={!verification || busyStep !== null}
                    onClick={unlockContent}
                    type="button"
                  >
                    {busyStep === "unlock"
                      ? "Unlocking..."
                      : "Unlock starter pack"}
                  </button>
                </>
              ) : (
                <>
                  <p>{unlock.content.description}</p>
                  <ul className="content-list">
                    {unlock.content.modules.map((module) => (
                      <li key={module.title}>
                        <span className="check">+</span>
                        <span>
                          <strong>{module.title}</strong>
                          <br />
                          {module.summary}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {unlock ? (
              <section className="stage-card receipt">
                <div className="stage-heading">
                  <h3>Receipt / proof</h3>
                  <span className="step-number">ISSUED</span>
                </div>
                <dl className="proof-grid">
                  <div className="proof-row">
                    <dt>Receipt</dt>
                    <dd>{unlock.receipt.receiptId}</dd>
                  </div>
                  <div className="proof-row">
                    <dt>Transaction</dt>
                    <dd>{unlock.receipt.transactionId}</dd>
                  </div>
                  <div className="proof-row">
                    <dt>Consensus</dt>
                    <dd>{unlock.receipt.consensusTimestamp}</dd>
                  </div>
                  <div className="proof-row">
                    <dt>HCS</dt>
                    <dd>{unlock.receipt.hcsProof.status}</dd>
                  </div>
                </dl>
                <p className="receipt-hash">
                  SHA-256 {unlock.receipt.proofHash}
                </p>
              </section>
            ) : null}

            {error ? (
              <div className="error-box" role="alert">
                <strong>Flow blocked.</strong> {error.error}
                {error.checks ? (
                  <ul className="check-list">
                    {error.checks
                      .filter((check) => !check.passed)
                      .map((check) => (
                        <li key={check.key}>
                          {check.label}: expected {check.expected}; observed{" "}
                          {check.observed}
                        </li>
                      ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        </aside>
      </section>

      <p className="footer-note">
        This bounty demo applies the PFN commerce pattern without becoming PFN
        core. It does not mint Profile NFTs, bridge assets, custody funds, or
        execute across chains. HCS submission is deliberately signer-required
        when configured.
      </p>
    </main>
  );
}
