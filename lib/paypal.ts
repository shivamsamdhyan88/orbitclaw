import { prisma } from "@/lib/prisma";

// Classic NVP API (API Username, Password, Signature)
const NVP_SANDBOX = "https://api-3t.sandbox.paypal.com/nvp";
const NVP_LIVE = "https://api-3t.paypal.com/nvp";
const EC_SANDBOX = "https://www.sandbox.paypal.com/cgi-bin/webscr";
const EC_LIVE = "https://www.paypal.com/cgi-bin/webscr";

// REST API (Client ID, Secret) - for subscriptions
const REST_SANDBOX = "https://api-m.sandbox.paypal.com";
const REST_LIVE = "https://api-m.paypal.com";

export type PayPalClassicConfig = {
  apiUsername: string;
  apiPassword: string;
  apiSignature: string;
};

export type PayPalRestConfig = {
  clientId: string;
  clientSecret: string;
  planIdStarter: string | null;
  planIdPro: string | null;
};

export type PayPalServerConfig = PayPalClassicConfig | (PayPalRestConfig & { _type?: "rest" });

export function isClassicConfig(c: PayPalServerConfig): c is PayPalClassicConfig {
  return "apiUsername" in c && "apiPassword" in c && "apiSignature" in c;
}

export async function getPayPalServerConfig(): Promise<PayPalServerConfig | null> {
  const row = await prisma.siteSettings.findFirst({ orderBy: { updatedAt: "desc" } });
  if (!row?.paypalEnabled) return null;

  // Prefer Classic API (Username, Password, Signature)
  if (row.paypalApiUsername && row.paypalApiPasswordEnc && row.paypalApiSignatureEnc) {
    try {
      const apiPassword = Buffer.from(row.paypalApiPasswordEnc, "base64").toString("utf-8").trim();
      const apiSignature = Buffer.from(row.paypalApiSignatureEnc, "base64").toString("utf-8").trim();
      const apiUsername = (row.paypalApiUsername || "").trim();
      if (apiUsername && apiPassword && apiSignature) {
        return {
          apiUsername,
          apiPassword,
          apiSignature,
        };
      }
    } catch {
      // Invalid base64 - skip Classic config
    }
  }

  // Fallback to REST API (Client ID, Secret)
  if (row.paypalClientId && row.paypalClientSecretEnc) {
    const clientSecret = Buffer.from(row.paypalClientSecretEnc, "base64").toString("utf-8");
    if (clientSecret) {
      return {
        clientId: row.paypalClientId,
        clientSecret,
        planIdStarter: row.paypalPlanIdStarter ?? null,
        planIdPro: row.paypalPlanIdPro ?? null,
      };
    }
  }

  return null;
}

function getNvpUrl(): string {
  return (process.env.PAYPAL_MODE || "sandbox") === "live" ? NVP_LIVE : NVP_SANDBOX;
}

function getEcUrl(): string {
  return (process.env.PAYPAL_MODE || "sandbox") === "live" ? EC_LIVE : EC_SANDBOX;
}

function parseNvpResponse(body: string): Record<string, string> {
  const params: Record<string, string> = {};
  for (const pair of body.split("&")) {
    const [key, value] = pair.split("=");
    if (key && value) params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, " "));
  }
  return params;
}

function buildNvpParams(base: Record<string, string>, extra: Record<string, string>): string {
  return new URLSearchParams({ ...base, ...extra }).toString();
}

/** Classic NVP: SetExpressCheckout - returns token and redirect URL */
export async function setExpressCheckout(
  config: PayPalClassicConfig,
  params: {
    amountCents: number;
    customId: string;
    description: string;
    returnUrl: string;
    cancelUrl: string;
  }
): Promise<{ token: string; redirectUrl: string }> {
  const amount = (params.amountCents / 100).toFixed(2);
  const nvpParams = buildNvpParams(
    {
      METHOD: "SetExpressCheckout",
      VERSION: "204.0",
      USER: config.apiUsername,
      PWD: config.apiPassword,
      SIGNATURE: config.apiSignature,
      PAYMENTREQUEST_0_AMT: amount,
      PAYMENTREQUEST_0_CURRENCYCODE: "USD",
      PAYMENTREQUEST_0_PAYMENTACTION: "Sale",
      PAYMENTREQUEST_0_DESC: params.description,
      PAYMENTREQUEST_0_CUSTOM: params.customId,
      RETURNURL: params.returnUrl,
      CANCELURL: params.cancelUrl,
      NOSHIPPING: "1",
    },
    {}
  );

  const res = await fetch(getNvpUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: nvpParams,
  });

  const text = await res.text();
  const data = parseNvpResponse(text);

  if (data.ACK !== "Success" && data.ACK !== "SuccessWithWarning") {
    const code = data.L_ERRORCODE0 || "";
    const msg = data.L_SHORTMESSAGE0 || data.L_LONGMESSAGE0 || text;
    if (code === "10002" || msg.toLowerCase().includes("security")) {
      throw new Error(
        `PayPal Security error (10002): Invalid API credentials. Check Admin → Settings → Payments: ` +
          `API Username, Password, and Signature must match your PayPal account. ` +
          `Use SANDBOX credentials with PAYPAL_MODE=sandbox, LIVE credentials with PAYPAL_MODE=live.`
      );
    }
    throw new Error(`PayPal SetExpressCheckout failed: ${msg}`);
  }

  const token = data.TOKEN;
  if (!token) throw new Error("PayPal: no TOKEN in response");

  const redirectUrl = `${getEcUrl()}?cmd=_express-checkout&token=${encodeURIComponent(token)}`;
  return { token, redirectUrl };
}

/** Classic NVP: DoExpressCheckoutPayment - capture payment */
export async function doExpressCheckoutPayment(
  config: PayPalClassicConfig,
  params: {
    token: string;
    payerId: string;
    amountCents: number;
  }
): Promise<{ customId?: string; success: boolean }> {
  const amount = (params.amountCents / 100).toFixed(2);
  const nvpParams = buildNvpParams(
    {
      METHOD: "DoExpressCheckoutPayment",
      VERSION: "204.0",
      USER: config.apiUsername,
      PWD: config.apiPassword,
      SIGNATURE: config.apiSignature,
      TOKEN: params.token,
      PAYERID: params.payerId,
      PAYMENTREQUEST_0_AMT: amount,
      PAYMENTREQUEST_0_CURRENCYCODE: "USD",
      PAYMENTREQUEST_0_PAYMENTACTION: "Sale",
    },
    {}
  );

  const res = await fetch(getNvpUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: nvpParams,
  });

  const text = await res.text();
  const data = parseNvpResponse(text);

  if (data.ACK !== "Success" && data.ACK !== "SuccessWithWarning") {
    throw new Error(`PayPal DoExpressCheckoutPayment failed: ${data.L_SHORTMESSAGE0 || data.L_LONGMESSAGE0 || text}`);
  }

  const customId = data.PAYMENTREQUEST_0_CUSTOM;
  return { customId, success: true };
}

/** GetExpressCheckoutDetails - to get CUSTOM (pendingDeploymentId) when we have token but need amount from our DB */
export async function getExpressCheckoutDetails(
  config: PayPalClassicConfig,
  token: string
): Promise<{ customId?: string; payerId?: string; amount?: string }> {
  const nvpParams = buildNvpParams(
    {
      METHOD: "GetExpressCheckoutDetails",
      VERSION: "204.0",
      USER: config.apiUsername,
      PWD: config.apiPassword,
      SIGNATURE: config.apiSignature,
      TOKEN: token,
    },
    {}
  );

  const res = await fetch(getNvpUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: nvpParams,
  });

  const text = await res.text();
  const data = parseNvpResponse(text);

  if (data.ACK !== "Success" && data.ACK !== "SuccessWithWarning") {
    throw new Error(`PayPal GetExpressCheckoutDetails failed: ${data.L_SHORTMESSAGE0 || data.L_LONGMESSAGE0 || text}`);
  }

  return {
    customId: data.PAYMENTREQUEST_0_CUSTOM,
    payerId: data.PAYERID,
    amount: data.PAYMENTREQUEST_0_AMT,
  };
}

// --- REST API (for subscriptions - Client ID + Secret) ---

function getRestBaseUrl(): string {
  return (process.env.PAYPAL_MODE || "sandbox") === "live" ? REST_LIVE : REST_SANDBOX;
}

export async function getPayPalAccessToken(config: PayPalRestConfig): Promise<string> {
  const base = getRestBaseUrl();
  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${auth}`,
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`PayPal OAuth failed: ${err}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("PayPal: no access_token in response");
  return data.access_token;
}

export type CreateSubscriptionParams = {
  plan: "starter" | "pro";
  userId: number | string;
  returnUrl: string;
  cancelUrl: string;
};

export async function createPayPalSubscription(
  config: PayPalRestConfig,
  params: CreateSubscriptionParams
): Promise<{ subscriptionId: string; approvalUrl: string }> {
  const planId =
    params.plan === "starter"
      ? config.planIdStarter
      : params.plan === "pro"
        ? config.planIdPro
        : null;
  if (!planId) {
    throw new Error(
      `Missing PayPal plan ID for ${params.plan}. Configure paypalPlanIdStarter / paypalPlanIdPro in admin settings.`
    );
  }

  const token = await getPayPalAccessToken(config);
  const base = getRestBaseUrl();

  const body = {
    plan_id: planId,
    custom_id: `${String(params.userId)}:${params.plan}`,
    application_context: {
      brand_name: "OpenClaw",
      return_url: params.returnUrl,
      cancel_url: params.cancelUrl,
    },
  };

  const res = await fetch(`${base}/v1/billing/subscriptions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`PayPal create subscription failed: ${err}`);
  }

  const data = (await res.json()) as {
    id?: string;
    links?: Array<{ rel?: string; href?: string }>;
  };
  const subscriptionId = data.id;
  const approveLink = data.links?.find((l) => l.rel === "approve");
  const approvalUrl = approveLink?.href;

  if (!subscriptionId || !approvalUrl) {
    throw new Error("PayPal: missing subscription id or approval URL");
  }

  return { subscriptionId, approvalUrl };
}

// --- REST API: Orders (one-time payments) ---

export type CreateOrderParams = {
  amountCents: number;
  customId: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
};

export async function createPayPalOrder(
  config: PayPalRestConfig,
  params: CreateOrderParams
): Promise<{ orderId: string; approvalUrl: string }> {
  const token = await getPayPalAccessToken(config);
  const base = getRestBaseUrl();
  const amount = (params.amountCents / 100).toFixed(2);

  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        amount: { currency_code: "USD", value: amount },
        description: params.description,
        custom_id: params.customId,
      },
    ],
    application_context: {
      brand_name: "OpenClaw",
      return_url: params.returnUrl,
      cancel_url: params.cancelUrl,
    },
  };

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`PayPal create order failed: ${err}`);
  }

  const data = (await res.json()) as {
    id?: string;
    links?: Array<{ rel?: string; href?: string }>;
  };
  const orderId = data.id;
  const approveLink = data.links?.find((l) => l.rel === "approve");
  const approvalUrl = approveLink?.href;

  if (!orderId || !approvalUrl) {
    throw new Error("PayPal: missing order id or approval URL");
  }

  return { orderId, approvalUrl };
}

export async function capturePayPalOrder(
  config: PayPalRestConfig,
  orderId: string
): Promise<{ customId?: string; success: boolean }> {
  const token = await getPayPalAccessToken(config);
  const base = getRestBaseUrl();

  const res = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: "{}",
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`PayPal capture failed: ${err}`);
  }

  const data = (await res.json()) as {
    purchase_units?: Array<{ payments?: { captures?: Array<{ custom_id?: string }> } }>;
  };
  const customId = data.purchase_units?.[0]?.payments?.captures?.[0]?.custom_id;
  return { customId, success: true };
}
