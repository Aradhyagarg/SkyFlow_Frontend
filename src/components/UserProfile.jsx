import React, { useState, useEffect } from 'react';
import { User, Phone, Globe, ShieldCheck, Mail, Calendar, Save, AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';
import { authApi, extractErrorMessage } from '../services/api';

function UserProfile({ userProfile, setUserProfile, loadingProfile, profileError, onRetryProfile }) {
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(userProfile?.phoneNumber || '');
  const [passportNumber, setPassportNumber] = useState(userProfile?.passportNumber || '');
  const [nationality, setNationality] = useState(userProfile?.nationality || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Keep form synced whenever userProfile loads asynchronously
  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName || '');
      setPhoneNumber(userProfile.phoneNumber || '');
      setPassportNumber(userProfile.passportNumber || '');
      setNationality(userProfile.nationality || '');
    }
  }, [userProfile]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        passportNumber: passportNumber.trim(),
        nationality: nationality.trim(),
      });
      if (res.success) {
        setUserProfile(res.data);
        setSuccess('Profile updated successfully! Auto-fill is ready for your next checkout.');
      } else {
        setError(extractErrorMessage(res, 'Failed to update profile.'));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to reach Auth Service. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loadingProfile && !userProfile) {
    return (
      <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div className="glass-panel skeleton-card">
          <div className="skeleton" style={{ height: '16px', width: '120px' }} />
          <div className="skeleton" style={{ height: '54px', width: '80%' }} />
          <div className="skeleton" style={{ height: '16px', width: '90%' }} />
          <div className="skeleton" style={{ height: '16px', width: '70%' }} />
          <div className="skeleton" style={{ height: '64px', width: '100%' }} />
        </div>
        <div className="glass-panel skeleton-card">
          <div className="skeleton" style={{ height: '24px', width: '200px' }} />
          <div className="skeleton" style={{ height: '48px', width: '100%' }} />
          <div className="skeleton" style={{ height: '48px', width: '100%' }} />
          <div className="skeleton" style={{ height: '48px', width: '100%' }} />
          <div className="skeleton" style={{ height: '48px', width: '100%' }} />
        </div>
      </div>
    );
  }

  if (profileError && !userProfile) {
    return (
      <div className="glass-panel animate-fade-in" style={{ padding: '36px', textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
        <AlertTriangle size={34} color="var(--color-accent)" style={{ marginBottom: '12px' }} />
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '6px' }}>Unable to Load Profile</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>{profileError}</p>
        {onRetryProfile && (
          <button
            type="button"
            onClick={onRetryProfile}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <RefreshCw size={16} />
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
      {/* Left Column: Account Details Info Card */}
      <div className="glass-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Account Status
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px' }}>
            <div
              style={{
                background: userProfile?.isVerified ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                padding: '12px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: userProfile?.isVerified ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
              }}
            >
              <ShieldCheck size={26} color={userProfile?.isVerified ? '#34d399' : '#fbbf24'} aria-hidden="true" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                {userProfile?.isVerified ? 'Verified Profile' : 'Verification Pending'}
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {userProfile?.isVerified ? 'Email verified & active' : 'Please check your inbox for the verification link'}
              </p>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', flexWrap: 'wrap' }}>
            <Mail size={16} color="var(--color-secondary)" aria-hidden="true" />
            <span style={{ color: 'var(--text-muted)' }}>Email:</span>
            <span style={{ fontWeight: 600, wordBreak: 'break-all' }}>{userProfile?.email || '—'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
            <Calendar size={16} color="var(--color-primary)" aria-hidden="true" />
            <span style={{ color: 'var(--text-muted)' }}>Member Since:</span>
            <span style={{ fontWeight: 600 }}>{formatDate(userProfile?.createdAt)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
            <User size={16} color="var(--color-secondary)" aria-hidden="true" />
            <span style={{ color: 'var(--text-muted)' }}>Account Tier:</span>
            <span style={{ fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-secondary)' }}>
              {userProfile?.role || 'customer'}
            </span>
          </div>
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, rgba(138, 92, 246, 0.06), rgba(6, 182, 212, 0.06))',
            border: '1px dashed rgba(255, 255, 255, 0.14)',
            borderRadius: '12px',
            padding: '16px',
            fontSize: '0.84rem',
            color: 'var(--text-muted)',
            lineHeight: 1.55,
          }}
        >
          <span aria-hidden="true">💡 </span>
          <strong style={{ color: '#e5e7eb' }}>Why save your profile?</strong>{' '}
          Keeping your travel profile updated automatically pre-fills your name, nationality, and passport details on future checkouts, saving time when booking flights.
        </div>
      </div>

      {/* Right Column: Edit Profile Details Form */}
      <div className="glass-panel" style={{ padding: '28px' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '22px' }}>
          Edit Travel Profile Details
        </h3>

        {error && (
          <div className="alert-banner error" role="alert" style={{ marginBottom: '18px' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert-banner success" role="status" style={{ marginBottom: '18px' }}>
            <ShieldCheck size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="profile-fullname" className="form-label">Full Name (as in Passport)</label>
            <div style={{ position: 'relative' }}>
              <User size={18} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                id="profile-fullname"
                name="fullName"
                type="text"
                autoComplete="name"
                className="form-input"
                placeholder="Enter full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={{ paddingLeft: '44px' }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="profile-phone" className="form-label">Mobile Number</label>
            <div style={{ position: 'relative' }}>
              <Phone size={18} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                id="profile-phone"
                name="phoneNumber"
                type="tel"
                autoComplete="tel"
                className="form-input"
                placeholder="e.g. +91 98765 43210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                style={{ paddingLeft: '44px' }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="profile-passport" className="form-label">Passport / National ID Number</label>
            <div style={{ position: 'relative' }}>
              <ShieldCheck size={18} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                id="profile-passport"
                name="passportNumber"
                type="text"
                className="form-input"
                placeholder="Enter document ID number"
                value={passportNumber}
                onChange={(e) => setPassportNumber(e.target.value)}
                style={{ paddingLeft: '44px' }}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="profile-nationality" className="form-label">Nationality</label>
            <div style={{ position: 'relative' }}>
              <Globe size={18} aria-hidden="true" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                id="profile-nationality"
                name="nationality"
                type="text"
                autoComplete="country-name"
                className="form-input"
                placeholder="e.g. Indian"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                style={{ paddingLeft: '44px' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{
              height: '48px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '6px',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save size={18} aria-hidden="true" />
                Save Profile Details
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default UserProfile;
