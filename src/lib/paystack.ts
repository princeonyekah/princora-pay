
type InitializePaymentInput = {
  email: string;
  amountKobo: number;
  reference: string;
};

type PaystackInitializeResponse = {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
};

export async function initializePaystackPayment({
  email,
  amountKobo,
  reference,
}: InitializePaymentInput) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!secretKey || !secretKey.startsWith("sk_test_")) {
    throw new Error("A valid Paystack test secret key is required.");
  }

  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is not configured.");
  }

  const response = await fetch(
    "https://api.paystack.co/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: "NGN",
        reference,
        callback_url: new URL(
          "/payment/callback",
          appUrl.endsWith("/") ? appUrl : `${appUrl}/`
        ).toString(),
      }),
    }
  );

  const result =
    (await response.json()) as PaystackInitializeResponse;

  if (!response.ok || !result.status || !result.data) {
    throw new Error(
      result.message || "Unable to initialize Paystack payment."
    );
  }

  return {
    authorizationUrl: result.data.authorization_url,
    accessCode: result.data.access_code,
    reference: result.data.reference,
  };
}
