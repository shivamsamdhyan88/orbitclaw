import Stripe from "stripe";
import Link from "next/link";
import { getStripe } from "@/lib/stripe";
import { requireUser } from "@/lib/user-guard";

export default async function BillingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; provider?: string; subscription_id?: string; token?: string; type?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const { session_id, provider, subscription_id, token, type } = params;
  const paypalSubId = subscription_id || token;
  const isCredits = type === "credits";

  let status: string | null = null;
  let mode: string | null = null;
  const isPayPal = provider === "paypal";

  if (session_id && !isPayPal) {
    const stripe = await getStripe();
    const session = (await stripe.checkout.sessions.retrieve(session_id)) as Stripe.Checkout.Session;
    status = session.payment_status ?? null;
    mode = session.mode ?? null;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] oc-card-outline bg-transparent p-6 backdrop-blur">
        <div className="text-lg font-semibold tracking-tight text-white/90">
          {isCredits ? "Credits purchased" : "Payment received"}
        </div>
        <div className="mt-1 text-sm text-white/55">
          {isCredits
            ? "Your credits have been added to your account."
            : isPayPal
            ? "PayPal is processing your subscription. Webhooks will update your plan in a moment."
            : "Stripe is processing your subscription. Webhooks will update your plan in a moment."}
        </div>
      </div>

      <div className="rounded-[28px] oc-card-outline bg-transparent p-6 backdrop-blur">
        <div className="text-sm font-semibold text-white/85">Checkout info</div>
        <div className="mt-3 text-sm text-white/70">
          {isPayPal ? (
            <div>
              Provider: <span className="font-medium text-white/85">PayPal</span>
              {paypalSubId && (
                <div className="mt-1">
                  Subscription ID: <span className="font-medium text-white/85">{paypalSubId}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              <div>
                Mode: <span className="font-medium text-white/85">{mode ?? "—"}</span>
              </div>
              <div className="mt-1">
                Payment status:{" "}
                <span className="font-medium text-white/85">{status ?? "—"}</span>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/app/billing"
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-white/95"
          >
            Back to Billing
          </Link>
          <Link
            href="/app"
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

