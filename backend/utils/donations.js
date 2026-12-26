const crypto = require('crypto');
const Donation = require('../models/Donation');
const LedgerEntry = require('../models/LedgerEntry');
const { sendEmail, churchLayout, notifyOffice, escapeHtml } = require('./mailer');

/**
 * What happens to a gift once a provider says it succeeded: it is recorded, the
 * donor is receipted, and it is posted to the Cathedral's ledger.
 *
 * All of it lives here rather than in the two route files because M-Pesa and
 * Pesapal each have two ways of telling us the same news — a server-to-server
 * notification and a status poll from the donor's browser — so the same
 * settlement runs from four places and must produce one outcome.
 */

const KES = new Intl.NumberFormat('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A short, unambiguous reference the donor can quote. */
function newReference(prefix) {
    const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    return `${prefix}-${stamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function receiptHtml(donation) {
    const rows = [
        ['Reference', donation.reference],
        ['M-Pesa receipt', donation.receipt],
        ['Amount', `KES ${KES.format(donation.amount)}`],
        ['Towards', donation.categoryLabel || donation.category],
        ['Date', new Date(donation.completedAt || Date.now()).toLocaleString('en-KE', {
            dateStyle: 'full', timeStyle: 'short',
        })],
    ]
        .filter(([, v]) => v)
        .map(([k, v]) =>
            `<tr><td style="padding:8px 0;color:#64748b;width:40%">${escapeHtml(k)}</td>` +
            `<td style="padding:8px 0;font-weight:700">${escapeHtml(v)}</td></tr>`)
        .join('');

    return churchLayout(
        'Thank you for your gift',
        `<p>Dear ${escapeHtml(donation.donorName || 'friend')},</p>
     <p>We have received your gift to ACK Mombasa Memorial Cathedral. Thank you.</p>
     <table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px">${rows}</table>
     <p style="margin-top:20px">&ldquo;Each of you should give what you have decided in your heart to give,
        not reluctantly or under compulsion, for God loves a cheerful giver.&rdquo;
        <em>&mdash; 2 Corinthians 9:7</em></p>`,
        'This is your receipt. Please keep it for your records. ' +
        'If you did not make this gift, contact the Cathedral office.'
    );
}

/**
 * Emails the donor their receipt.
 *
 * Never throws. The gift is already recorded and already in the ledger by the
 * time this runs; a Resend outage must not roll that back or make a provider
 * retry a callback we successfully processed. Failure leaves
 * `receiptEmailedAt` null, which is what /cms/finance shows as unreceipted.
 */
async function sendReceipt(donation) {
    if (!donation.donorEmail) return false;
    try {
        await sendEmail({
            to: donation.donorEmail,
            subject: `Receipt for your gift — ${donation.reference}`,
            html: receiptHtml(donation),
        });
        await Donation.updateOne({ _id: donation._id }, { $set: { receiptEmailedAt: new Date() } });
        return true;
    } catch (err) {
        console.error(`Receipt email failed for ${donation.reference}:`, err.message);
        return false;
    }
}

/**
 * Posts a settled gift to the ledger.
 *
 * The LedgerEntry comment used to say online payments were deliberately never
 * written here, on the grounds that a half-reconciling ledger is harder to
 * trust than one that does not pretend to. That reasoning was about a ledger
 * that catches *some* gifts. Every completed online gift now posts, each
 * carrying its M-Pesa receipt as the reference, so the online channel
 * reconciles fully rather than partially — which is what made the original
 * objection bite.
 *
 * Cash, cheques and bank transfers are still entered by hand, and lines written
 * from here are marked "Online giving" so the treasurer can tell the two apart.
 */
async function postToLedger(donation) {
    if (donation.ledgerEntryId) return null;
    try {
        const entry = await LedgerEntry.create({
            date: donation.completedAt || new Date(),
            type: 'income',
            category: donation.categoryLabel || donation.category || 'Online giving',
            amount: donation.amount,
            description: `Online gift from ${donation.donorName || 'anonymous'}`
                + (donation.donorPhone ? ` (${donation.donorPhone})` : ''),
            // The M-Pesa code is the document an auditor can chase; our own
            // reference is the fallback when a provider gives us no code.
            reference: donation.receipt || donation.reference,
            method: donation.provider === 'mpesa' ? 'mpesa' : 'other',
            recordedBy: { id: null, name: 'Online giving' },
        });
        await Donation.updateOne({ _id: donation._id }, { $set: { ledgerEntryId: entry._id } });
        return entry;
    } catch (err) {
        // A gift that reached the church but failed to reach the ledger must
        // still be visible, so this is logged rather than thrown.
        console.error(`Ledger posting failed for ${donation.reference}:`, err.message);
        return null;
    }
}

/**
 * The one path a successful payment takes, whichever of the four callers found
 * out about it first.
 *
 * `Donation.settleOnce` only matches a record still marked pending, so a
 * duplicate notification returns null here and the donor is not receipted twice
 * nor the ledger credited twice.
 */
async function markCompleted(query, { receipt, resultCode, resultDesc, raw }) {
    const donation = await Donation.settleOnce(query, {
        status: 'completed',
        receipt: receipt || null,
        resultCode: resultCode != null ? String(resultCode) : null,
        resultDesc: resultDesc || 'Success',
        completedAt: new Date(),
        raw: raw ?? null,
    });
    if (!donation) return null;

    await postToLedger(donation);
    await sendReceipt(donation);

    notifyOffice({
        heading: 'Gift received online',
        subject: `Online gift — KES ${KES.format(donation.amount)} (${donation.reference})`,
        rows: [
            ['Amount', `KES ${KES.format(donation.amount)}`],
            ['Towards', donation.categoryLabel || donation.category],
            ['From', donation.donorName],
            ['Phone', donation.donorPhone],
            ['Email', donation.donorEmail],
            ['Receipt', donation.receipt],
            ['Reference', donation.reference],
            ['Method', donation.provider === 'mpesa' ? 'M-Pesa' : 'Card / Pesapal'],
        ],
    });

    return donation;
}

/** The same, for a payment the provider tells us did not succeed. */
async function markFailed(query, { resultCode, resultDesc, raw, status = 'failed' }) {
    return Donation.settleOnce(query, {
        status,
        resultCode: resultCode != null ? String(resultCode) : null,
        resultDesc: resultDesc || 'Payment was not completed',
        raw: raw ?? null,
    });
}

module.exports = { newReference, markCompleted, markFailed, sendReceipt, postToLedger, KES };
