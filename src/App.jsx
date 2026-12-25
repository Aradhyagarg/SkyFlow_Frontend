import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Auth from './components/Auth';
import FlightSearch from './components/FlightSearch';
import {
  authApi,
  airlineApi,
  bookingApi,
  registerUnauthorizedHandler,
  extractErrorMessage,
} from './services/api';

// Code-split secondary views for faster initial load
const SeatMap = lazy(() => import('./components/SeatMap'));
const MyBookings = lazy(() => import('./components/MyBookings'));
const AdminConsole = lazy(() => import('./components/AdminConsole'));
const PaymentScreen = lazy(() => import('./components/PaymentScreen'));
const UserProfile = lazy(() => import('./components/UserProfile'));

function ViewFallback() {
  return (
    <div className="glass-panel skeleton-card" aria-busy="true" aria-label="Loading view">
      <div className="skeleton" style={{ height: '28px', width: '220px' }} />
      <div className="skeleton" style={{ height: '140px', width: '100%' }} />
      <div className="skeleton" style={{ height: '80px', width: '100%' }} />
    </div>
  );
}

function App() {
  // Session State
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [userRole, setUserRole] = useState(localStorage.getItem('role') || 'customer');
  const [userEmail, setUserEmail] = useState(localStorage.getItem('email') || '');
  const [userProfile, setUserProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Navigation (allow guest browsing on flights tab)
  const [activeTab, setActiveTab] = useState('flights');

  // Auth Form State
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Password Reset State
  const [resetToken, setResetToken] = useState('');
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetConfirmPasswordVal, setResetConfirmPasswordVal] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Flight Search State
  const [flights, setFlights] = useState([]);
  const [srcCity, setSrcCity] = useState('');
  const [destCity, setDestCity] = useState('');
  const [loadingFlights, setLoadingFlights] = useState(false);
  const [flightsError, setFlightsError] = useState('');
  const [flightsWarning, setFlightsWarning] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Round Trip & Date States
  const [searchMode, setSearchMode] = useState('oneway');
  const [departureDate, setDepartureDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [returnFlights, setReturnFlights] = useState([]);
  const [selectedOutboundFlight, setSelectedOutboundFlight] = useState(null);
  const [selectedReturnFlight, setSelectedReturnFlight] = useState(null);
  const [outboundSelectedSeats, setOutboundSelectedSeats] = useState([]);
  const [seatMapStep, setSeatMapStep] = useState(1);

  // Seat Selection State
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [seats, setSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengersData, setPassengersData] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccessData, setBookingSuccessData] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [currentBooking, setCurrentBooking] = useState(null);
  const [paymentFlight, setPaymentFlight] = useState(null);

  // Booking History State
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [pastBookings, setPastBookings] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');

  // Admin Controls State
  const [adminFlights, setAdminFlights] = useState([]);
  const [updatingFlightId, setUpdatingFlightId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  const clearSession = useCallback((message = '') => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('email');
    setToken('');
    setUserRole('customer');
    setUserEmail('');
    setUserProfile(null);
    setProfileError('');
    setUpcomingBookings([]);
    setPastBookings([]);
    setSelectedFlight(null);
    setCurrentBooking(null);
    setAuthPassword('');
    setAuthSuccess('');
    setAuthError(message);
    if (message) {
      setAuthMode('login');
      setActiveTab('auth');
    }
  }, []);

  // Register global 401 / expired-JWT handler
  useEffect(() => {
    registerUnauthorizedHandler((msg) => clearSession(msg));
    return () => registerUnauthorizedHandler(null);
  }, [clearSession]);

  // Parse resetToken on initial load
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const tokenParam = queryParams.get('resetToken');
    if (tokenParam) {
      setResetToken(tokenParam);
      setActiveTab('reset-password');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Pre-warm flight catalog in background so first search feels instant
  useEffect(() => {
    const timer = setTimeout(() => {
      airlineApi.getFlights({}).catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const fetchProfile = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    setLoadingProfile(true);
    setProfileError('');
    try {
      const res = await authApi.getProfile();
      if (res.success) {
        setUserProfile(res.data);
        setUserEmail(res.data.email || '');
        if (res.data.role) {
          setUserRole(res.data.role);
          localStorage.setItem('role', res.data.role);
        }
      } else {
        setProfileError(extractErrorMessage(res, 'Failed to fetch user profile.'));
      }
    } catch (err) {
      if (err.response?.status !== 401) {
        setProfileError(extractErrorMessage(err, 'Failed to load profile. Please try again.'));
      }
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  // Validate stored token on load
  useEffect(() => {
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          clearSession('Your session has expired. Please sign in again.');
          return;
        }
        setUserEmail(payload.email || '');
        fetchProfile();
      } catch {
        clearSession('Your session is invalid. Please sign in again.');
      }
    } else {
      setUserProfile(null);
    }
  }, [token, fetchProfile, clearSession]);

  useEffect(() => {
    if (searchMode === 'roundtrip' && departureDate && returnDate && returnDate < departureDate) {
      setReturnDate(departureDate);
    }
  }, [departureDate, returnDate, searchMode]);

  useEffect(() => {
    if (selectedOutboundFlight && selectedReturnFlight) {
      if (new Date(selectedReturnFlight.departureTime) <= new Date(selectedOutboundFlight.departureTime)) {
        setSelectedReturnFlight(null);
      }
    }
  }, [selectedOutboundFlight, selectedReturnFlight]);

  const fetchFlights = async (overrideSrc, overrideDest) => {
    const activeSrc = (overrideSrc !== undefined ? overrideSrc : srcCity).toUpperCase();
    const activeDest = (overrideDest !== undefined ? overrideDest : destCity).toUpperCase();

    if (activeSrc && activeDest && activeSrc === activeDest) {
      setFlightsError('Departure and arrival airports cannot be the same.');
      setHasSearched(true);
      setFlights([]);
      setReturnFlights([]);
      return;
    }

    setLoadingFlights(true);
    setFlightsError('');
    setFlightsWarning('');
    setHasSearched(true);
    setSelectedOutboundFlight(null);
    setSelectedReturnFlight(null);

    try {
      if (searchMode === 'oneway') {
        const params = {};
        if (activeSrc && activeDest && departureDate) {
          params.trips = `${activeSrc}-${activeDest}-${departureDate}`;
        } else {
          if (activeSrc) params.departureAirportId = activeSrc;
          if (activeDest) params.arrivalAirportId = activeDest;
        }
        const res = await airlineApi.getFlights(params);
        if (res.success) {
          if (res.data.length === 0 && departureDate && activeSrc && activeDest) {
            const fallbackRes = await airlineApi.getFlights({
              departureAirportId: activeSrc,
              arrivalAirportId: activeDest,
            });
            if (fallbackRes.success && fallbackRes.data.length > 0) {
              setFlights(fallbackRes.data);
              setFlightsWarning(
                `No flights scheduled on ${new Date(departureDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}. Showing alternative available dates below.`
              );
            } else {
              setFlights([]);
            }
          } else {
            setFlights(res.data);
          }
        } else {
          setFlightsError(extractErrorMessage(res, 'Failed to fetch flights.'));
        }
      } else {
        if (!activeSrc || !activeDest || !departureDate || !returnDate) {
          setFlightsError('Please select departure airport, arrival airport, departure date, and return date for round trip.');
          setLoadingFlights(false);
          return;
        }

        const [outboundRes, returnRes] = await Promise.all([
          airlineApi.getFlights({ trips: `${activeSrc}-${activeDest}-${departureDate}` }),
          airlineApi.getFlights({ trips: `${activeDest}-${activeSrc}-${returnDate}` }),
        ]);

        if (outboundRes.success && returnRes.success) {
          let warningMsg = '';
          let finalOutbound = outboundRes.data;
          let finalReturn = returnRes.data;

          if (finalOutbound.length === 0) {
            const fallbackOut = await airlineApi.getFlights({
              departureAirportId: activeSrc,
              arrivalAirportId: activeDest,
            });
            if (fallbackOut.success && fallbackOut.data.length > 0) {
              finalOutbound = fallbackOut.data;
              warningMsg += `No outbound flights on ${new Date(departureDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} (showing alternatives). `;
            }
          }

          let earliestOutboundTime = new Date(departureDate);
          if (finalOutbound.length > 0) {
            earliestOutboundTime = new Date(Math.min(...finalOutbound.map((f) => new Date(f.departureTime).getTime())));
          }

          if (finalReturn.length === 0) {
            const fallbackRet = await airlineApi.getFlights({
              departureAirportId: activeDest,
              arrivalAirportId: activeSrc,
            });
            if (fallbackRet.success && fallbackRet.data.length > 0) {
              finalReturn = fallbackRet.data.filter((f) => new Date(f.departureTime) >= earliestOutboundTime);
              warningMsg += finalReturn.length > 0
                ? `No return flights on ${new Date(returnDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} (showing alternatives).`
                : 'No return flights available on or after outbound departure.';
            }
          } else {
            const validReturns = finalReturn.filter((f) => new Date(f.departureTime) >= earliestOutboundTime);
            if (validReturns.length === 0 && finalOutbound.length > 0) {
              const fallbackRet = await airlineApi.getFlights({
                departureAirportId: activeDest,
                arrivalAirportId: activeSrc,
              });
              finalReturn = fallbackRet.success
                ? fallbackRet.data.filter((f) => new Date(f.departureTime) >= earliestOutboundTime)
                : [];
              warningMsg += 'Showing return flights on alternative dates departing after outbound flight.';
            } else {
              finalReturn = validReturns;
            }
          }

          setFlights(finalOutbound);
          setReturnFlights(finalReturn);
          if (warningMsg) setFlightsWarning(warningMsg);
        } else {
          setFlightsError('Failed to fetch round-trip itineraries.');
        }
      }
    } catch (err) {
      setFlightsError(extractErrorMessage(err, 'Airline Service is unreachable. Please try again.'));
    } finally {
      setLoadingFlights(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthLoading(true);

    try {
      if (authMode === 'forgot') {
        const res = await authApi.forgotPassword(authEmail.trim());
        if (res.success) {
          setAuthSuccess('Password reset link sent! Please check your inbox (and spam folder).');
          setAuthEmail('');
        } else {
          setAuthError(extractErrorMessage(res, 'Failed to send reset link.'));
        }
        return;
      }

      if (authMode === 'login') {
        const res = await authApi.signin(authEmail.trim(), authPassword);
        if (res.success) {
          const tokenStr = res.data.token;
          localStorage.setItem('token', tokenStr);
          const payload = JSON.parse(atob(tokenStr.split('.')[1]));
          const roleVal = payload.role || (payload.email === 'admin@example.com' ? 'admin' : 'customer');
          localStorage.setItem('role', roleVal);
          localStorage.setItem('email', payload.email);
          setToken(tokenStr);
          setUserRole(roleVal);
          setUserEmail(payload.email);
          setAuthEmail('');
          setAuthPassword('');
          setActiveTab('flights');
        } else {
          setAuthError(extractErrorMessage(res, 'Authentication failed.'));
        }
      } else {
        const res = await authApi.signup(authEmail.trim(), authPassword);
        if (res.success) {
          setAuthSuccess('Registration successful! Please check your email inbox to verify your account.');
          setAuthMode('login');
          setAuthPassword('');
        } else {
          setAuthError(extractErrorMessage(res, 'Registration failed.'));
        }
      }
    } catch (err) {
      setAuthError(extractErrorMessage(err, 'Authentication failed. Please check your credentials and try again.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    clearSession('');
    setAuthEmail('');
    setAuthError('');
    setAuthMode('login');
    setActiveTab('auth');
    setBookingSuccessData(null);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');

    if (!resetPasswordVal || !resetConfirmPasswordVal) {
      setResetError('All fields are required.');
      return;
    }
    if (resetPasswordVal !== resetConfirmPasswordVal) {
      setResetError('Passwords do not match.');
      return;
    }
    if (resetPasswordVal.length < 6 || resetPasswordVal.length > 50) {
      setResetError('Password must be between 6 and 50 characters.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await authApi.resetPassword(resetToken, resetPasswordVal);
      if (res.success) {
        setResetSuccess('Password updated! Redirecting to Sign In...');
        setResetPasswordVal('');
        setResetConfirmPasswordVal('');
        setTimeout(() => {
          setActiveTab('auth');
          setAuthMode('login');
          setResetSuccess('');
        }, 2500);
      } else {
        setResetError(extractErrorMessage(res, 'Failed to reset password.'));
      }
    } catch (err) {
      setResetError(extractErrorMessage(err, 'Verification token is invalid or expired.'));
    } finally {
      setResetLoading(false);
    }
  };

  const handleSelectFlight = async (flight) => {
    if (!token) {
      setAuthMode('login');
      setAuthError('Please sign in to select seats and book a flight.');
      setActiveTab('auth');
      return;
    }
    setSelectedFlight(flight);
    setSelectedSeats([]);
    setPassengersData([]);
    setBookingError('');
    setBookingSuccessData(null);
    setLoadingSeats(true);

    try {
      const res = await bookingApi.getSeatMap(flight.id);
      if (res.success) setSeats(res.data);
      else setBookingError('Failed to load seat map configuration.');
    } catch (err) {
      setBookingError(extractErrorMessage(err, 'Seat map service is temporarily unavailable.'));
    } finally {
      setLoadingSeats(false);
    }
  };

  const handleSelectRoundTripFlights = async (outbound, inbound) => {
    if (!token) {
      setAuthMode('login');
      setAuthError('Please sign in to select seats and book a round-trip flight.');
      setActiveTab('auth');
      return;
    }
    setSelectedOutboundFlight(outbound);
    setSelectedReturnFlight(inbound);
    setSelectedFlight(outbound);
    setSeatMapStep(1);
    setSelectedSeats([]);
    setPassengersData([]);
    setBookingError('');
    setBookingSuccessData(null);
    setLoadingSeats(true);

    try {
      const res = await bookingApi.getSeatMap(outbound.id);
      if (res.success) setSeats(res.data);
      else setBookingError('Failed to load outbound seat map.');
    } catch (err) {
      setBookingError(extractErrorMessage(err, 'Booking service is temporarily unavailable.'));
    } finally {
      setLoadingSeats(false);
    }
  };

  const handleNextSeatSelection = async () => {
    setBookingError('');
    for (const p of passengersData) {
      if (!p.firstName || !p.lastName || !p.age) {
        setBookingError('Please fill out first name, last name, and age for all passengers.');
        return;
      }
    }
    setBookingLoading(true);
    setLoadingSeats(true);
    try {
      const res = await bookingApi.getSeatMap(selectedReturnFlight.id);
      if (res.success) {
        setOutboundSelectedSeats(selectedSeats.map((s) => s.seatNumber));
        setSelectedFlight(selectedReturnFlight);
        setSelectedSeats([]);
        setSeats(res.data);
        setSeatMapStep(2);
      } else {
        setBookingError('Failed to load return seat map.');
      }
    } catch (err) {
      setBookingError(extractErrorMessage(err, 'Return seat map is unavailable.'));
    } finally {
      setBookingLoading(false);
      setLoadingSeats(false);
    }
  };

  const handleBackToOutboundSeats = async () => {
    setBookingError('');
    setBookingLoading(true);
    setLoadingSeats(true);
    try {
      const res = await bookingApi.getSeatMap(selectedOutboundFlight.id);
      if (res.success) {
        setSelectedFlight(selectedOutboundFlight);
        setSeats(res.data);
        setSelectedSeats(res.data.filter((s) => outboundSelectedSeats.includes(s.seatNumber)));
        setSeatMapStep(1);
      } else {
        setBookingError('Failed to load outbound seat map.');
      }
    } catch (err) {
      setBookingError(extractErrorMessage(err, 'Booking service is unavailable.'));
    } finally {
      setBookingLoading(false);
      setLoadingSeats(false);
    }
  };

  const handleToggleSeat = (seat) => {
    if (seat.isBooked) return;
    const isSelected = selectedSeats.some((s) => s.seatNumber === seat.seatNumber);
    const newSelectedSeats = isSelected
      ? selectedSeats.filter((s) => s.seatNumber !== seat.seatNumber)
      : [...selectedSeats, seat];

    setSelectedSeats(newSelectedSeats);

    const newPassengersData = newSelectedSeats.map((s, idx) => {
      if (passengersData[idx]) return { ...passengersData[idx], seatNumber: s.seatNumber };
      if (idx === 0 && userProfile) {
        const parts = (userProfile.fullName || '').trim().split(/\s+/);
        return {
          firstName: parts[0] || '',
          lastName: parts.slice(1).join(' ') || '',
          age: '',
          gender: 'male',
          passportNumber: userProfile.passportNumber || '',
          seatNumber: s.seatNumber,
          hasExtraBaggage: false,
          hasMeal: false,
          hasInsurance: false,
        };
      }
      return {
        firstName: '',
        lastName: '',
        age: '',
        gender: 'male',
        passportNumber: '',
        seatNumber: s.seatNumber,
        hasExtraBaggage: false,
        hasMeal: false,
        hasInsurance: false,
      };
    });
    setPassengersData(newPassengersData);
  };

  const handlePassengerChange = (index, field, value) => {
    const updated = [...passengersData];
    updated[index] = { ...updated[index], [field]: value };
    setPassengersData(updated);
  };

  const getSubtotalBill = () => {
    if (!selectedFlight) return 0;
    return selectedSeats.reduce((acc, seat, idx) => {
      let price = selectedFlight.price;
      if (seat.type === 'premium-economy') price = Math.round(price * 1.4);
      else if (seat.type === 'business') price = Math.round(price * 2.0);
      else if (seat.type === 'first-class') price = Math.round(price * 3.0);

      const p = passengersData[idx];
      if (p) {
        if (p.hasExtraBaggage) price += 1000;
        if (p.hasMeal) price += 350;
        if (p.hasInsurance) price += 299;
      }
      return acc + price;
    }, 0);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingLoading(true);

    for (const p of passengersData) {
      if (!p.firstName || !p.lastName || !p.age) {
        setBookingError('Please fill out first name, last name, and age for all passengers.');
        setBookingLoading(false);
        return;
      }
      const parsedAge = parseInt(p.age, 10);
      if (Number.isNaN(parsedAge) || parsedAge < 1 || parsedAge > 120) {
        setBookingError('Please enter a valid age between 1 and 120.');
        setBookingLoading(false);
        return;
      }
    }

    try {
      const mapPassenger = (p, seatNumber) => ({
        firstName: p.firstName.trim(),
        lastName: p.lastName.trim(),
        age: parseInt(p.age, 10),
        gender: p.gender,
        passportNumber: p.passportNumber || null,
        seatNumber,
        hasExtraBaggage: !!p.hasExtraBaggage,
        hasMeal: !!p.hasMeal,
        hasInsurance: !!p.hasInsurance,
      });

      if (searchMode === 'oneway' || !selectedReturnFlight) {
        const res = await bookingApi.createBooking({
          flightId: selectedFlight.id,
          passengers: passengersData.map((p) => mapPassenger(p, p.seatNumber)),
        });
        if (res.success) {
          setCurrentBooking(res.data);
          setPaymentFlight(selectedFlight);
          setSelectedFlight(null);
          setSelectedSeats([]);
        } else {
          setBookingError(extractErrorMessage(res, 'Failed to complete booking.'));
        }
      } else {
        const res = await bookingApi.createRoundTripBooking({
          outbound: {
            flightId: selectedOutboundFlight.id,
            passengers: passengersData.map((p, idx) => mapPassenger(p, outboundSelectedSeats[idx])),
          },
          return: {
            flightId: selectedReturnFlight.id,
            passengers: passengersData.map((p, idx) => mapPassenger(p, selectedSeats[idx].seatNumber)),
          },
        });

        if (res.success) {
          const { outboundBooking, returnBooking, totalCost } = res.data;
          setCurrentBooking({
            id: outboundBooking.id,
            outboundBookingId: outboundBooking.id,
            returnBookingId: returnBooking.id,
            totalCost,
            noOfSeats: outboundBooking.noOfSeats,
            isRoundTrip: true,
            outboundBooking,
            returnBooking,
          });
          setPaymentFlight(selectedOutboundFlight);
          setSelectedFlight(null);
          setSelectedSeats([]);
        } else {
          setBookingError(extractErrorMessage(res, 'Failed to complete round-trip booking.'));
        }
      }
    } catch (err) {
      setBookingError(extractErrorMessage(err, 'Seat is currently unavailable or booking failed.'));
    } finally {
      setBookingLoading(false);
    }
  };

  const fetchBookingHistory = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    setLoadingHistory(true);
    setHistoryError('');
    try {
      const res = await bookingApi.getMyBookings();
      if (res.success) {
        setUpcomingBookings(res.data.upcoming || []);
        setPastBookings(res.data.past || []);
      } else {
        setHistoryError(extractErrorMessage(res, 'Failed to fetch booking history.'));
      }
    } catch (err) {
      if (err.response?.status !== 401) {
        setHistoryError(extractErrorMessage(err, 'Unable to load itineraries. Please try again.'));
      }
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'bookings' && token) {
      fetchBookingHistory();
    }
  }, [activeTab, token, fetchBookingHistory]);

  const fetchAdminFlights = useCallback(async () => {
    setAdminError('');
    try {
      const res = await airlineApi.getFlights({}, { force: true });
      if (res.success) setAdminFlights(res.data);
    } catch (err) {
      setAdminError(extractErrorMessage(err, 'Failed to fetch flight list.'));
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'admin' && userRole === 'admin') {
      fetchAdminFlights();
    }
  }, [activeTab, userRole, fetchAdminFlights]);

  const handleUpdateStatus = async (flightId) => {
    setAdminError('');
    setAdminSuccess('');
    if (!selectedStatus) {
      setAdminError('Please choose a flight status.');
      return;
    }
    try {
      const res = await airlineApi.updateFlightStatus(flightId, selectedStatus);
      if (res.success) {
        setAdminSuccess(`Flight status updated to ${selectedStatus}.`);
        setUpdatingFlightId(null);
        setSelectedStatus('');
        fetchAdminFlights();
        if (hasSearched) fetchFlights();
      }
    } catch (err) {
      setAdminError(extractErrorMessage(err, 'Unauthorized status change.'));
    }
  };

  return (
    <div>
      <Navbar
        token={token}
        userRole={userRole}
        userEmail={userEmail}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleLogout={handleLogout}
        setSelectedFlight={setSelectedFlight}
      />

      <main className="main-container">
        {activeTab === 'auth' && (
          <Auth
            authMode={authMode}
            setAuthMode={setAuthMode}
            authEmail={authEmail}
            setAuthEmail={setAuthEmail}
            authPassword={authPassword}
            setAuthPassword={setAuthPassword}
            authError={authError}
            setAuthError={setAuthError}
            authSuccess={authSuccess}
            setAuthSuccess={setAuthSuccess}
            authLoading={authLoading}
            handleAuth={handleAuth}
            onContinueAsGuest={() => {
              setAuthError('');
              setAuthSuccess('');
              setActiveTab('flights');
            }}
          />
        )}

        {activeTab === 'flights' &&
          (currentBooking ? (
            <Suspense fallback={<ViewFallback />}>
              <PaymentScreen
                booking={currentBooking}
                flight={paymentFlight}
                returnFlight={currentBooking.isRoundTrip ? selectedReturnFlight : null}
                userProfile={userProfile}
                onPaymentSuccess={(updatedBooking) => {
                  if (currentBooking.isRoundTrip) {
                    const outPnr = updatedBooking?.outbound?.pnr || currentBooking?.outboundBooking?.pnr || 'CONFIRMED';
                    const retPnr = updatedBooking?.return?.pnr || currentBooking?.returnBooking?.pnr || 'CONFIRMED';
                    setBookingSuccessData({
                      pnr: `${outPnr} / ${retPnr}`,
                      totalCost: updatedBooking?.totalCost || currentBooking?.totalCost || 0,
                    });
                  } else {
                    setBookingSuccessData({
                      pnr: updatedBooking?.pnr || currentBooking?.pnr || 'CONFIRMED',
                      totalCost: updatedBooking?.totalCost || currentBooking?.totalCost || 0,
                    });
                  }
                  setCurrentBooking(null);
                  setPaymentFlight(null);
                  if (hasSearched) fetchFlights();
                }}
                onCancel={() => {
                  setCurrentBooking(null);
                  setPaymentFlight(null);
                }}
              />
            </Suspense>
          ) : selectedFlight ? (
            <Suspense fallback={<ViewFallback />}>
              <SeatMap
                selectedFlight={selectedFlight}
                setSelectedFlight={setSelectedFlight}
                seats={seats}
                loadingSeats={loadingSeats}
                selectedSeats={selectedSeats}
                handleToggleSeat={handleToggleSeat}
                passengersData={passengersData}
                handlePassengerChange={handlePassengerChange}
                bookingLoading={bookingLoading}
                bookingError={bookingError}
                handleConfirmBooking={handleConfirmBooking}
                getSubtotalBill={getSubtotalBill}
                searchMode={searchMode}
                seatMapStep={seatMapStep}
                handleNextSeatSelection={handleNextSeatSelection}
                handleBackToOutboundSeats={handleBackToOutboundSeats}
              />
            </Suspense>
          ) : (
            <FlightSearch
              bookingSuccessData={bookingSuccessData}
              setBookingSuccessData={setBookingSuccessData}
              setActiveTab={setActiveTab}
              flights={flights}
              loadingFlights={loadingFlights}
              flightsError={flightsError}
              flightsWarning={flightsWarning}
              fetchFlights={fetchFlights}
              srcCity={srcCity}
              setSrcCity={setSrcCity}
              destCity={destCity}
              setDestCity={setDestCity}
              handleSelectFlight={handleSelectFlight}
              hasSearched={hasSearched}
              searchMode={searchMode}
              setSearchMode={setSearchMode}
              departureDate={departureDate}
              setDepartureDate={setDepartureDate}
              returnDate={returnDate}
              setReturnDate={setReturnDate}
              returnFlights={returnFlights}
              selectedOutboundFlight={selectedOutboundFlight}
              setSelectedOutboundFlight={setSelectedOutboundFlight}
              selectedReturnFlight={selectedReturnFlight}
              setSelectedReturnFlight={setSelectedReturnFlight}
              handleSelectRoundTripFlights={handleSelectRoundTripFlights}
            />
          ))}

        {activeTab === 'bookings' && (
          <Suspense fallback={<ViewFallback />}>
            <MyBookings
              loadingHistory={loadingHistory}
              historyError={historyError}
              upcomingBookings={upcomingBookings}
              pastBookings={pastBookings}
              onRetry={fetchBookingHistory}
              onPayBooking={(booking) => {
                setCurrentBooking(booking);
                setPaymentFlight(booking.flightDetails || null);
                setSelectedFlight(null);
                setActiveTab('flights');
              }}
              onCancelBooking={async (bookingId) => {
                try {
                  const res = await bookingApi.cancelBooking(bookingId);
                  if (!res.success) {
                    throw new Error(extractErrorMessage(res, 'Failed to cancel booking.'));
                  }
                  await fetchBookingHistory();
                  if (hasSearched) fetchFlights();
                } catch (err) {
                  throw new Error(extractErrorMessage(err, 'Failed to cancel booking.'));
                }
              }}
            />
          </Suspense>
        )}

        {activeTab === 'profile' && (
          <Suspense fallback={<ViewFallback />}>
            <UserProfile
              userProfile={userProfile}
              setUserProfile={setUserProfile}
              loadingProfile={loadingProfile}
              profileError={profileError}
              onRetryProfile={fetchProfile}
            />
          </Suspense>
        )}

        {activeTab === 'admin' && userRole === 'admin' && (
          <Suspense fallback={<ViewFallback />}>
            <AdminConsole
              adminFlights={adminFlights}
              adminError={adminError}
              adminSuccess={adminSuccess}
              updatingFlightId={updatingFlightId}
              setUpdatingFlightId={setUpdatingFlightId}
              selectedStatus={selectedStatus}
              setSelectedStatus={setSelectedStatus}
              handleUpdateStatus={handleUpdateStatus}
            />
          </Suspense>
        )}

        {activeTab === 'reset-password' && (
          <div className="animate-fade-in auth-wrapper">
            <div className="glass-panel auth-card">
              <div style={{ textAlign: 'center', marginBottom: '26px' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Reset Password</h2>
                <p className="auth-subtitle">Enter your new password below.</p>
              </div>

              {resetError && (
                <div className="alert-banner error" role="alert" style={{ marginBottom: '18px' }}>
                  <span>{resetError}</span>
                </div>
              )}
              {resetSuccess && (
                <div className="alert-banner success" role="status" style={{ marginBottom: '18px' }}>
                  <span>{resetSuccess}</span>
                </div>
              )}

              <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="reset-new-pw" className="form-label">New Password</label>
                  <input
                    id="reset-new-pw"
                    type="password"
                    autoComplete="new-password"
                    className="form-input"
                    placeholder="At least 6 characters"
                    value={resetPasswordVal}
                    onChange={(e) => setResetPasswordVal(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="reset-confirm-pw" className="form-label">Confirm New Password</label>
                  <input
                    id="reset-confirm-pw"
                    type="password"
                    autoComplete="new-password"
                    className="form-input"
                    placeholder="Re-enter new password"
                    value={resetConfirmPasswordVal}
                    onChange={(e) => setResetConfirmPasswordVal(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-primary" disabled={resetLoading} style={{ height: '48px' }}>
                  {resetLoading ? 'Updating Password...' : 'Reset Password'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
