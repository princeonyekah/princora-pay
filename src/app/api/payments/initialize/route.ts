
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { initializePaystackPayment } from "@/lib/paystack";

// Validate incoming payment requests BEFORE handling them.
const paymentSchema = z.object({
  email: z.string().email("Please provide a valid email address."),
  amountNaira: z
    .number()
    .finite()
    .min(100, "Minimum payment is ₦100.")
    .max(1000000, "Maximum test payment is ₦1,000,000.")
    .multipleOf(0.01, "Maximum two decimal places allowed."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const validation = paymentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment details.",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email, amountNaira } = validation.data;

    // Convert Naira to Kobo.
    const amountKobo = Math.round(amountNaira * 100);

    // Find or create our demo merchant.
    const merchant = await prisma.merchant.upsert({
      where: {
        email: "demo@princora.test",
      },
      update: {},
      create: {
        name: "PRINCORA PAY Demo Merchant",
        email: "demo@princora.test",
      },
    });

    // Generate a unique payment reference.
    const reference = `PRC-${randomUUID()}`;

    // Create pending transaction.
    const payment = await prisma.payment.create({
      data: {
        reference,
        merchantId: merchant.id,
        customerEmail: email,
        amountKobo: BigInt(amountKobo),
        currency: "NGN",
        status: "PENDING",
        provider: "PAYSTACK",
      },
    });

    try {
      // Initialize payment with Paystack.
      const paystack = await initializePaystackPayment({
        email,
        amountKobo,
        reference,
      });

      // Save Paystack checkout information.
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerReference: paystack.reference,
          authorizationUrl: paystack.authorizationUrl,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Payment initialized successfully.",
        data: {
          reference: payment.reference,
          checkoutUrl: paystack.authorizationUrl,
          amount: amountKobo,
          amountNaira,
          currency: "NGN",
        },
      });
    } catch (error) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });

      console.error("Paystack initialization error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to initialize payment.",
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error("Payment API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
