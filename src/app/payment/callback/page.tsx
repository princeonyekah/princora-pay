
"use client";

import { useEffect, useState } from "react";

type VerificationResult = {
  success: boolean;
  message: string;
  data?: {
    reference: string;
    status: string;
    amountKobo: string;
    currency: string;
  };
};

export default function PaymentCallback() {
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerificationResult | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function verifyPayment() {
      try {
        const params = new URLSearchParams(window.location.search);

        // Paystack may return either parameter.
        const reference =
          params.get("reference") || params.get("trxref");

        if (!reference) {
          if (active) {
            setResult({
              success: false,
              message: "No payment reference was provided.",
            });
            setLoading(false);
          }
          return;
        }

        const response = await fetch(
          `/api/payments/verify/${encodeURIComponent(reference)}`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = (await response.json()) as VerificationResult;

        if (!active) return;

        setResult(data);
        setLoading(false);
      } catch (error) {
        if (!active || controller.signal.aborted) return;

        console.error("Callback verification error:", error);

        setResult({
          success: false,
          message: "Unable to verify payment. Please try again.",
        });

        setLoading(false);
      }
    }

    verifyPayment();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const successful = result?.data?.status === "SUCCESS";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">

        <h1 className="text-2xl font-bold tracking-wider">
          PRINCORA <span className="text-green-500">PAY</span>
        </h1>

        {loading ? (
          <div className="mt-10">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-green-500" />

            <h2 className="mt-5 text-xl font-semibold">
              Verifying payment...
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Please wait while we confirm your transaction with Paystack.
            </p>
          </div>
        ) : successful ? (
          <div className="mt-8">
            <div className="text-5xl text-green-500">✓</div>

            <h2 className="mt-4 text-2xl font-bold text-green-400">
              Payment successful!
            </h2>

            <p className="mt-3 text-sm text-slate-400">
              Your transaction has been verified.
            </p>

            <div className="mt-6 rounded-lg bg-slate-800 p-4 text-left text-sm">
              <p className="break-all">
                <span className="text-slate-400">Reference:</span>{" "}
                {result?.data?.reference}
              </p>

              <p className="mt-3">
                <span className="text-slate-400">Amount:</span>{" "}
                ₦{(
                  Number(result?.data?.amountKobo ?? 0) / 100
                ).toLocaleString("en-NG", {
                  minimumFractionDigits: 2,
                })}
              </p>

              <p className="mt-3">
                <span className="text-slate-400">Status:</span>{" "}
                {result?.data?.status}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-8">
            <div className="text-5xl text-amber-400">!</div>

            <h2 className="mt-4 text-2xl font-bold">
              Payment not confirmed
            </h2>

            <p className="mt-3 text-sm text-slate-400">
              {result?.message}
            </p>

            {result?.data && (
              <p className="mt-3 text-sm text-slate-400">
                Current status: {result.data.status}
              </p>
            )}
          </div>
        )}

        <a
          href="/"
          className="mt-8 inline-block rounded-lg bg-green-600 px-6 py-3 text-sm font-semibold hover:bg-green-500"
        >
          Return to PRINCORA PAY
        </a>

      </div>
    </main>
  );
}
