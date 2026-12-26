const express = require('express');
const router = express.Router();

const Donation = require('../models/Donation');
const requireOnlineGiving = require('../middleware/onlineGiving');
const { newReference, markCompleted, markFailed } = require('../utils/donations');

/**
 * Asks Pesapal what actually happened, and records it.
 *
 * The IPN is not trusted as evidence — it is only a nudge to come and look.
 * Pesapal notifies by GET with an id in the query string, so anyone could fire
 * one; the truth comes from GetTransactionStatus called with our own
 * credentials. That makes a forged notification harmless: it triggers a lookup
 * that either finds nothing or confirms what Pesapal already knows.
 *
 * Shared by the IPN and the browser's status poll, so whichever arrives first
 * settles the gift and the other becomes a no-op.
 */
async function reconcile(trackingId) {
  const token = await getAccessToken();
  const statusRes = await fetch(
    `${BASE_URL}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(trackingId)}`,
    { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }
  );
  const data = await statusRes.json();

  // 0 = INVALID, 1 = COMPLETED, 2 = FAILED, 3 = REVERSED
  const code = String(data.status_code ?? '');
  const description = data.payment_status_description || data.description || '';

  if (code === '1' || /^completed$/i.test(description)) {
    await markCompleted({ orderTrackingId: trackingId }, {
      receipt: data.confirmation_code ?? null,
      resultCode: code,
      resultDesc: description || 'Completed',
      raw: data,
    });
  } else if (code === '2' || code === '3' || /failed|reversed|invalid/i.test(description)) {
    await markFailed({ orderTrackingId: trackingId }, {
      resultCode: code,
      resultDesc: description || 'Payment was not completed',
      raw: data,
    });
  }
  // Anything else is still in flight; the record stays pending.

  return data;
}

const BASE_URL =
  process.env.PESAPAL_ENVIRONMENT === 'production'
    ? 'https://pay.pesapal.com/v3'
    : 'https://cybqa.pesapal.com/pesapalv3';

async function getAccessToken() {
  const res = await fetch(`${BASE_URL}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET,
    }),
  });
  if (!res.ok) throw new Error(`Pesapal auth failed: ${res.status}`);
  const data = await res.json();
  if (!data.token) throw new Error(data.message || 'No token returned');
  return data.token;
}

async function getOrRegisterIpnId(token) {
  const ipnUrl = process.env.PESAPAL_IPN_URL;
  const res = await fetch(`${BASE_URL}/api/Transactions/RegisterIPN`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ url: ipnUrl, ipn_notification_type: 'GET' }),
  });
  if (!res.ok) throw new Error(`IPN registration failed: ${res.status}`);
  const data = await res.json();
  if (!data.ipn_id) throw new Error(data.message || 'No IPN ID returned');
  return data.ipn_id;
}

// POST /api/pesapal/create-order
router.post('/create-order', requireOnlineGiving, async (req, res) => {
  const { amount, category, firstName, lastName, email, phone, recurring } = req.body;

  if (!process.env.PESAPAL_CONSUMER_KEY || !process.env.PESAPAL_CONSUMER_SECRET) {
    return res.status(503).json({ error: 'Pesapal API keys not configured' });
  }

  if (!amount || Number(amount) < 1) {
    return res.status(400).json({ error: 'Enter an amount of at least KES 1.' });
  }

  try {
    const token = await getAccessToken();
    const ipnId = await getOrRegisterIpnId(token);
    const merchantReference = newReference('CD');

    // CHURCH_URL, not FRONTEND_URL: FRONTEND_URL is a comma-separated CORS
    // allowlist, so concatenating a path onto it yields a malformed return URL
    // and every payment silently fails to come back.
    const frontendUrl = process.env.CHURCH_URL || 'http://localhost:3001';
    const iframeCallbackUrl = `${frontendUrl}/api/pesapal/iframe-return`;

    const orderRes = await fetch(`${BASE_URL}/api/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        id: merchantReference,
        currency: 'KES',
        amount: Math.round(amount),
        description: `ACK Cathedral — ${category}`,
        callback_url: iframeCallbackUrl,
        notification_id: ipnId,
        ...(recurring && { subscription_details: { frequency: 'MONTHLY', start_date: new Date().toISOString().split('T')[0] } }),
        billing_address: {
          email_address: email || '',
          phone_number: phone || '',
          first_name: firstName || '',
          last_name: lastName || '',
        },
      }),
    });

    const orderData = await orderRes.json();

    if (!orderData.redirect_url) {
      return res.status(400).json({ error: orderData.message || 'No redirect URL returned' });
    }

    // Recorded before the donor leaves for Pesapal's page, so a card payment
    // abandoned at the bank is visible rather than invisible.
    await Donation.create({
      provider: 'pesapal',
      reference: merchantReference,
      orderTrackingId: orderData.order_tracking_id,
      amount: Math.round(amount),
      category: category || '',
      categoryLabel: category || '',
      donorName: [firstName, lastName].filter(Boolean).join(' '),
      donorPhone: phone || '',
      donorEmail: email || '',
      status: 'pending',
    });

    res.json({
      redirectUrl: orderData.redirect_url,
      orderTrackingId: orderData.order_tracking_id,
      merchantReference,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// GET /api/pesapal/status?trackingId=...
router.get('/status', async (req, res) => {
  const { trackingId } = req.query;
  if (!trackingId) return res.status(400).json({ error: 'Missing trackingId' });

  try {
    const data = await reconcile(trackingId);

    res.json({
      status: data.payment_status_description ?? null,
      confirmationCode: data.confirmation_code ?? null,
      amount: data.amount ?? null,
      paymentMethod: data.payment_method ?? null,
      message: data.message ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// GET /api/pesapal/ipn  (Pesapal notifies here)
router.get('/ipn', async (req, res) => {
  const { orderTrackingId, orderMerchantReference, orderNotificationType } = req.query;

  try {
    if (orderTrackingId) {
      const data = await reconcile(orderTrackingId);
      console.log(`Pesapal IPN — ${orderMerchantReference}: ${data.payment_status_description ?? 'unknown'}`);
    }
  } catch (err) {
    // Answering 200 regardless: Pesapal retries on anything else, and a retry
    // cannot fix a fault at this end. The gift stays pending and visible.
    console.error('Pesapal IPN processing failed:', err.message);
  }

  res.json({ orderNotificationType, orderTrackingId, orderMerchantReference, status: '200' });
});

module.exports = router;
