import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Loader2, Sparkles, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { api, getErrorMessage } from '../lib/api.js';
import { setCredits } from '../store/authSlice.js';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PricingPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buyingPlan, setBuyingPlan] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/api/payment/plans');
        setPlans(data.plans || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load plans'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleBuy = async (planId) => {
    if (planId === 'free') return;
    setError('');
    setMessage('');
    setBuyingPlan(planId);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Failed to load Razorpay Checkout SDK');
      }

      const { data: order } = await api.post('/api/payment/create-order', { plan: planId });

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'AI Cloud IDE',
        description: `${planId.toUpperCase()} Plan — ${order.credits} AI Credits`,
        order_id: order.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            const { data: verify } = await api.post('/api/payment/verify', response);
            dispatch(setCredits(verify.credits));
            setMessage(`Payment verified! Your balance is now ${verify.credits} credits.`);
          } catch (err) {
            setError(getErrorMessage(err, 'Payment verification failed'));
          } finally {
            setBuyingPlan(null);
          }
        },
        modal: {
          ondismiss: () => setBuyingPlan(null),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed');
        setBuyingPlan(null);
      });
      rzp.open();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not start checkout'));
      setBuyingPlan(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-6 py-12 flex-1">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>

        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-500 mb-4">
            <Sparkles className="w-3.5 h-3.5" /> Power your AI Coding Agent
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Credits & Pricing</h1>
          <p className="mt-2 text-sm text-zinc-500">
            New users start with 100 free credits. Each AI generation costs 10 credits.
          </p>
        </div>

        {message && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm text-center">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-500">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> Loading plans...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const isPro = plan.id === 'pro';
              return (
                <div
                  key={plan.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between ${
                    isPro
                      ? 'border-indigo-500 bg-indigo-500/5 shadow-lg shadow-indigo-500/10'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">{plan.name}</h2>
                      {isPro && (
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                          Popular
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-bold">₹{plan.amountInr}</span>
                      <span className="text-xs text-zinc-500">/ pack</span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-indigo-500">
                      {plan.credits} AI credits
                    </p>
                    <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                      {(plan.features || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={plan.id === 'free' || buyingPlan !== null}
                    onClick={() => handleBuy(plan.id)}
                    className={`mt-6 w-full py-2.5 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 ${
                      plan.id === 'free'
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 cursor-default'
                        : isPro
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                    }`}
                    type="button"
                  >
                    {buyingPlan === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {plan.id === 'free' ? 'Included Free' : `Buy ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
