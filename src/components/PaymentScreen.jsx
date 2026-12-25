import React, { useState, useEffect, useRef } from 'react';
import { CreditCard, Smartphone, Landmark, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { bookingApi, extractErrorMessage } from '../services/api';

function PaymentScreen({ booking, flight, returnFlight, userProfile, onPaymentSuccess, onCancel }) {
  const [payMethod, setPayMethod] = useState('razorpay');
  const [loading, setLoading] = useState(false);
  const [razorpaySlow, setRazorpaySlow] = useState(false);
  const [error, setError] = useState('');
  const rzpTimerRef = useRef(null);
  const rzpInstanceRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rzpTimerRef.current) clearTimeout(rzpTimerRef.current);
    };
  }, []);

  const clearRazorpayTimer = () => {
    if (rzpTimerRef.current) {
      clearTimeout(rzpTimerRef.current);
      rzpTimerRef.current = null;
    }
    setRazorpaySlow(false);
  };

  const abortRazorpayAndSwitch = (targetMethod = 'card') => {
    clearRazorpayTimer();
    try {
      rzpInstanceRef.current?.close?.();
    } catch {
      // Ignore SDK close errors
    }
    document.querySelectorAll('.razorpay-container').forEach((el) => el.remove());
    setLoading(false);
    setPayMethod(targetMethod);
    setError('Razorpay Checkout could not load on this network (often blocked by VPN, proxy, or extensions). You can complete checkout instantly using Card, UPI, or Net Banking in Test Mode.');
  };

  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/30');
  const [cardCvv, setCardCvv] = useState('123');
  const [cardName, setCardName] = useState(userProfile?.fullName || 'Test Traveler');
  const [upiId, setUpiId] = useState('testuser@okaxis');
  const [selectedBank, setSelectedBank] = useState('sbi');

  const generateUUID = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const processPaymentSuccess = async (methodLabel) => {
    const idempotencyKey = generateUUID();
    const res = booking.isRoundTrip
      ? await bookingApi.makeRoundTripPayment(
          {
            outboundBookingId: booking.outboundBookingId,
            returnBookingId: booking.returnBookingId,
            totalCost: booking.totalCost,
            paymentMethod: methodLabel,
          },
          idempotencyKey
        )
      : await bookingApi.makePayment(
          {
            bookingId: booking.id,
            totalCost: booking.totalCost,
            paymentMethod: methodLabel,
          },
          idempotencyKey
        );

    if (res.success) onPaymentSuccess(res.data);
    else setError(res.message || 'Payment was declined by the gateway.');
  };

  const handleRazorpayCheckout = async () => {
    setLoading(true);
    setError('');
    clearRazorpayTimer();

    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      setError('Failed to load Razorpay SDK. Please check your internet connection or use Card / UPI in Test Mode.');
      setLoading(false);
      return;
    }

    let orderData = null;
    try {
      const orderRes = await bookingApi.createRazorpayOrder(booking.totalCost);
      if (orderRes.success && orderRes.data) orderData = orderRes.data;
    } catch {
      // Fall back to test checkout options
    }

    const razorpayKey = orderData?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_FZ7IMhBvL8Q5lf';

    const options = {
      key: razorpayKey,
      amount: orderData?.amount || booking.totalCost * 100,
      currency: orderData?.currency || 'INR',
      name: 'SkyFlow Aero',
      description: booking.isRoundTrip ? 'Combined Round-Trip Ticket Payment' : 'Flight Ticket Payment',
      ...(orderData?.id && !orderData.id.startsWith('order_test_') ? { order_id: orderData.id } : {}),
      handler: async (response) => {
        clearRazorpayTimer();
        setLoading(true);
        try {
          await processPaymentSuccess(`Razorpay (ID: ${response.razorpay_payment_id || 'test_pay_id'})`);
        } catch (err) {
          setError(extractErrorMessage(err, 'Failed to complete booking after Razorpay payment.'));
        } finally {
          setLoading(false);
        }
      },
      prefill: {
        name: userProfile?.fullName || '',
        email: userProfile?.email || '',
        contact: userProfile?.phoneNumber || '',
      },
      notes: { bookingId: booking.id || booking.outboundBookingId, environment: 'Razorpay Test Mode' },
      theme: { color: '#6d28d9' },
      modal: {
        ondismiss: () => {
          clearRazorpayTimer();
          setLoading(false);
        },
      },
    };

    try {
      const rzp = new window.Razorpay(options);
      rzpInstanceRef.current = rzp;
      rzp.on('payment.failed', (response) => {
        clearRazorpayTimer();
        setError(response.error?.description || 'Razorpay payment failed.');
        setLoading(false);
      });
      rzp.open();
      rzpTimerRef.current = setTimeout(() => setRazorpaySlow(true), 5000);
    } catch {
      clearRazorpayTimer();
      try {
        await processPaymentSuccess('Razorpay (Test Gateway)');
      } catch (err) {
        setError(extractErrorMessage(err, 'Payment processing failed.'));
      } finally {
        setLoading(false);
      }
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (payMethod === 'razorpay') return handleRazorpayCheckout();

    setLoading(true);
    setError('');

    if (payMethod === 'card' && (!cardNumber || !cardExpiry || !cardCvv || !cardName)) {
      setError('Please fill in all card details.');
      setLoading(false);
      return;
    }
    if (payMethod === 'upi' && (!upiId || !upiId.includes('@'))) {
      setError('Please enter a valid UPI ID (e.g. name@bank).');
      setLoading(false);
      return;
    }

    try {
      const methodLabel = payMethod === 'card' ? 'Card' : payMethod === 'upi' ? 'UPI' : 'Net Banking';
      await processPaymentSuccess(methodLabel);
    } catch (err) {
      setError(extractErrorMessage(err, 'Payment gateway connection timed out.'));
    } finally {
      setLoading(false);
    }
  };

  const seatWord = booking.noOfSeats === 1 ? 'Seat' : 'Seats';

  return (
    <div className="animate-fade-in payment-layout">
      <div className="glass-panel" style={{ padding: '28px' }}>
        {booking.isRoundTrip && (
          <div className="alert-banner success" style={{ marginBottom: '20px', justifyContent: 'center', fontWeight: 600 }}>
            Combined Round-Trip Checkout (Outbound & Return Legs)
          </div>
        )}

        <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '6px' }}>Secure Checkout</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '22px' }}>
          Select a payment method below. Duplicate clicks are protected with Redis idempotency keys.
        </p>

        <div className="alert-banner" style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.35)', color: '#93c5fd', marginBottom: '22px' }}>
          <ShieldCheck size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span><strong>Test Mode Enabled:</strong> Use the pre-filled test credentials to complete checkout safely.</span>
        </div>

        <div className="payment-tabs" role="tablist" aria-label="Payment method">
          {[
            { id: 'razorpay', label: 'Razorpay', Icon: ShieldCheck },
            { id: 'card', label: 'Card', Icon: CreditCard },
            { id: 'upi', label: 'UPI', Icon: Smartphone },
            { id: 'netbanking', label: 'Net Banking', Icon: Landmark },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={payMethod === id}
              onClick={() => { setPayMethod(id); setError(''); }}
              className={`payment-tab-btn ${payMethod === id ? 'active' : ''}`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handlePaymentSubmit}>
          {payMethod === 'razorpay' && (
            <div style={{ background: 'rgba(37, 99, 235, 0.08)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
              <div style={{ background: '#2563eb', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: '#fff' }}>
                <ShieldCheck size={24} aria-hidden="true" />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px' }}>Razorpay Test Gateway</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.5, marginBottom: '14px' }}>
                Click below to open Razorpay Checkout in <strong>Test Mode</strong> and simulate card or UPI payment.
              </p>
              <span style={{ display: 'inline-flex', gap: '8px', background: 'rgba(0,0,0,0.25)', padding: '6px 14px', borderRadius: '20px', fontSize: '0.78rem', color: '#7dd3fc', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
                Zero Real Charges • Instant Confirmation
              </span>
            </div>
          )}

          {payMethod === 'card' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pay-card-name" className="form-label">Name on Card</label>
                <input id="pay-card-name" name="cardName" type="text" className="form-input" value={cardName} onChange={(e) => setCardName(e.target.value)} required />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="pay-card-num" className="form-label">Card Number</label>
                <input id="pay-card-num" name="cardNumber" type="text" className="form-input" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} maxLength="19" required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="pay-card-exp" className="form-label">Expiry Date</label>
                  <input id="pay-card-exp" name="cardExpiry" type="text" className="form-input" value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} maxLength="5" required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="pay-card-cvv" className="form-label">CVV</label>
                  <input id="pay-card-cvv" name="cardCvv" type="password" className="form-input" value={cardCvv} onChange={(e) => setCardCvv(e.target.value)} maxLength="3" required />
                </div>
              </div>
            </div>
          )}

          {payMethod === 'upi' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="pay-upi-id" className="form-label">UPI ID</label>
              <input id="pay-upi-id" name="upiId" type="text" className="form-input" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@okaxis" required />
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                A verification request will be simulated for this virtual payment address.
              </span>
            </div>
          )}

          {payMethod === 'netbanking' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="pay-bank" className="form-label">Select Bank</label>
              <select id="pay-bank" name="bank" className="form-input" value={selectedBank} onChange={(e) => setSelectedBank(e.target.value)} style={{ background: '#121420' }}>
                <option value="sbi">State Bank of India (SBI)</option>
                <option value="hdfc">HDFC Bank</option>
                <option value="icici">ICICI Bank</option>
                <option value="axis">Axis Bank</option>
                <option value="pnb">Punjab National Bank</option>
              </select>
            </div>
          )}

          {payMethod === 'razorpay' && razorpaySlow && (
            <div className="alert-banner warning" role="alert" style={{ marginTop: '18px', flexDirection: 'column', alignItems: 'flex-start', gap: '10px' }}>
              <span>
                <strong>Razorpay is taking too long to respond.</strong> If the Razorpay modal stays blank/spinning (often caused by VPNs, proxies, or ad-blockers returning 403), switch to Card, UPI, or Net Banking in Test Mode.
              </span>
              <button
                type="button"
                className="btn-primary"
                onClick={() => abortRazorpayAndSwitch('card')}
                style={{ padding: '8px 16px', fontSize: '0.84rem' }}
              >
                Switch to Test Card Checkout
              </button>
            </div>
          )}

          {error && (
            <div className="alert-banner error" role="alert" style={{ marginTop: '20px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '26px', flexWrap: 'wrap' }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 1, height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} aria-hidden="true" />
                  Processing...
                </>
              ) : (
                `Pay ₹${Number(booking.totalCost).toLocaleString('en-IN')}`
              )}
            </button>
            <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading} style={{ height: '48px', padding: '0 22px' }}>
              Cancel
            </button>
          </div>
        </form>
      </div>

      <aside style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '14px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px' }}>
            Fare Summary
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>
                {booking.isRoundTrip ? `Round-Trip (${booking.noOfSeats} ${seatWord} × 2)` : `Ticket Fare (${booking.noOfSeats} ${seatWord})`}
              </span>
              <span>₹{Number(booking.totalCost).toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Convenience Fee</span>
              <span style={{ color: '#34d399', fontWeight: 600 }}>FREE</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Taxes & GST</span>
              <span style={{ color: '#34d399', fontWeight: 600 }}>INCLUDED</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--glass-border)', paddingTop: '12px', fontSize: '1.15rem', fontWeight: 800 }}>
              <span>Total</span>
              <span style={{ color: 'var(--color-secondary)' }}>₹{Number(booking.totalCost).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {flight && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '12px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px' }}>
              {booking.isRoundTrip ? 'Outbound Leg' : 'Itinerary Details'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Flight:</span> <strong>{flight.flightNumber}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Route:</span> <strong>{flight.departureAirportId} → {flight.arrivalAirportId}</strong></div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Departure:</span>{' '}
                <strong>{new Date(flight.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
              </div>
            </div>
          </div>
        )}

        {booking.isRoundTrip && returnFlight && (
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '12px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px' }}>
              Return Leg
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem' }}>
              <div><span style={{ color: 'var(--text-muted)' }}>Flight:</span> <strong>{returnFlight.flightNumber}</strong></div>
              <div><span style={{ color: 'var(--text-muted)' }}>Route:</span> <strong>{returnFlight.departureAirportId} → {returnFlight.arrivalAirportId}</strong></div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Departure:</span>{' '}
                <strong>{new Date(returnFlight.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>
              </div>
            </div>
          </div>
        )}
      </aside>

      {payMethod === 'razorpay' && razorpaySlow && (
        <div
          role="alertdialog"
          aria-live="assertive"
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2147483647,
            background: '#121420',
            border: '1px solid rgba(245, 158, 11, 0.5)',
            borderRadius: '12px',
            padding: '14px 18px',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            flexWrap: 'wrap',
            maxWidth: 'calc(100vw - 32px)',
            color: '#f3f4f6',
            fontSize: '0.88rem',
          }}
        >
          <span>Razorpay stuck loading? (Often blocked by VPN/proxy)</span>
          <button
            type="button"
            className="btn-primary"
            onClick={() => abortRazorpayAndSwitch('card')}
            style={{ padding: '8px 14px', fontSize: '0.82rem' }}
          >
            Use Test Card Instead
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              clearRazorpayTimer();
              try { rzpInstanceRef.current?.close?.(); } catch {}
              document.querySelectorAll('.razorpay-container').forEach((el) => el.remove());
              setLoading(false);
            }}
            style={{ padding: '8px 12px', fontSize: '0.82rem' }}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}

export default PaymentScreen;
