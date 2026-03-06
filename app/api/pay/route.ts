import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-02-25.clover",
});

// In-memory transaction store (replace with DB later)
interface Transaction {
  id: string;
  amount: number;
  projectId: string;
  developerEmail: string;
  paymentIntentId: string;
  status: string;
  createdAt: Date;
}

const transactions: Transaction[] = [];

export async function POST(req: NextRequest) {
  try {
    const { amount, projectId, developerEmail } = await req.json();

    if (!amount || !projectId || !developerEmail) {
      return NextResponse.json(
        { error: "Missing required fields: amount, projectId, developerEmail" },
        { status: 400 },
      );
    }

    if (typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "amount must be a positive number" },
        { status: 400 },
      );
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // convert dollars to cents
      currency: "usd",
      metadata: { projectId, developerEmail },
    });

    transactions.push({
      id: crypto.randomUUID(),
      amount,
      projectId,
      developerEmail,
      paymentIntentId: paymentIntent.id,
      status: paymentIntent.status,
      createdAt: new Date(),
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    console.error("Payment error:", err);
    return NextResponse.json(
      { error: "Failed to create payment intent" },
      { status: 500 },
    );
  }
}
