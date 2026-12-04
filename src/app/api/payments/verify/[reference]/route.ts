
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type PaystackVerificationResponse = {
  status: boolean;
  message: string;
  data?: {
    status: string;
    reference: string;
    amount: number;
    currency: string;
    paid_at?: string;
  };
};

type RouteContext = {
  params: Promise<{ reference: string }>;
};

export async function GET(
  request: Request,
  context: RouteContext
) {
  try {
    const { reference } = await context.params;

    if (!reference || !reference.startsWith("PRC-")) {
      return NextResponse.json(
        { success: false, message: "Invalid payment reference." },
        { status: 400 }
      );
    }

    // Find the original transaction in our database.
    const payment = await prisma.payment.findUnique({
      where: { reference },
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Payment not found." },
        { status: 404 }
      );
    }

    // Successful transactions should not be processed again.
    if (payment.status === "SUCCESS") {
      return NextResponse.json({
        success: true,
        message: "Payment already verified.",
        data: {
          reference: payment.reference,
          status: payment.status,
          amountKobo: payment.amountKobo.toString(),
          currency: payment.currency,
        },
      });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey || !secretKey.startsWith("sk_test_")) {
      throw new Error("Paystack test secret key is not configured.");
    }

    const providerReference =
      payment.providerReference ?? payment.reference;

    // Ask Paystack directly for the transaction status.
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(providerReference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const result =
      (await response.json()) as PaystackVerificationResponse;

    if (!response.ok || !result.status || !result.data) {
      return NextResponse.json(
        {
          success: false,
          message: "Unable to verify payment with Paystack.",
        },
        { status: 502 }
      );
    }

    const transaction = result.data;

    // Confirm the provider returned the expected transaction.
    if (
      transaction.reference !== providerReference ||
      transaction.amount !== Number(payment.amountKobo) ||
      transaction.currency !== payment.currency
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment details do not match our records.",
        },
        { status: 409 }
      );
    }

    let newStatus = payment.status;

    if (transaction.status === "success") {
      newStatus = "SUCCESS";
    } else if (transaction.status === "failed") {
      newStatus = "FAILED";
    } else if (transaction.status === "abandoned") {
      newStatus = "ABANDONED";
    }

    // Update our database only after checking Paystack's response.
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        ...(newStatus === "SUCCESS"
          ? { paidAt: transaction.paid_at ? new Date(transaction.paid_at) : new Date() }
          : {}),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Payment verification completed.",
      data: {
        reference: updatedPayment.reference,
        status: updatedPayment.status,
        amountKobo: updatedPayment.amountKobo.toString(),
        currency: updatedPayment.currency,
      },
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected verification error occurred.",
      },
      { status: 500 }
    );
  }
}
