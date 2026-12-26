const express = require('express');
const router = express.Router();

const Donation = require('../models/Donation');
const requireOnlineGiving = require('../middleware/onlineGiving');
const { newReference, markCompleted, markFailed } = require('../utils/donations');

/**
 * Guards the callback Safaricom posts to.
 *
 * The endpoint used to accept any POST from anyone, which was harmless only
 * because it did nothing but log. Now that a callback records a gift and posts
 * it to the ledger, an open endpoint is an invitation to write fake income.
 *
 * Two locks, either of which is sufficient on its own:
 *
 *  - a secret in the path. `MPESA_CALLBACK_TOKEN` must appear as the last
 *    segment of `MPESA_CALLBACK_URL`, so the URL is unguessable and is only
 *    ever seen by Safaricom.
 *  - an IP allowlist, `MPESA_CALLBACK_IPS`, for Safaricom's published ranges.
 *
 * The amount is never read from the callback body regardless — it comes from
 * the pending record this server created — so the worst a forged call can do
 * is settle a gift that was genuinely requested.
 */
function callbackGuard(req, res, next) {
  const token = process.env.MPESA_CALLBACK_TOKEN;
  if (token && req.params.token !== token) {
    console.warn(`Rejected M-Pesa callback with bad token from ${req.ip}`);
    return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden' });
  }
  if (!token) {
    console.warn('M-Pesa callback is UNAUTHENTICATED — set MPESA_CALLBACK_TOKEN before going live.');
  }

  const allowed = (process.env.MPESA_CALLBACK_IPS || '')
    .split(',').map((v) => v.trim()).filter(Boolean);
  if (allowed.length) {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || '';
    if (!allowed.some((a) => ip === a || ip.endsWith(a))) {
      console.warn(`Rejected M-Pesa callback from disallowed IP ${ip}`);
      return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden' });
    }
  }
  return next();
}

/** Pulls a named value out of Safaricom's CallbackMetadata array. */
function metaValue(items, name) {
  return items?.find((i) => i.Name === name)?.Value ?? null;
}

const BASE_URL =
  process.env.MPESA_ENVIRONMENT === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

function timestamp() {
  return new Date().toISOString().replace(/\D/g, '').slice(0, 14);
}

async function getAccessToken() {
  const credentials = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64');

  const res = await fetch(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` },
  });

  if (!res.ok) throw new Error(`OAuth failed: ${res.status}`);
  const data = await res.json();
  return data.access_token;
}

// POST /api/mpesa/stk-push
router.post('/stk-push', requireOnlineGiving, async (req, res) => {
  const { phone, amount, accountRef, description, category, categoryLabel, donorName, donorEmail } = req.body;
  const shortcode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;
  const callbackUrl = process.env.MPESA_CALLBACK_URL;

  if (!shortcode || !passkey || !callbackUrl) {
    return res.status(503).json({ error: 'M-Pesa API keys not configured' });
  }

  if (!amount || Number(amount) < 1) {
    return res.status(400).json({ error: 'Enter an amount of at least KES 1.' });
  }

  const reference = newReference('MP');

  try {
    const token = await getAccessToken();
    const ts = timestamp();
    const password = Buffer.from(`${shortcode}${passkey}${ts}`).toString('base64');

    const mpesaRes = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: ts,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: accountRef,
        TransactionDesc: description,
      }),
    });

    const data = await mpesaRes.json();

    if (data.ResponseCode !== '0') {
      return res.status(400).json({
        error: data.ResponseDescription || data.errorMessage || 'STK push failed',
      });
    }

    // Written the moment Safaricom accepts the prompt, not when it succeeds.
    // A gift the donor abandons on their handset is precisely the case the
    // church could not see before, and it is the pending row that lets a
    // later callback be matched to a known amount.
    const donation = await Donation.create({
      provider: 'mpesa',
      reference,
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID ?? null,
      amount: Math.round(amount),
      category: category || '',
      categoryLabel: categoryLabel || accountRef || '',
      donorName: donorName || '',
      donorPhone: String(phone),
      donorEmail: donorEmail || '',
      status: 'pending',
    });

    res.json({ checkoutRequestId: data.CheckoutRequestID, reference: donation.reference });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// GET /api/mpesa/stk-status?id=...
router.get('/stk-status', async (req, res) => {
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing id' });

  const shortcode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;

  if (!shortcode || !passkey) {
    return res.status(503).json({ error: 'M-Pesa API keys not configured' });
  }

  try {
    const token = await getAccessToken();
    const ts = timestamp();
    const password = Buffer.from(`${shortcode}${passkey}${ts}`).toString('base64');

    const mpesaRes = await fetch(`${BASE_URL}/mpesa/stkpushquery/v1/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: ts,
        CheckoutRequestID: id,
      }),
    });

    const data = await mpesaRes.json();

    const receipt = metaValue(data.CallbackMetadata?.Item, 'MpesaReceiptNumber');
    const code = data.ResultCode?.toString() ?? null;

    // The poll settles too. Safaricom's callback is the primary signal, but it
    // is a single HTTP request to a server that might have been restarting —
    // and previously nothing was recorded at all, so a lost callback lost the
    // gift. `settleOnce` means whichever of the two arrives first wins and the
    // second is a no-op.
    if (code === '0') {
      await markCompleted({ checkoutRequestId: id }, {
        receipt, resultCode: code, resultDesc: data.ResultDesc, raw: data,
      });
    } else if (code && code !== '1032') {
      // 1032 is "request cancelled by user"; anything else non-zero failed.
      await markFailed({ checkoutRequestId: id }, {
        resultCode: code, resultDesc: data.ResultDesc, raw: data,
      });
    } else if (code === '1032') {
      await markFailed({ checkoutRequestId: id }, {
        resultCode: code, resultDesc: data.ResultDesc || 'Cancelled on the handset',
        raw: data, status: 'cancelled',
      });
    }

    res.json({ resultCode: code, mpesaReceiptNumber: receipt });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// POST /api/mpesa/callback/:token  (Safaricom posts here after payment)
//
// Always answers 200 with ResultCode 0, even on our own errors: a non-2xx makes
// Safaricom retry for hours, and a retry cannot fix a bug at this end. Problems
// are logged and left visible as a still-pending donation in /cms/finance.
async function handleCallback(req, res) {
  const body = req.body?.Body?.stkCallback;
  if (!body) return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });

  const checkoutRequestId = body.CheckoutRequestID;
  const code = body.ResultCode;

  try {
    if (String(code) === '0') {
      const receipt = metaValue(body.CallbackMetadata?.Item, 'MpesaReceiptNumber');
      const settled = await markCompleted({ checkoutRequestId }, {
        receipt, resultCode: code, resultDesc: body.ResultDesc, raw: body,
      });
      console.log(settled
        ? `M-Pesa gift settled: ${settled.reference} / ${receipt} / KES ${settled.amount}`
        : `M-Pesa callback for ${checkoutRequestId} — already settled or unknown, ignored`);
    } else {
      await markFailed({ checkoutRequestId }, {
        resultCode: code,
        resultDesc: body.ResultDesc,
        raw: body,
        status: String(code) === '1032' ? 'cancelled' : 'failed',
      });
      console.log(`M-Pesa callback — not completed (${code}: ${body.ResultDesc})`);
    }
  } catch (err) {
    console.error('M-Pesa callback processing failed:', err.message);
  }

  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
}

router.post('/callback/:token', callbackGuard, handleCallback);
// Kept for a deployment whose registered URL has no token yet. callbackGuard
// warns loudly on every call so it does not go unnoticed.
router.post('/callback', callbackGuard, handleCallback);

module.exports = router;
