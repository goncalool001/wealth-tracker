import type { VercelRequest, VercelResponse } from '@vercel/node';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { resolveAsset } from '../_market.js';
import {
  computeCashEur,
  computeDebtEur,
  computePortfolioTotals,
  type AccountLike,
  type Quote,
  type TxLike,
} from '../_derive.js';

/**
 * Daily portfolio + account snapshot cron (scheduled in vercel.json at 18:00 UTC).
 *
 * Dormant until configured: without `CRON_SECRET` every call is rejected, and
 * without `FIREBASE_SERVICE_ACCOUNT` it returns early. To enable:
 *   1. Set `FIREBASE_SERVICE_ACCOUNT` to the service-account JSON (one line).
 *   2. Set `CRON_SECRET`; Vercel sends it as `Authorization: Bearer <secret>`.
 * The app also writes these same snapshots client-side on every open, so this is
 * a backfill for days a user doesn't open the app. Idempotent (doc id = date).
 */
function getDb() {
  if (getApps().length === 0) {
    const json = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!json) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
    initializeApp({ credential: cert(JSON.parse(json) as Record<string, string>) });
  }
  return getFirestore();
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  // An unset secret must never match: `Bearer ${undefined}` would let anyone
  // trigger the job by sending the literal header "Bearer undefined".
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
    res.status(200).json({ ok: false, skipped: 'FIREBASE_SERVICE_ACCOUNT is not set' });
    return;
  }

  try {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const now = Date.now();
    // Admin listDocuments() returns every uid container under `accounts`, even
    // empty ones — the reliable way to enumerate users that hold data.
    const userRefs = await db.collection('accounts').listDocuments();
    let written = 0;

    for (const userRef of userRefs) {
      const uid = userRef.id;
      const [txSnap, accSnap] = await Promise.all([
        db.collection(`transactions/${uid}/items`).get(),
        db.collection(`accounts/${uid}/items`).get(),
      ]);
      const transactions = txSnap.docs.map((d) => d.data() as TxLike);
      const accounts = accSnap.docs.map((d) => d.data() as AccountLike);

      // Fetch current prices for the unique non-cash symbols.
      const symbols = [
        ...new Set(
          transactions.filter((t) => t.assetType !== 'cash').map((t) => t.symbol.toUpperCase()),
        ),
      ];
      const prices = new Map<string, Quote>();
      for (const symbol of symbols) {
        const tx = transactions.find((t) => t.symbol?.toUpperCase() === symbol);
        // withName=true so fetchStock returns the asset's real currency (not the
        // USD default) — otherwise EUR/GBP holdings drift from the client value.
        const asset = await resolveAsset(symbol, tx?.assetType ?? 'stock', true);
        if (asset) prices.set(symbol, { price: asset.price, currency: asset.currency });
      }

      const totals = computePortfolioTotals(transactions, prices);
      const cash = computeCashEur(accounts);
      const debt = computeDebtEur(accounts);
      const netWorth = Math.round((cash + totals.marketValue - debt) * 100) / 100;

      const batch = db.batch();
      // daily_snapshots powers the Dashboard history charts — backfill it too so
      // days the app isn't opened aren't gaps (goalProgress needs the app, so {}).
      batch.set(
        db.doc(`daily_snapshots/${uid}/days/${today}`),
        {
          date: today,
          netWorthEur: netWorth,
          portfolioValueEur: totals.marketValue,
          cashEur: cash,
          goalProgress: {},
          createdAt: now,
          updatedAt: now,
        },
        { merge: true },
      );
      batch.set(
        db.doc(`users/${uid}/portfolioSnapshots/${today}`),
        { date: today, ...totals, currency: 'EUR', createdAt: now, updatedAt: now },
        { merge: true },
      );
      batch.set(
        db.doc(`users/${uid}/accountSnapshots/${today}`),
        {
          date: today,
          totalCash: cash,
          totalInvested: totals.marketValue,
          totalDebt: debt,
          netWorth,
          currency: 'EUR',
          createdAt: now,
          updatedAt: now,
        },
        { merge: true },
      );
      await batch.commit();
      written += 1;
    }

    res.status(200).json({ ok: true, users: written, date: today });
  } catch (error) {
    res.status(500).json({ error: 'cron failed', detail: String(error) });
  }
}
