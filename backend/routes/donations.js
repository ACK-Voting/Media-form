const express = require('express');
const router = express.Router();

const Donation = require('../models/Donation');
const { requireCMSUser, requireSuperAdmin } = require('../middleware/cmsAuth');
const { sendReceipt, postToLedger } = require('../utils/donations');

/**
 * Read access to gifts given through the website.
 *
 * Super-admin only, matching the ledger: this carries donors' names, phone
 * numbers, email addresses and what each of them gave, which is a narrower
 * circle than general content editing.
 *
 * Read and repair only — there is deliberately no way to create or edit a
 * donation here. These records are what the providers told us, and a books
 * entry that staff can type over is not evidence of anything.
 */
const auth = [requireCMSUser, requireSuperAdmin];

// GET /api/donations?status=&provider=&limit=
router.get('/', auth, async (req, res) => {
    try {
        const { status, provider } = req.query;
        const limit = Math.min(Number(req.query.limit) || 100, 500);

        const query = {};
        if (status && ['pending', 'completed', 'failed', 'cancelled'].includes(status)) {
            query.status = status;
        }
        if (provider && ['mpesa', 'pesapal'].includes(provider)) query.provider = provider;

        const items = await Donation.find(query).sort({ createdAt: -1 }).limit(limit);

        // Totals come from a separate aggregate over everything completed, not
        // from the page of rows above — a summary that only adds up the first
        // hundred is worse than no summary.
        const [totals] = await Donation.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' },
                    count: { $sum: 1 },
                    unreceipted: { $sum: { $cond: [{ $eq: ['$receiptEmailedAt', null] }, 1, 0] } },
                    unposted: { $sum: { $cond: [{ $eq: ['$ledgerEntryId', null] }, 1, 0] } },
                },
            },
        ]);

        const pending = await Donation.countDocuments({ status: 'pending' });

        res.json({
            success: true,
            items: items.map((d) => d.toJSONSafe()),
            summary: {
                completedTotal: totals?.total ?? 0,
                completedCount: totals?.count ?? 0,
                unreceipted: totals?.unreceipted ?? 0,
                unpostedToLedger: totals?.unposted ?? 0,
                pending,
            },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

/**
 * Re-sends a receipt, or posts a gift to the ledger, when the first attempt
 * failed.
 *
 * Both steps run after the gift is already settled and both swallow their own
 * errors, precisely so a Resend outage cannot make Safaricom retry a callback
 * we handled correctly. That leaves a settled gift with no receipt or no ledger
 * line, and this is how staff finish the job without touching the database.
 */
router.post('/:id/retry', auth, async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id);
        if (!donation) return res.status(404).json({ success: false, message: 'Not found' });
        if (donation.status !== 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Only a completed gift can be receipted or posted.',
            });
        }

        const posted = await postToLedger(donation);
        const receipted = await sendReceipt(donation);
        const fresh = await Donation.findById(donation._id);

        res.json({
            success: true,
            posted: Boolean(posted),
            receipted,
            item: fresh.toJSONSafe(),
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
