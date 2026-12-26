// Starter webhook endpoint. Configure secrets in Netlify environment variables.
// Do not paste secret keys into chat or commit them to source control.
const crypto = require("crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return { statusCode: 500, body: "Webhook is not configured" };

  const signature = event.headers["x-paystack-signature"];
  const expected = crypto.createHmac("sha512", secret)
    .update(event.body || "")
    .digest("hex");
  if (!signature || signature !== expected) {
    return { statusCode: 401, body: "Invalid signature" };
  }

  // Acknowledge verified events. Production membership activation requires
  // mapping the verified Paystack customer email to a Supabase user and
  // handling the exact subscription/invoice event payloads.
  let payload;
  try { payload = JSON.parse(event.body || "{}"); }
  catch { return { statusCode: 400, body: "Invalid JSON" }; }

  console.log("Verified Paystack event:", payload.event);
  return { statusCode: 200, body: JSON.stringify({ received: true }) };
};
