import React, { useState, useMemo, useEffect } from 'react';
import { Search, MapPin, Plane, AlertTriangle, CheckCircle, ChevronRight, Loader2 } from 'lucide-react';
import CustomDatePicker from './CustomDatePicker';

export const AIRPORTS = [
  { code: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi' },
  { code: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai' },
  { code: 'BLR', name: 'Kempegowda International Airport', city: 'Bengaluru' },
  { code: 'MAA', name: 'Chennai International Airport', city: 'Chennai' },
  { code: 'CCU', name: 'Netaji Subhash Chandra Bose International Airport', city: 'Kolkata' },
  { code: 'LHR', name: 'Heathrow Airport', city: 'London' },
  { code: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York' },
];

export function resolveAirportCode(rawValue) {
  if (!rawValue) return '';
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  const upper = trimmed.toUpperCase();
  const parenMatch = upper.match(/\(([A-Z]{3})\)/);
  if (parenMatch) return parenMatch[1];
  const exactCode = AIRPORTS.find((a) => a.code === upper);
  if (exactCode) return exactCode.code;
  const exactCity = AIRPORTS.find((a) => a.city.toLowerCase() === trimmed.toLowerCase());
  if (exactCity) return exactCity.code;
  if (/^[A-Z]{3}$/.test(upper)) return upper;
  const partial = AIRPORTS.find(
    (a) =>
      a.city.toLowerCase().includes(trimmed.toLowerCase()) ||
      a.name.toLowerCase().includes(trimmed.toLowerCase())
  );
  return partial ? partial.code : upper;
}

function FlightCardSkeleton() {
  return (
    <div className="glass-panel skeleton-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="skeleton" style={{ height: '24px', width: '130px' }} />
        <div className="skeleton" style={{ height: '22px', width: '80px', borderRadius: '20px' }} />
      </div>
      <div className="skeleton" style={{ height: '26px', width: '55%' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
        <div className="skeleton" style={{ height: '38px', width: '28%' }} />
        <div className="skeleton" style={{ height: '38px', width: '28%' }} />
        <div className="skeleton" style={{ height: '38px', width: '22%' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="skeleton" style={{ height: '16px', width: '90px' }} />
        <div className="skeleton" style={{ height: '34px', width: '110px' }} />
      </div>
    </div>
  );
}

function FlightSearch({
  bookingSuccessData,
  setBookingSuccessData,
  setActiveTab,
  flights,
  loadingFlights,
  flightsError,
  flightsWarning,
  fetchFlights,
  srcCity,
  setSrcCity,
  destCity,
  setDestCity,
  handleSelectFlight,
  hasSearched,
  searchMode,
  setSearchMode,
  departureDate,
  setDepartureDate,
  returnDate,
  setReturnDate,
  returnFlights,
  selectedOutboundFlight,
  setSelectedOutboundFlight,
  selectedReturnFlight,
  setSelectedReturnFlight,
  handleSelectRoundTripFlights,
}) {
  const [sortBy, setSortBy] = useState('price_asc');
  const [maxPrice, setMaxPrice] = useState(10000);
  const [selectedCarriers, setSelectedCarriers] = useState([]);

  const getAirportDisplay = (code) => {
    const found = AIRPORTS.find((a) => a.code === code);
    return found ? `${found.city} (${found.code})` : code || '';
  };

  const [srcSearch, setSrcSearch] = useState(getAirportDisplay(srcCity));
  const [destSearch, setDestSearch] = useState(getAirportDisplay(destCity));
  const [showSrcSuggestions, setShowSrcSuggestions] = useState(false);
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  useEffect(() => {
    setSrcSearch(getAirportDisplay(srcCity));
  }, [srcCity]);

  useEffect(() => {
    setDestSearch(getAirportDisplay(destCity));
  }, [destCity]);

  const filterAirportOptions = (search, excludeCode) => {
    const list = excludeCode ? AIRPORTS.filter((a) => a.code !== excludeCode) : AIRPORTS;
    if (!search) return list;
    if (list.some((a) => `${a.city} (${a.code})` === search)) return [];
    const q = search.toLowerCase();
    return list.filter(
      (a) =>
        a.city.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q)
    );
  };

  const filteredSrcAirports = useMemo(() => filterAirportOptions(srcSearch, destCity), [srcSearch, destCity]);
  const filteredDestAirports = useMemo(() => filterAirportOptions(destSearch, srcCity), [destSearch, srcCity]);

  const triggerSearch = () => {
    const resolvedSrc = srcCity || resolveAirportCode(srcSearch);
    const resolvedDest = destCity || resolveAirportCode(destSearch);
    if (resolvedSrc !== srcCity) setSrcCity(resolvedSrc);
    if (resolvedDest !== destCity) setDestCity(resolvedDest);
    fetchFlights(resolvedSrc, resolvedDest);
  };

  const getCarrierDetails = (flightNumber) => {
    const code = flightNumber.split('-')[0];
    const carriers = {
      '6E': { name: 'IndiGo', color: '#93c5fd', bg: 'rgba(59, 130, 246, 0.16)', border: '1px solid rgba(59, 130, 246, 0.35)' },
      AI: { name: 'Air India', color: '#fca5a5', bg: 'rgba(239, 68, 68, 0.16)', border: '1px solid rgba(239, 68, 68, 0.35)' },
      UK: { name: 'Vistara', color: '#d8b4fe', bg: 'rgba(192, 132, 252, 0.16)', border: '1px solid rgba(192, 132, 252, 0.35)' },
      QP: { name: 'Akasa Air', color: '#fdba74', bg: 'rgba(249, 115, 22, 0.16)', border: '1px solid rgba(249, 115, 22, 0.35)' },
      SG: { name: 'SpiceJet', color: '#fcd34d', bg: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.35)' },
    };
    return carriers[code] || { name: 'Carrier', color: '#cbd5e1', bg: 'rgba(255,255,255,0.06)', border: '1px solid var(--glass-border)' };
  };

  const filterAndSort = (list, boundFn) => {
    let result = list.filter((f) => f.price <= maxPrice);
    if (selectedCarriers.length > 0) {
      result = result.filter((f) => selectedCarriers.includes(f.flightNumber.split('-')[0]));
    }
    if (boundFn) {
      result = result.filter(boundFn);
    }
    return [...result].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'time_asc') return new Date(a.departureTime) - new Date(b.departureTime);
      if (sortBy === 'time_desc') return new Date(b.departureTime) - new Date(a.departureTime);
      return 0;
    });
  };

  const filteredOutboundFlights = useMemo(
    () =>
      filterAndSort(
        flights,
        selectedReturnFlight ? (f) => new Date(f.departureTime) < new Date(selectedReturnFlight.departureTime) : null
      ),
    [flights, sortBy, maxPrice, selectedCarriers, selectedReturnFlight]
  );

  const filteredReturnFlights = useMemo(
    () =>
      filterAndSort(
        returnFlights,
        selectedOutboundFlight ? (f) => new Date(f.departureTime) > new Date(selectedOutboundFlight.departureTime) : null
      ),
    [returnFlights, sortBy, maxPrice, selectedCarriers, selectedOutboundFlight]
  );

  const renderFlightCard = (flight, { isReturn = false, isSelected = false, onSelect }) => {
    const details = getCarrierDetails(flight.flightNumber);
    const unavailable = flight.totalSeats === 0 || flight.status === 'cancelled';
    const buttonLabel =
      searchMode === 'roundtrip'
        ? isSelected
          ? 'Selected ✓'
          : isReturn
          ? 'Select Return'
          : 'Select Outbound'
        : 'Book Seats';

    return (
      <div
        key={flight.id}
        className="glass-panel animate-fade-in"
        style={{
          padding: '20px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          borderColor: isSelected
            ? isReturn
              ? 'var(--color-secondary)'
              : 'var(--color-primary)'
            : 'var(--glass-border)',
          background: isSelected
            ? isReturn
              ? 'rgba(6, 182, 212, 0.06)'
              : 'rgba(138, 92, 246, 0.07)'
            : 'var(--glass-bg)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                background: details.bg,
                color: details.color,
                border: details.border,
                padding: '5px 10px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              {details.name}
            </span>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              {flight.flightNumber}
            </span>
          </div>
          <span className={`status-badge ${flight.status || 'scheduled'}`}>
            {flight.status || 'scheduled'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '1.25rem', fontWeight: 900 }}>{flight.departureAirportId}</span>
          <ChevronRight size={16} color="var(--color-primary)" aria-hidden="true" />
          <span style={{ fontSize: '1.25rem', fontWeight: 900 }}>{flight.arrivalAirportId}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {flight.airplaneDetail?.modelNumber || 'Boeing 737'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px', gap: '10px' }}>
          <div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Departure</span>
            <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {new Date(flight.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>
              {new Date(flight.departureTime).toLocaleDateString('en-IN')}
            </span>
          </div>
          <div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Arrival</span>
            <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {new Date(flight.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>
              {new Date(flight.arrivalTime).toLocaleDateString('en-IN')}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Fare</span>
            <span style={{ fontWeight: 900, fontSize: '1.2rem', color: 'var(--color-secondary)' }}>
              ₹{Number(flight.price).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed rgba(255,255,255,0.06)', paddingTop: '12px' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: flight.totalSeats > 0 ? '#34d399' : '#fb7185' }}>
            {flight.totalSeats > 0 ? `${flight.totalSeats} seats left` : 'Sold out'}
          </span>
          <button
            type="button"
            onClick={onSelect}
            disabled={unavailable}
            className={isSelected ? 'btn-secondary' : 'btn-primary'}
            style={{
              padding: '8px 16px',
              fontSize: '0.82rem',
              borderColor: isSelected ? (isReturn ? 'var(--color-secondary)' : 'var(--color-primary)') : undefined,
              color: isSelected ? (isReturn ? '#67e8f9' : '#d8b4fe') : undefined,
            }}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="animate-fade-in"
      style={{ paddingBottom: searchMode === 'roundtrip' && (selectedOutboundFlight || selectedReturnFlight) ? '96px' : 0 }}
    >
      {/* Success Banner after checkout */}
      {bookingSuccessData && (
        <div
          className="glass-panel"
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(5, 150, 105, 0.16))',
            borderColor: '#10b981',
            padding: '28px',
            marginBottom: '26px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              background: '#059669',
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.45)',
            }}
          >
            <CheckCircle size={30} color="#fff" aria-hidden="true" />
          </div>
          <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#6ee7b7' }}>Booking Confirmed!</h3>
          <p style={{ color: 'var(--text-muted)', margin: '6px 0 18px' }}>
            Your ticket itinerary has been successfully created.
          </p>
          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '32px',
              background: 'rgba(0,0,0,0.3)',
              padding: '14px 32px',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.08)',
              marginBottom: '20px',
            }}
          >
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                PNR Number(s)
              </span>
              <h4 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#fff', marginTop: '4px' }}>
                {bookingSuccessData.pnr}
              </h4>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                Total Billed
              </span>
              <h4 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--color-secondary)', marginTop: '4px' }}>
                ₹{Number(bookingSuccessData.totalCost || 0).toLocaleString('en-IN')}
              </h4>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <button type="button" onClick={() => setActiveTab('bookings')} className="btn-primary" style={{ padding: '10px 20px' }}>
              View My Trips
            </button>
            <button type="button" onClick={() => setBookingSuccessData(null)} className="btn-secondary" style={{ padding: '10px 20px' }}>
              Book Another Flight
            </button>
          </div>
        </div>
      )}

      {/* Search Form */}
      <div className="glass-panel" style={{ padding: '26px', marginBottom: '28px', overflow: 'visible', position: 'relative', zIndex: 20 }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Search size={20} color="var(--color-primary)" aria-hidden="true" />
          Search Scheduled Flights
        </h2>

        <div style={{ display: 'flex', gap: '22px', marginBottom: '18px' }} role="radiogroup" aria-label="Trip type">
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
            <input
              type="radio"
              name="searchMode"
              checked={searchMode === 'oneway'}
              onChange={() => setSearchMode('oneway')}
              style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
            One Way
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
            <input
              type="radio"
              name="searchMode"
              checked={searchMode === 'roundtrip'}
              onChange={() => setSearchMode('roundtrip')}
              style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
            Round Trip
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerSearch();
          }}
          className="search-grid"
        >
          {/* Departure */}
          <div className="form-group" style={{ marginBottom: 0, position: 'relative' }}>
            <label htmlFor="search-departure" className="form-label">Departure Airport</label>
            <div style={{ position: 'relative' }}>
              <MapPin size={17} aria-hidden="true" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', zIndex: 1 }} />
              <input
                id="search-departure"
                name="departureAirport"
                type="text"
                autoComplete="off"
                className="form-input"
                placeholder="e.g. Delhi or DEL"
                value={srcSearch}
                onChange={(e) => {
                  setSrcSearch(e.target.value);
                  setSrcCity('');
                  setShowSrcSuggestions(true);
                }}
                onFocus={() => setShowSrcSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSrcSuggestions(false), 200)}
                style={{ paddingLeft: '40px' }}
              />
            </div>

            {showSrcSuggestions && filteredSrcAirports.length > 0 && (
              <div
                role="listbox"
                aria-label="Departure airport suggestions"
                style={{
                  position: 'absolute',
                  top: '76px',
                  left: 0,
                  right: 0,
                  background: '#121420',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '10px',
                  zIndex: 120,
                  maxHeight: '220px',
                  overflowY: 'auto',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                }}
              >
                {filteredSrcAirports.map((airport) => (
                  <button
                    key={airport.code}
                    type="button"
                    role="option"
                    onMouseDown={() => {
                      setSrcCity(airport.code);
                      setSrcSearch(`${airport.city} (${airport.code})`);
                      setShowSrcSuggestions(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      padding: '11px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>
                      {airport.city} ({airport.code})
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {airport.name}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Arrival */}
          <div className="form-group" style={{ marginBottom: 0, position: 'relative' }}>
            <label htmlFor="search-arrival" className="form-label">Arrival Airport</label>
            <div style={{ position: 'relative' }}>
              <MapPin size={17} aria-hidden="true" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none', zIndex: 1 }} />
              <input
                id="search-arrival"
                name="arrivalAirport"
                type="text"
                autoComplete="off"
                className="form-input"
                placeholder="e.g. Mumbai or BOM"
                value={destSearch}
                onChange={(e) => {
                  setDestSearch(e.target.value);
                  setDestCity('');
                  setShowDestSuggestions(true);
                }}
                onFocus={() => setShowDestSuggestions(true)}
                onBlur={() => setTimeout(() => setShowDestSuggestions(false), 200)}
                style={{ paddingLeft: '40px' }}
              />
            </div>

            {showDestSuggestions && filteredDestAirports.length > 0 && (
              <div
                role="listbox"
                aria-label="Arrival airport suggestions"
                style={{
                  position: 'absolute',
                  top: '76px',
                  left: 0,
                  right: 0,
                  background: '#121420',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '10px',
                  zIndex: 120,
                  maxHeight: '220px',
                  overflowY: 'auto',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
                }}
              >
                {filteredDestAirports.map((airport) => (
                  <button
                    key={airport.code}
                    type="button"
                    role="option"
                    onMouseDown={() => {
                      setDestCity(airport.code);
                      setDestSearch(`${airport.city} (${airport.code})`);
                      setShowDestSuggestions(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      padding: '11px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#fff' }}>
                      {airport.city} ({airport.code})
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {airport.name}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <CustomDatePicker
            value={departureDate}
            onChange={(val) => setDepartureDate(val)}
            label="Departure Date"
            placeholder="Select date"
            minDate={new Date().toISOString().split('T')[0]}
          />

          {searchMode === 'roundtrip' && (
            <CustomDatePicker
              value={returnDate}
              onChange={(val) => setReturnDate(val)}
              label="Return Date"
              placeholder="Select date"
              minDate={departureDate || new Date().toISOString().split('T')[0]}
            />
          )}

          <button
            type="submit"
            disabled={loadingFlights}
            className="btn-primary"
            style={{
              height: '48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            {loadingFlights ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                Searching...
              </>
            ) : (
              <>
                <Search size={18} aria-hidden="true" />
                Search Flights
              </>
            )}
          </button>
        </form>
      </div>

      {/* Results Area */}
      <div>
        {flightsWarning && (
          <div className="alert-banner warning animate-fade-in" style={{ marginBottom: '20px', justifyContent: 'center', fontWeight: 600 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
            <span>{flightsWarning}</span>
          </div>
        )}

        {!hasSearched ? (
          <div
            className="glass-panel animate-fade-in"
            style={{
              padding: '46px 28px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              background: 'linear-gradient(135deg, rgba(255,255,255,0.01), rgba(255,255,255,0.03))',
            }}
          >
            <div
              style={{
                background: 'rgba(138, 92, 246, 0.1)',
                width: '58px',
                height: '58px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
                border: '1px solid rgba(138, 92, 246, 0.25)',
              }}
            >
              <Plane size={26} color="var(--color-primary)" aria-hidden="true" />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
              Where are you flying next?
            </h3>
            <p style={{ fontSize: '0.92rem', maxWidth: '400px', margin: '0 auto', lineHeight: 1.5 }}>
              Search domestic and international flights across DEL, BOM, BLR, MAA, CCU, LHR, and JFK — or leave fields blank to browse all scheduled flights.
            </p>
          </div>
        ) : loadingFlights ? (
          <div className="search-results-layout" aria-busy="true" aria-label="Loading flights">
            <div className="glass-panel skeleton-card">
              <div className="skeleton" style={{ height: '20px', width: '70%' }} />
              <div className="skeleton" style={{ height: '42px', width: '100%' }} />
              <div className="skeleton" style={{ height: '26px', width: '100%' }} />
              <div className="skeleton" style={{ height: '120px', width: '100%' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <FlightCardSkeleton />
              <FlightCardSkeleton />
              <FlightCardSkeleton />
            </div>
          </div>
        ) : flightsError ? (
          <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', color: '#fda4af' }}>
            <AlertTriangle size={32} style={{ marginBottom: '12px' }} />
            <p style={{ marginBottom: '16px' }}>{flightsError}</p>
            <button type="button" onClick={triggerSearch} className="btn-secondary">
              Retry Search
            </button>
          </div>
        ) : flights.length === 0 && returnFlights.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <Plane size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
            <p>No flights found matching your search criteria.</p>
          </div>
        ) : (
          <div className="search-results-layout">
            {/* Filters Sidebar */}
            <aside className="glass-panel filters-sidebar" aria-label="Flight filters">
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Filters & Sorting</span>
                <button
                  type="button"
                  className="auth-text-btn"
                  style={{ fontSize: '0.78rem' }}
                  onClick={() => { setSortBy('price_asc'); setMaxPrice(10000); setSelectedCarriers([]); }}
                >
                  Reset All
                </button>
              </h3>

              <div>
                <label htmlFor="sort-flights" className="form-label" style={{ fontSize: '0.74rem', marginBottom: '8px', display: 'block' }}>
                  Sort By
                </label>
                <select
                  id="sort-flights"
                  name="sortBy"
                  className="form-input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{ padding: '9px 12px', fontSize: '0.86rem', background: '#0a0b10', cursor: 'pointer' }}
                >
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="time_asc">Time: Earliest First</option>
                  <option value="time_desc">Time: Latest First</option>
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 600, color: '#cbd5e1', textTransform: 'uppercase', marginBottom: '8px' }}>
                  <label htmlFor="max-fare-range">Max Fare</label>
                  <span style={{ color: 'var(--color-secondary)' }}>₹{maxPrice.toLocaleString('en-IN')}</span>
                </div>
                <input
                  id="max-fare-range"
                  name="maxPrice"
                  type="range"
                  min="3000"
                  max="10000"
                  step="500"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  <span>₹3,000</span>
                  <span>₹10,000</span>
                </div>
              </div>

              <div>
                <span className="form-label" style={{ fontSize: '0.74rem', marginBottom: '10px', display: 'block' }}>
                  Airlines
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                  {[
                    { code: '6E', name: 'IndiGo' },
                    { code: 'AI', name: 'Air India' },
                    { code: 'UK', name: 'Vistara' },
                    { code: 'QP', name: 'Akasa Air' },
                    { code: 'SG', name: 'SpiceJet' },
                  ].map((airline) => (
                    <label key={airline.code} htmlFor={`carrier-${airline.code}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        id={`carrier-${airline.code}`}
                        type="checkbox"
                        checked={selectedCarriers.includes(airline.code)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedCarriers([...selectedCarriers, airline.code]);
                          else setSelectedCarriers(selectedCarriers.filter((c) => c !== airline.code));
                        }}
                        style={{ cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                      />
                      <span>{airline.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </aside>

            {/* Results Columns */}
            <div style={{ display: 'grid', gridTemplateColumns: searchMode === 'roundtrip' ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Plane size={17} color="var(--color-primary)" aria-hidden="true" />
                    {searchMode === 'roundtrip'
                      ? `1. Outbound (${srcCity || 'Any'} → ${destCity || 'Any'})`
                      : `${filteredOutboundFlights.length} ${filteredOutboundFlights.length === 1 ? 'flight' : 'flights'} available`}
                  </h3>
                </div>

                {filteredOutboundFlights.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <p>
                      {selectedReturnFlight && flights.length > 0
                        ? 'No outbound flights depart before the selected return flight.'
                        : 'No outbound flights match your active filters.'}
                    </p>
                  </div>
                ) : (
                  filteredOutboundFlights.map((flight) =>
                    renderFlightCard(flight, {
                      isReturn: false,
                      isSelected: selectedOutboundFlight?.id === flight.id,
                      onSelect: () =>
                        searchMode === 'roundtrip'
                          ? setSelectedOutboundFlight(selectedOutboundFlight?.id === flight.id ? null : flight)
                          : handleSelectFlight(flight),
                    })
                  )
                )}
              </div>

              {searchMode === 'roundtrip' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Plane size={17} color="var(--color-secondary)" style={{ transform: 'rotate(180deg)' }} aria-hidden="true" />
                    {`2. Return (${destCity || 'Any'} → ${srcCity || 'Any'})`}
                  </h3>
                  {filteredReturnFlights.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      <p>
                        {selectedOutboundFlight && returnFlights.length > 0
                          ? 'No return flights depart after the selected outbound flight.'
                          : 'No return flights match your active filters.'}
                      </p>
                    </div>
                  ) : (
                    filteredReturnFlights.map((flight) =>
                      renderFlightCard(flight, {
                        isReturn: true,
                        isSelected: selectedReturnFlight?.id === flight.id,
                        onSelect: () =>
                          setSelectedReturnFlight(selectedReturnFlight?.id === flight.id ? null : flight),
                      })
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Round Trip Sticky Summary Bar */}
      {searchMode === 'roundtrip' && (selectedOutboundFlight || selectedReturnFlight) && (
        <div className="roundtrip-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'center' }}>
            {selectedOutboundFlight && (
              <div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Outbound</span>
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {selectedOutboundFlight.flightNumber} ({selectedOutboundFlight.departureAirportId} → {selectedOutboundFlight.arrivalAirportId})
                </span>
                <span style={{ color: 'var(--color-secondary)', marginLeft: '8px', fontSize: '0.84rem' }}>
                  ₹{Number(selectedOutboundFlight.price).toLocaleString('en-IN')}
                </span>
              </div>
            )}
            {selectedReturnFlight && (
              <div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block' }}>Return</span>
                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {selectedReturnFlight.flightNumber} ({selectedReturnFlight.departureAirportId} → {selectedReturnFlight.arrivalAirportId})
                </span>
                <span style={{ color: 'var(--color-secondary)', marginLeft: '8px', fontSize: '0.84rem' }}>
                  ₹{Number(selectedReturnFlight.price).toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Combined Base Fare</span>
              <h4 style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--color-secondary)' }}>
                ₹{((selectedOutboundFlight?.price || 0) + (selectedReturnFlight?.price || 0)).toLocaleString('en-IN')}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => handleSelectRoundTripFlights(selectedOutboundFlight, selectedReturnFlight)}
              disabled={!selectedOutboundFlight || !selectedReturnFlight}
              className="btn-primary"
              style={{ padding: '11px 24px', fontSize: '0.92rem' }}
            >
              Select Seats →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default FlightSearch;
