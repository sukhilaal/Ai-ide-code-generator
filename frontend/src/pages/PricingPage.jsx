import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Loader2, Layers, ArrowLeft } from 'lucide-react';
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#D7FF5A] text-zinc-950 mb-4">
            <Layers className="w-3.5 h-3.5" /> Flexible Developer Credits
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
                  className={`p-6 rounded-3xl border flex flex-col justify-between ${
                    isPro
                      ? 'border-[#0C75CC] bg-[#065AA6] text-white shadow-xl shadow-sky-900/15'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold tracking-[-0.02em]">{plan.name}</h2>
                      {isPro && (
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] px-2.5 py-0.5 rounded-full bg-[#D7FF5A] text-zinc-950">
                          Popular
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-bold tracking-[-0.03em]">₹{plan.amountInr}</span>
                      <span className={`text-xs ${isPro ? 'text-white/75' : 'text-zinc-500'}`}>/ pack</span>
                    </div>
                    <p className={`mt-1 text-xs font-semibold ${isPro ? 'text-[#D7FF5A]' : 'text-[#0C75CC]'}`}>
                      {plan.credits} AI credits
                    </p>
                    <ul className={`mt-5 space-y-2.5 text-xs ${isPro ? 'text-white/90' : 'text-zinc-600 dark:text-zinc-300'}`}>
                      {(plan.features || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className={`w-4 h-4 shrink-0 ${isPro ? 'text-[#D7FF5A]' : 'text-emerald-500'}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={plan.id === 'free' || buyingPlan !== null}
                    onClick={() => handleBuy(plan.id)}
                    className={`mt-6 w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-[0.06em] transition flex items-center justify-center gap-2 cursor-pointer ${
                      plan.id === 'free'
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 cursor-default'
                        : isPro
                        ? 'bg-[#D7FF5A] hover:bg-[#c8f542] text-zinc-950'
                        : 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90'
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
