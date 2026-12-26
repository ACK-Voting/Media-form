# Taking real money

> **Online giving is switched off.** The giving page shows the paybill (220086,
> account `Offering` or `Tithe`) instead of STK push and card. Once the steps
> below are done, set both of these to turn it on, then rebuild the website:
>
> - backend: `ONLINE_GIVING_ENABLED=true`
> - frontend: `NEXT_PUBLIC_ONLINE_GIVING_ENABLED=true`

The giving page is wired end to end, but it is pointed at **test sandboxes**.
Until the values below are replaced, nothing reaches the Cathedral.

## 1. Point it at the Cathedral, not the sandbox

`MPESA_SHORTCODE` is currently `174379` — Safaricom's public Daraja sandbox
shortcode, the one in their documentation. The real paybill is **220086
(ACK MOMBASA CATHEDRAL)**, held in the CMS under Giving Info.

From Safaricom, via Daraja **Go Live**, for paybill 220086:

| Variable | Now | Needs |
|---|---|---|
| `MPESA_ENVIRONMENT` | `sandbox` | `production` |
| `MPESA_SHORTCODE` | `174379` (sandbox) | `220086` |
| `MPESA_CONSUMER_KEY` | sandbox app | production app |
| `MPESA_CONSUMER_SECRET` | sandbox app | production app |
| `MPESA_PASSKEY` | sandbox | the passkey issued **for 220086** |

Confirm 220086 is a **Paybill** and not a Till. The code sends
`CustomerPayBillOnline`; a Till needs `CustomerBuyGoodsOnline` and will fail
otherwise.

From Pesapal, for cards:

| Variable | Now | Needs |
|---|---|---|
| `PESAPAL_ENVIRONMENT` | `sandbox` | `production` |
| `PESAPAL_CONSUMER_KEY` | sandbox | production merchant account |
| `PESAPAL_CONSUMER_SECRET` | sandbox | production merchant account |

## 2. Callback URLs

Both are still the literal placeholder `https://your-ngrok-or-prod-url.ngrok.io/…`.
They must be public HTTPS URLs pointing at the deployed backend.

```
MPESA_CALLBACK_TOKEN=<a long random string>
MPESA_CALLBACK_URL=https://<backend-host>/api/mpesa/callback/<that same token>
PESAPAL_IPN_URL=https://<backend-host>/api/pesapal/ipn
```

**`MPESA_CALLBACK_TOKEN` is required before going live.** Without it the
callback accepts any POST from anyone, and the server logs a warning on every
call saying so. The URL registered with Safaricom must end in the token.

Optionally also set Safaricom's published source ranges:

```
MPESA_CALLBACK_IPS=196.201.214.200,196.201.214.206,196.201.213.114
```

Pesapal's IPN needs no token: it is treated as a nudge, not as evidence. The
server always re-asks Pesapal what happened using its own credentials, so a
forged notification triggers a lookup and nothing else.

## 3. What happens to a gift

1. **Requested** — a `Donation` is written as `pending` *before* the prompt is
   sent, so a gift abandoned on the handset is still visible.
2. **Settled** — whichever arrives first, the provider callback or the browser's
   status poll, settles it exactly once. The other becomes a no-op.
3. **Receipted** — the donor is emailed, if they gave an address.
4. **Posted** — a ledger line is created, carrying the M-Pesa receipt number as
   its reference and marked `Online giving`.
5. **Notified** — the office gets an email.

The amount is **never** read from a callback. It is the figure this server sent
to the provider, so a forged confirmation cannot change what the books say.

Steps 3 and 4 deliberately swallow their own errors — a Resend outage must not
make Safaricom retry a callback that was handled. When either fails, the gift
shows in **CMS → Finance → Online Gifts** under "Receipt not sent" or
"Not in ledger", with a **Retry** button.

## 4. Still needed from the office

- Bank details for the transfer option. All five fields in `/cms/giving`
  (bank name, branch, account name, account number, SWIFT) are blank, so that
  section currently shows nothing.
- Who reconciles online gifts against the M-Pesa statement, and how often.

## 5. Testing before go-live

Sandbox works today. Safaricom's test numbers pay against shortcode 174379; a
gift will appear in Finance → Online Gifts, post to the ledger, and email a
receipt if an address was given. To receive a real callback on a local machine
you need a public URL — `ngrok http 3000` — set as `MPESA_CALLBACK_URL`.
Without it the browser's status poll still settles the gift, which is exactly
the fallback that makes a lost callback survivable.
