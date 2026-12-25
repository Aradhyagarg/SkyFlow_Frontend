import React, { useState } from 'react';
import { Ticket, CheckCircle, Clock, AlertTriangle, RefreshCw, CreditCard, XCircle, Loader2 } from 'lucide-react';

const PAYMENT_WINDOW_MS = 20 * 60 * 1000; // 20 minutes (matches backend)

function MyBookings({
  loadingHistory,
  historyError,
  upcomingBookings,
  pastBookings,
  onRetry,
  onPayBooking,
  onCancelBooking,
}) {
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };
  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRemainingMinutes = (createdAt) => {
    if (!createdAt) return 0;
    const msLeft = PAYMENT_WINDOW_MS - (Date.now() - new Date(createdAt).getTime());
    return Math.ceil(msLeft / 60000);
  };

  const handleConfirmCancel = async (booking) => {
    if (!onCancelBooking) return;
    setActionError('');
    setActionSuccess('');
    setCancellingId(booking.id);
    try {
      await onCancelBooking(booking.id);
      setActionSuccess(`Booking ${booking.pnr} cancelled successfully.`);
      setConfirmCancelId(null);
    } catch (err) {
      setActionError(err?.message || 'Failed to cancel booking. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="animate-fade-in">
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Ticket size={24} color="var(--color-primary)" aria-hidden="true" />
        My Itinerary Portfolio
      </h2>

      {actionError && (
        <div className="alert-banner error" role="alert" style={{ marginBottom: '18px' }}>
          <AlertTriangle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="alert-banner success" role="status" style={{ marginBottom: '18px' }}>
          <CheckCircle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {loadingHistory ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }} aria-busy="true" aria-label="Loading bookings">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel skeleton-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                <div className="skeleton" style={{ height: '24px', width: '130px' }} />
                <div className="skeleton" style={{ height: '24px', width: '100px' }} />
              </div>
              <div className="skeleton" style={{ height: '52px', width: '100%' }} />
              <div className="skeleton" style={{ height: '16px', width: '60%' }} />
            </div>
          ))}
        </div>
      ) : historyError ? (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
          <AlertTriangle size={34} color="var(--color-accent)" style={{ marginBottom: '12px' }} />
          <p style={{ color: '#fda4af', marginBottom: '18px' }}>{historyError}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>
          {/* Upcoming Trips */}
          <section aria-labelledby="upcoming-heading">
            <h3
              id="upcoming-heading"
              style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px', color: '#34d399' }}
            >
              <CheckCircle size={18} aria-hidden="true" />
              Upcoming Journeys ({upcomingBookings.length})
            </h3>

            {upcomingBookings.length === 0 ? (
              <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No upcoming trips scheduled.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {upcomingBookings.map((booking) => {
                  const isInitiated = booking.status === 'initiated';
                  const minsLeft = isInitiated ? getRemainingMinutes(booking.createdAt) : 0;
                  const isExpired = isInitiated && minsLeft <= 0;
                  const isConfirming = confirmCancelId === booking.id;
                  const isCancelling = cancellingId === booking.id;

                  return (
                    <div key={booking.id} className="glass-panel" style={{ padding: '22px 26px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '14px',
                          borderBottom: '1px solid var(--glass-border)',
                          paddingBottom: '14px',
                          marginBottom: '16px',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                            PNR Code
                          </span>
                          <h4 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--color-secondary)' }}>
                            {booking.pnr}
                          </h4>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                          <div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                              Status
                            </span>
                            <span className={`status-badge ${booking.status || 'scheduled'}`}>
                              {isInitiated ? 'Payment Pending' : booking.status}
                            </span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                              {isInitiated ? 'Amount Due' : 'Fare Charged'}
                            </span>
                            <h4 style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                              {formatCurrency(booking.totalCost)}
                            </h4>
                          </div>
                        </div>
                      </div>

                      {isInitiated && (
                        <div
                          className={`alert-banner ${isExpired ? 'error' : 'warning'}`}
                          style={{ marginBottom: '16px', justifyContent: 'space-between', flexWrap: 'wrap' }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <Clock size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
                            {isExpired
                              ? 'Payment window expired (20 min). Please cancel and re-book your seats.'
                              : `Payment pending — complete payment within ${minsLeft} min to confirm your seat.`}
                          </span>
                        </div>
                      )}

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                          gap: '14px',
                          background: 'rgba(0,0,0,0.2)',
                          padding: '14px 18px',
                          borderRadius: '10px',
                          marginBottom: '18px',
                          border: '1px solid var(--glass-border)',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Flight</span>
                          <p style={{ fontWeight: 800 }}>{booking.flightDetails?.flightNumber || '—'}</p>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Route</span>
                          <p style={{ fontWeight: 700 }}>
                            {booking.flightDetails?.departureAirportId} → {booking.flightDetails?.arrivalAirportId}
                          </p>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Gate</span>
                          <p style={{ fontWeight: 600 }}>{booking.flightDetails?.boardingGate || 'TBD'}</p>
                        </div>
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Departure</span>
                          <p style={{ fontWeight: 600 }}>{formatDateTime(booking.flightDetails?.departureTime)}</p>
                        </div>
                      </div>

                      <div style={{ marginBottom: '18px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                          Boarding Passengers ({booking.passengers?.length || 0})
                        </span>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                          {booking.passengers?.map((passenger) => (
                            <div
                              key={passenger.id}
                              className="glass-panel"
                              style={{
                                padding: '12px 16px',
                                fontSize: '0.85rem',
                                background: 'rgba(255,255,255,0.02)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '12px',
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <p style={{ fontWeight: 700 }}>{passenger.firstName} {passenger.lastName}</p>
                                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  Ticket: {passenger.ticketNumber}
                                </p>
                              </div>
                              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                <p style={{ fontWeight: 700, color: 'var(--color-primary)' }}>Seat {passenger.seatNumber}</p>
                                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                                  {passenger.seatType?.replace('-', ' ')}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Actions Row */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px', flexWrap: 'wrap', borderTop: '1px dashed var(--glass-border)', paddingTop: '14px' }}>
                        {isInitiated && !isExpired && onPayBooking && (
                          <button
                            type="button"
                            onClick={() => onPayBooking(booking)}
                            className="btn-primary"
                            style={{ padding: '10px 18px', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                          >
                            <CreditCard size={16} aria-hidden="true" />
                            Complete Payment ({formatCurrency(booking.totalCost)})
                          </button>
                        )}

                        {onCancelBooking && (
                          isConfirming ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.82rem', color: '#fda4af' }}>Cancel this booking?</span>
                              <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => handleConfirmCancel(booking)}
                                className="btn-secondary"
                                style={{
                                  padding: '8px 14px',
                                  fontSize: '0.82rem',
                                  borderColor: 'rgba(244, 63, 94, 0.5)',
                                  color: '#fda4af',
                                  background: 'rgba(244, 63, 94, 0.12)',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                }}
                              >
                                {isCancelling ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <XCircle size={14} aria-hidden="true" />}
                                {isCancelling ? 'Cancelling...' : 'Yes, Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => setConfirmCancelId(null)}
                                className="btn-secondary"
                                style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setActionError(''); setActionSuccess(''); setConfirmCancelId(booking.id); }}
                              className="btn-secondary"
                              style={{
                                padding: '10px 16px',
                                fontSize: '0.86rem',
                                borderColor: 'rgba(244, 63, 94, 0.35)',
                                color: '#fb7185',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <XCircle size={16} aria-hidden="true" />
                              Cancel Booking
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Past & Cancelled Trips */}
          <section aria-labelledby="past-heading">
            <h3
              id="past-heading"
              style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}
            >
              <Clock size={18} aria-hidden="true" />
              Past & Cancelled Journeys ({pastBookings.length})
            </h3>

            {pastBookings.length === 0 ? (
              <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No past or cancelled journeys.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {pastBookings.map((booking) => {
                  const isCancelled = booking.status === 'cancelled';
                  const dateLabel = isCancelled ? 'Scheduled Date' : 'Departed';
                  return (
                    <div key={booking.id} className="glass-panel" style={{ padding: '22px 26px', opacity: 0.85 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '14px',
                          borderBottom: '1px solid var(--glass-border)',
                          paddingBottom: '14px',
                          marginBottom: '14px',
                        }}
                      >
                        <div>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                            PNR Code
                          </span>
                          <h4 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{booking.pnr}</h4>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                          <div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                              Status
                            </span>
                            <span className={`status-badge ${booking.status || 'cancelled'}`}>
                              {booking.status}
                            </span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                              Fare
                            </span>
                            <h4 style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                              {formatCurrency(booking.totalCost)}
                            </h4>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', fontSize: '0.86rem' }}>
                        <span>Flight: <strong>{booking.flightDetails?.flightNumber || '—'}</strong></span>
                        <span>Route: <strong>{booking.flightDetails?.departureAirportId} → {booking.flightDetails?.arrivalAirportId}</strong></span>
                        <span>{dateLabel}: <strong>{formatDate(booking.flightDetails?.departureTime)}</strong></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default MyBookings;
