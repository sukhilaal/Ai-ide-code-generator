import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import Razorpay from 'razorpay';
import {
  connectDB,
  disconnectDB,
  getRedisClient,
  closeRedis,
  refreshUserSession,
  requireInternalAuth,
  requireUser,
  asyncHandler,
  errorHandler,
  notFoundHandler,
  createUserModel,
  createPaymentModel,
} from '@ai-ide/shared';

const PORT = Number(process.env.PORT || 8006);
const User = createUserModel();
const Payment = createPaymentModel();

/**
 * Plan definitions are loaded from environment variables so you can
 * customize prices, credits, and features without changing code.
 * Amounts are in INR (converted to paise for Razorpay).
 */
function getPlans() {
  return {
    free: {
      id: 'free',
      name: 'Free',
      amountInr: 0,
      credits: Number(process.env.PLAN_FREE_CREDITS || 100),
      currency: 'INR',
      features: [
        '100 starter AI credits',
        'Monaco editor & live static preview',
        'Local terminal workspace',
      ],
    },
    pro: {
      id: 'pro',
      name: 'Pro',
      amountInr: Number(process.env.PLAN_PRO_PRICE_INR || 499),
      credits: Number(process.env.PLAN_PRO_CREDITS || 1000),
      currency: 'INR',
      features: [
        'Configure custom Pro features in .env or payment service',
        'Priority AI code generation',
        'Full terminal & project history',
      ],
    },
    team: {
      id: 'team',
      name: 'Team',
      amountInr: Number(process.env.PLAN_TEAM_PRICE_INR || 1499),
      credits: Number(process.env.PLAN_TEAM_CREDITS || 5000),
      currency: 'INR',
      features: [
        'Configure custom Team features in .env or payment service',
        'High-volume AI credits',
        'Priority support',
      ],
    },
  };
}

let razorpayClient = null;
function getRazorpay() {
  if (!razorpayClient) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured');
    }
    razorpayClient = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }
  return razorpayClient;
}

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'payment', status: 'ok', timestamp: new Date().toISOString() });
});

app.use(requireInternalAuth);
app.use(requireUser);

// GET /plans - return available plans & public Razorpay key ID
app.get('/plans', (_req, res) => {
  res.json({
    plans: Object.values(getPlans()),
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  });
});

// GET /history - current user's payment history
app.get(
  '/history',
  asyncHandler(async (req, res) => {
    const payments = await Payment.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ payments });
  })
);

// POST /create-order - create Razorpay order for pro or team plan
app.post(
  '/create-order',
  asyncHandler(async (req, res) => {
    const { plan } = req.body || {};
    if (plan !== 'pro' && plan !== 'team') {
      return res.status(400).json({ error: 'plan must be "pro" or "team"' });
    }

    const plans = getPlans();
    const selected = plans[plan];
    const amountPaise = Math.round(selected.amountInr * 100);

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `rcpt_${req.userId.slice(-6)}_${Date.now()}`,
      notes: {
        userId: req.userId,
        plan,
        credits: String(selected.credits),
      },
    });

    await Payment.create({
      userId: req.userId,
      plan,
      amount: amountPaise,
      credits: selected.credits,
      currency: 'INR',
      razorpayOrderId: order.id,
      status: 'pending',
    });

    res.status(201).json({
      orderId: order.id,
      amount: amountPaise,
      currency: 'INR',
      credits: selected.credits,
      plan,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  })
);

// POST /verify - verify HMAC signature & idempotently add credits once
app.post(
  '/verify',
  asyncHandler(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        error: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required',
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ error: 'RAZORPAY_KEY_SECRET is not configured' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(razorpay_signature));
    const expBuf = Buffer.from(expectedSignature);
    const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!valid) {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id, userId: req.userId, status: 'pending' },
        { $set: { status: 'failed' } }
      );
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    // Atomically transition pending -> paid so duplicate webhooks/retries never double-credit
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id, userId: req.userId, status: 'pending' },
      { $set: { status: 'paid', razorpayPaymentId: razorpay_payment_id } },
      { new: true }
    );

    if (!payment) {
      const existing = await Payment.findOne({
        razorpayOrderId: razorpay_order_id,
        userId: req.userId,
      }).lean();

      if (!existing) {
        return res.status(404).json({ error: 'Order not found' });
      }
      if (existing.status === 'paid') {
        const user = await User.findById(req.userId).lean();
        return res.json({
          ok: true,
          alreadyPaid: true,
          credits: user?.credits ?? 0,
        });
      }
      return res.status(400).json({ error: `Order is in ${existing.status} state` });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $inc: { credits: payment.credits } },
      { new: true }
    ).lean();

    if (updatedUser) {
      await refreshUserSession(req.userId, { credits: updatedUser.credits });
    }

    res.json({
      ok: true,
      creditsAdded: payment.credits,
      credits: updatedUser?.credits ?? 0,
    });
  })
);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  getRedisClient(process.env.REDIS_URL);
  await connectDB(process.env.MONGODB_URI, 'payment');
  app.listen(PORT, () => {
    console.log(`[payment] listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[payment] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  await disconnectDB();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
