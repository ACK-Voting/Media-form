const mongoose = require('mongoose');

/**
 * One gift given through the website, from the moment it is requested to the
 * moment it settles.
 *
 * Before this existed, both payment callbacks did nothing but `console.log`.
 * A completed gift left no trace: nothing to reconcile against the M-Pesa
 * statement, no donor history, no totals, and no way to answer "did that go
 * through?" other than asking Safaricom. The page even told donors a receipt
 * was on its way, which nothing sent.
 *
 * A record is written when the payment is *requested*, not when it succeeds.
 * That is the whole point — a gift that fails, or that the donor abandons
 * halfway, is exactly the case the church could not previously see.
 *
 * Amounts are never taken from a callback. The figure here is the one the
 * server sent to the provider, so a forged confirmation cannot change what
 * the books say was given.
 */
const donationSchema = new mongoose.Schema(
    {
        provider: { type: String, enum: ['mpesa', 'pesapal'], required: true, index: true },

        // Our own reference, shown to the donor and used to match a provider
        // notification back to this record.
        reference: { type: String, required: true, unique: true, index: true },

        // Provider handles — each provider sets only its own. See the partial
        // indexes below for why they are not merely sparse.
        checkoutRequestId: { type: String, default: null },
        merchantRequestId: { type: String, default: null },
        orderTrackingId: { type: String, default: null },

        /** M-Pesa receipt number, or the provider's confirmation code. */
        receipt: { type: String, default: null, index: true },

        // The authoritative amount: what we asked the provider to collect.
        amount: { type: Number, required: true, min: 1 },
        currency: { type: String, default: 'KES' },

        /** Giving category id and its label at the time, from the CMS. */
        category: { type: String, default: '', trim: true, maxlength: 80 },
        categoryLabel: { type: String, default: '', trim: true, maxlength: 120 },

        donorName: { type: String, default: '', trim: true, maxlength: 120 },
        donorPhone: { type: String, default: '', trim: true, maxlength: 30 },
        donorEmail: { type: String, default: '', trim: true, maxlength: 200 },

        status: {
            type: String,
            enum: ['pending', 'completed', 'failed', 'cancelled'],
            default: 'pending',
            index: true,
        },
        resultCode: { type: String, default: null },
        resultDesc: { type: String, default: null },

        completedAt: { type: Date, default: null },
        receiptEmailedAt: { type: Date, default: null },

        /** The ledger line this gift was posted to, once it settles. */
        ledgerEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'LedgerEntry', default: null },

        /**
         * The provider's own payload, kept verbatim.
         *
         * Financial disputes are settled by what the provider actually sent, not
         * by our interpretation of it. Small, and worth keeping.
         */
        raw: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    { timestamps: true }
);

// Partial, NOT sparse. A sparse index skips documents where the field is
// *absent*, but these fields declare `default: null`, so every M-Pesa row
// carries an explicit `orderTrackingId: null` and every Pesapal row an explicit
// `checkoutRequestId: null` — which a sparse unique index treats as a real
// value and rejects as a duplicate. The first gift through either provider
// would save and the second would fail with E11000.
//
// A partial index on `$type: 'string'` indexes only the rows that actually
// carry a provider handle, which is what was intended.
donationSchema.index(
    { checkoutRequestId: 1 },
    { unique: true, partialFilterExpression: { checkoutRequestId: { $type: 'string' } } }
);
donationSchema.index(
    { orderTrackingId: 1 },
    { unique: true, partialFilterExpression: { orderTrackingId: { $type: 'string' } } }
);
donationSchema.index({ createdAt: -1 });

/**
 * Applies a settlement exactly once.
 *
 * Both providers can notify more than once for the same payment — Safaricom
 * retries a callback it thinks failed, and Pesapal's IPN can fire alongside the
 * browser returning to the status endpoint. Without this guard the same gift
 * would be receipted twice and posted to the ledger twice.
 *
 * Returns true only for the call that actually moved it out of `pending`.
 */
donationSchema.statics.settleOnce = async function settleOnce(query, update) {
    const res = await this.findOneAndUpdate(
        { ...query, status: 'pending' },
        { $set: update },
        { new: true }
    );
    return res;
};

donationSchema.methods.toJSONSafe = function toJSONSafe() {
    return {
        id: this._id.toString(),
        provider: this.provider,
        reference: this.reference,
        receipt: this.receipt,
        amount: this.amount,
        currency: this.currency,
        category: this.category,
        categoryLabel: this.categoryLabel,
        donorName: this.donorName,
        donorPhone: this.donorPhone,
        donorEmail: this.donorEmail,
        status: this.status,
        resultDesc: this.resultDesc,
        completedAt: this.completedAt,
        postedToLedger: Boolean(this.ledgerEntryId),
        createdAt: this.createdAt,
    };
};

module.exports = mongoose.model('Donation', donationSchema);
