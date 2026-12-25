import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

function SeatMap({
  selectedFlight,
  setSelectedFlight,
  seats,
  loadingSeats,
  selectedSeats,
  handleToggleSeat,
  passengersData,
  handlePassengerChange,
  bookingLoading,
  bookingError,
  handleConfirmBooking,
  getSubtotalBill,
  searchMode,
  seatMapStep,
  handleNextSeatSelection,
  handleBackToOutboundSeats,
}) {
  const formatSeatType = (type) => {
    if (type === 'first-class') return 'First Class';
    if (type === 'business') return 'Business';
    if (type === 'premium-economy') return 'Premium Economy';
    return 'Economy';
  };

  const getSeatInfo = (seat) => {
    const basePrice = selectedFlight.price;
    let price = basePrice;
    const label = formatSeatType(seat.type);
    if (seat.type === 'premium-economy') price = Math.round(basePrice * 1.4);
    else if (seat.type === 'business') price = Math.round(basePrice * 2.0);
    else if (seat.type === 'first-class') price = Math.round(basePrice * 3.0);
    return { price, label };
  };

  const getStructuredGrid = () => {
    const rows = {};
    seats.forEach((seat) => {
      if (!rows[seat.row]) rows[seat.row] = [];
      rows[seat.row].push(seat);
    });

    const grid = [];
    const sortedRowNumbers = Object.keys(rows).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

    sortedRowNumbers.forEach((rowNum) => {
      const rowSeats = rows[rowNum].sort((a, b) => a.col.localeCompare(b.col));
      const findCol = (c) => rowSeats.find((s) => s.col === c);

      ['A', 'B', 'C'].forEach((c) => {
        const s = findCol(c);
        grid.push(s || { isBlank: true, row: rowNum, col: c });
      });
      grid.push({ isAisle: true, row: rowNum, label: rowNum });
      ['D', 'E', 'F'].forEach((c) => {
        const s = findCol(c);
        grid.push(s || { isBlank: true, row: rowNum, col: c });
      });
    });

    return grid;
  };

  const isLocked = searchMode === 'roundtrip' && seatMapStep === 2;
  const travelerCount = selectedSeats.length;
  const travelerLabel = `${travelerCount} ${travelerCount === 1 ? 'traveler' : 'travelers'}`;

  return (
    <div className="glass-panel animate-fade-in" style={{ padding: '26px' }}>
      {isLocked ? (
        <button
          type="button"
          onClick={handleBackToOutboundSeats}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.84rem', marginBottom: '20px' }}
        >
          ← Back to Outbound Seats
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setSelectedFlight(null)}
          className="btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.84rem', marginBottom: '20px' }}
        >
          ← Back to Search
        </button>
      )}

      {searchMode === 'roundtrip' && (
        <div
          style={{
            background: 'rgba(109, 40, 217, 0.14)',
            border: '1px solid rgba(138, 92, 246, 0.35)',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '22px',
            color: '#d8b4fe',
            fontWeight: 600,
            fontSize: '0.9rem',
            textAlign: 'center',
          }}
        >
          {seatMapStep === 1
            ? 'Step 1 of 2: Select seats and enter passenger details for your OUTBOUND flight.'
            : 'Step 2 of 2: Select seats for your RETURN flight. Passenger details are locked.'}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '26px',
          borderBottom: '1px solid var(--glass-border)',
          paddingBottom: '18px',
        }}
      >
        <div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.7px' }}>
            {searchMode === 'roundtrip' ? (seatMapStep === 1 ? 'Outbound Flight' : 'Return Flight') : 'Flight Details'}
          </span>
          <h3 style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '4px' }}>
            {selectedFlight.flightNumber} ({selectedFlight.departureAirportId} → {selectedFlight.arrivalAirportId})
          </h3>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.7px' }}>
            Base Price
          </span>
          <h4 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--color-secondary)', marginTop: '4px' }}>
            ₹{Number(selectedFlight.price).toLocaleString('en-IN')}
          </h4>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
        {/* Left Column: Visual Seat Map */}
        <div>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '14px', textAlign: 'center' }}>
            Airplane Seat Configuration
          </h4>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '20px', fontSize: '0.75rem' }}>
            {[
              { label: 'Economy (1.0x)', bg: 'rgba(138, 92, 246, 0.16)', border: 'rgba(138, 92, 246, 0.35)' },
              { label: 'Premium Eco (1.4x)', bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.35)' },
              { label: 'Business (2.0x)', bg: 'rgba(6, 182, 212, 0.16)', border: 'rgba(6, 182, 212, 0.35)' },
              { label: 'First (3.0x)', bg: 'rgba(236, 72, 153, 0.16)', border: 'rgba(236, 72, 153, 0.35)' },
              { label: 'Selected', bg: 'linear-gradient(135deg, #059669, #047857)', border: '#34d399' },
              { label: 'Occupied', bg: 'rgba(255, 255, 255, 0.04)', border: 'rgba(255, 255, 255, 0.1)' },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: item.bg, border: `1px solid ${item.border}`, display: 'inline-block' }} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          {bookingError && (
            <div className="alert-banner error" role="alert" style={{ marginBottom: '18px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{bookingError}</span>
            </div>
          )}

          <div className="cabin-fuselage">
            {loadingSeats ? (
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }} aria-busy="true">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div key={idx} className="skeleton" style={{ height: '34px', width: '100%' }} />
                ))}
              </div>
            ) : (
              <div className="seat-map-grid" role="group" aria-label="Aircraft seat selection grid">
                {getStructuredGrid().map((seat, index) => {
                  if (seat.isAisle) {
                    return (
                      <div key={`aisle-${seat.row}-${index}`} className="seat-cell aisle" aria-hidden="true">
                        {seat.label}
                      </div>
                    );
                  }
                  if (seat.isBlank) {
                    return (
                      <div key={`blank-${seat.row}-${seat.col}-${index}`} className="seat-cell" style={{ opacity: 0, pointerEvents: 'none' }} aria-hidden="true" />
                    );
                  }

                  const isSelected = selectedSeats.some((s) => s.seatNumber === seat.seatNumber);
                  const { price, label } = getSeatInfo(seat);
                  const tooltipText = seat.isBooked
                    ? `Seat ${seat.seatNumber} occupied`
                    : `Seat ${seat.seatNumber} (${label}) — ₹${price.toLocaleString('en-IN')}`;

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={seat.isBooked}
                      aria-pressed={isSelected}
                      aria-label={tooltipText}
                      onClick={() => handleToggleSeat(seat)}
                      className={`seat-cell ${seat.isBooked ? 'booked' : 'vacant'} ${seat.type} ${isSelected ? 'selected' : ''}`}
                      data-tooltip={tooltipText}
                    >
                      {seat.seatNumber}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Checkout Form */}
        <div>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '18px' }}>
            Selected Seats & Passenger Details ({selectedSeats.length})
          </h4>

          {selectedSeats.length === 0 ? (
            <div
              style={{
                height: '200px',
                border: '2px dashed var(--glass-border)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.92rem',
                padding: '20px',
                textAlign: 'center',
              }}
            >
              Select one or more seats on the cabin map to begin checkout.
            </div>
          ) : (
            <form
              onSubmit={
                searchMode === 'roundtrip' && seatMapStep === 1
                  ? (e) => { e.preventDefault(); handleNextSeatSelection(); }
                  : handleConfirmBooking
              }
              style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '420px', overflowY: 'auto', paddingRight: '6px' }}>
                {passengersData.map((passenger, idx) => {
                  const seatTypeLabel = formatSeatType(selectedSeats[idx]?.type);
                  return (
                    <div key={passenger.seatNumber} className="glass-panel" style={{ padding: '18px', background: 'rgba(0,0,0,0.2)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#c4b5fd' }}>
                          Passenger {idx + 1}
                        </span>
                        <span style={{ fontSize: '0.76rem', background: 'rgba(255,255,255,0.06)', padding: '3px 9px', borderRadius: '6px', fontWeight: 600 }}>
                          Seat {passenger.seatNumber} ({seatTypeLabel})
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label htmlFor={`p-${idx}-first`} className="form-label" style={{ fontSize: '0.72rem' }}>First Name</label>
                          <input
                            id={`p-${idx}-first`}
                            name={`passenger_${idx}_firstName`}
                            type="text"
                            className="form-input"
                            required
                            value={passenger.firstName}
                            onChange={(e) => handlePassengerChange(idx, 'firstName', e.target.value)}
                            disabled={isLocked}
                            style={{ padding: '9px 12px', fontSize: '0.86rem' }}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label htmlFor={`p-${idx}-last`} className="form-label" style={{ fontSize: '0.72rem' }}>Last Name</label>
                          <input
                            id={`p-${idx}-last`}
                            name={`passenger_${idx}_lastName`}
                            type="text"
                            className="form-input"
                            required
                            value={passenger.lastName}
                            onChange={(e) => handlePassengerChange(idx, 'lastName', e.target.value)}
                            disabled={isLocked}
                            style={{ padding: '9px 12px', fontSize: '0.86rem' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label htmlFor={`p-${idx}-age`} className="form-label" style={{ fontSize: '0.72rem' }}>Age</label>
                          <input
                            id={`p-${idx}-age`}
                            name={`passenger_${idx}_age`}
                            type="number"
                            className="form-input"
                            required
                            min="1"
                            max="120"
                            value={passenger.age}
                            onChange={(e) => handlePassengerChange(idx, 'age', e.target.value)}
                            disabled={isLocked}
                            style={{ padding: '9px 12px', fontSize: '0.86rem' }}
                          />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label htmlFor={`p-${idx}-gender`} className="form-label" style={{ fontSize: '0.72rem' }}>Gender</label>
                          <select
                            id={`p-${idx}-gender`}
                            name={`passenger_${idx}_gender`}
                            className="form-input"
                            value={passenger.gender}
                            onChange={(e) => handlePassengerChange(idx, 'gender', e.target.value)}
                            disabled={isLocked}
                            style={{ padding: '9px 12px', fontSize: '0.86rem', background: '#0a0b10' }}
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label htmlFor={`p-${idx}-passport`} className="form-label" style={{ fontSize: '0.72rem' }}>Passport / ID Number (Optional)</label>
                        <input
                          id={`p-${idx}-passport`}
                          name={`passenger_${idx}_passport`}
                          type="text"
                          className="form-input"
                          value={passenger.passportNumber}
                          onChange={(e) => handlePassengerChange(idx, 'passportNumber', e.target.value)}
                          disabled={isLocked}
                          style={{ padding: '9px 12px', fontSize: '0.86rem' }}
                        />
                      </div>

                      <div style={{ marginTop: '14px', borderTop: '1px dashed var(--glass-border)', paddingTop: '12px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>
                          In-Flight Add-Ons
                        </span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem' }}>
                          <label htmlFor={`p-${idx}-bag`} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <input
                              id={`p-${idx}-bag`}
                              type="checkbox"
                              checked={passenger.hasExtraBaggage || false}
                              onChange={(e) => handlePassengerChange(idx, 'hasExtraBaggage', e.target.checked)}
                              style={{ cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                            />
                            <span>Extra Baggage (+15kg) (+₹1,000)</span>
                          </label>
                          <label htmlFor={`p-${idx}-meal`} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <input
                              id={`p-${idx}-meal`}
                              type="checkbox"
                              checked={passenger.hasMeal || false}
                              onChange={(e) => handlePassengerChange(idx, 'hasMeal', e.target.checked)}
                              style={{ cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                            />
                            <span>Gourmet Meal (+₹350)</span>
                          </label>
                          <label htmlFor={`p-${idx}-ins`} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <input
                              id={`p-${idx}-ins`}
                              type="checkbox"
                              checked={passenger.hasInsurance || false}
                              onChange={(e) => handlePassengerChange(idx, 'hasInsurance', e.target.checked)}
                              style={{ cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                            />
                            <span>Travel Insurance (+₹299)</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="glass-panel" style={{ padding: '18px 20px', background: 'rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Passenger Count</span>
                  <span>{travelerLabel}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 800, borderTop: '1px solid var(--glass-border)', paddingTop: '10px' }}>
                  <span>Total Billing</span>
                  <span style={{ color: 'var(--color-secondary)' }}>₹{Number(getSubtotalBill()).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={bookingLoading}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '50px' }}
              >
                {bookingLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    Processing...
                  </>
                ) : searchMode === 'roundtrip' && seatMapStep === 1 ? (
                  'Next: Select Return Seats →'
                ) : (
                  'Confirm Booking & Pay'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default SeatMap;
