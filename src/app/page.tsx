
"use client";

import { useState } from "react";

export default function Home() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("2500");

  async function handlePayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          amountNaira: Number(amount),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Payment initialization failed.");
      }

      window.location.href = result.data.checkoutUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-wider">
            PRINCORA <span className="text-green-500">PAY</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Simple. Secure. Seamless payments.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-7 shadow-2xl">
          <div className="mb-7">
            <p className="text-sm text-slate-400">Payment checkout</p>
            <h2 className="mt-2 text-2xl font-semibold">
              Complete your payment
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Enter your email address to continue.
            </p>
          </div>

          <div className="mb-7 rounded-xl bg-slate-800 p-5">
            <p className="text-xs uppercase tracking-widest text-slate-400">
              Amount due
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Nigerian Naira (NGN)
            </p>
          </div>

          <form onSubmit={handlePayment}>
            <label
              htmlFor="amount"
              className="mb-2 block text-sm font-medium"
            >
              Payment amount (NGN)
            </label>

            <input
              id="amount"
              type="number"
              min="100"
              max="1000000"
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mb-5 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-green-500"
            />
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="customer@example.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-green-500"
            />

            {error && (
              <p className="mt-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Initializing payment..."
                : `Pay ₦${Number(amount || 0).toLocaleString("en-NG")}`}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-5 text-center">
            <p className="text-xs text-slate-400">
              You will be redirected to Paystack's secure checkout.
            </p>
            <p className="mt-3 text-xs font-medium text-green-500">
              PRINCORA PAY · TEST MODE
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Building Value. Transforming Lives.
        </p>
      </div>
    </main>
  );
}
