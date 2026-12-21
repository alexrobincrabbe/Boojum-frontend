import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { premiumAPI } from '../../../services/api';
import { isNativeApp } from '../../../config/endpoints';
import './PremiumTab.css';

const PREMIUM_AMOUNTS_PENCE = [499, 799, 999];
const CONTRIBUTION_AMOUNTS_PENCE = [300, 500, 1000, 2000];
const MIN_PREMIUM_PENCE = 499;
const MIN_CONTRIBUTION_PENCE = 100;
const MAX_AMOUNT_PENCE = 10000;

const formatGbp = (pence: number) => `£${(pence / 100).toFixed(2)}`;

const poundsToPence = (value: string): number | null => {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return null;
  }
  const [pounds, fraction = ''] = trimmed.split('.');
  return parseInt(pounds, 10) * 100 + parseInt((fraction + '00').slice(0, 2), 10);
};

const PremiumTab = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const getInitialPremiumStatus = (): boolean => {
    if (user?.is_premium !== undefined) {
      return user.is_premium;
    }
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        if (parsedUser.is_premium !== undefined) {
          return parsedUser.is_premium;
        }
      }
    } catch (e) {
      // Ignore localStorage errors
    }
    return false;
  };
  const [premiumStatus, setPremiumStatus] = useState(getInitialPremiumStatus());
  const [hasStripeSubscription, setHasStripeSubscription] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<{
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    amount_pence?: number | null;
  } | null>(null);
  const [premiumAmountPence, setPremiumAmountPence] = useState(499);
  const [customPremiumAmount, setCustomPremiumAmount] = useState('');
  const [contributionAmountPence, setContributionAmountPence] = useState(500);
  const [customContributionAmount, setCustomContributionAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingPremiumConfirmation, setPendingPremiumConfirmation] = useState(false);

  const persistPremiumFlag = (isPremium: boolean) => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        parsedUser.is_premium = isPremium;
        localStorage.setItem('user', JSON.stringify(parsedUser));
      }
    } catch (e) {
      // Ignore localStorage errors
    }
  };

  const loadPremiumStatus = async () => {
    try {
      const status = await premiumAPI.getPremiumStatus();
      setPremiumStatus(status.is_premium);
      setHasStripeSubscription(Boolean(status.has_stripe_subscription));
      persistPremiumFlag(Boolean(status.is_premium));
      if (status.subscription) {
        setSubscriptionInfo(status.subscription);
        const currentAmount = status.subscription.amount_pence;
        if (typeof currentAmount === 'number' && currentAmount > 0) {
          if (PREMIUM_AMOUNTS_PENCE.includes(currentAmount)) {
            setPremiumAmountPence(currentAmount);
            setCustomPremiumAmount('');
          } else {
            setCustomPremiumAmount((currentAmount / 100).toFixed(2));
          }
        }
      } else {
        setSubscriptionInfo(null);
      }
      return status;
    } catch (error) {
      console.error('Error loading premium status:', error);
      return null;
    }
  };

  useEffect(() => {
    const premiumParam = searchParams.get('premium');
    const contributionParam = searchParams.get('contribution') || searchParams.get('donation');

    if (premiumParam === 'success') {
      setSuccess('Payment received. Confirming your premium membership...');
      setPendingPremiumConfirmation(true);
      searchParams.delete('premium');
      setSearchParams(searchParams, { replace: true });
    } else if (premiumParam === 'cancelled') {
      setError('Subscription checkout was cancelled. No charges were made.');
      searchParams.delete('premium');
      setSearchParams(searchParams, { replace: true });
    }

    if (contributionParam === 'success') {
      setSuccess('Thank you for supporting Boojum Games. This was a one-time payment.');
      searchParams.delete('contribution');
      searchParams.delete('donation');
      setSearchParams(searchParams, { replace: true });
    } else if (contributionParam === 'cancelled') {
      setError('Contribution checkout was cancelled. No charges were made.');
      searchParams.delete('contribution');
      searchParams.delete('donation');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (user?.is_premium !== undefined) {
      setPremiumStatus(user.is_premium);
    }
    loadPremiumStatus();
  }, [user]);

  useEffect(() => {
    if (!pendingPremiumConfirmation) {
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      attempts += 1;
      const status = await loadPremiumStatus();
      if (cancelled) {
        return;
      }
      if (status?.is_premium) {
        setPendingPremiumConfirmation(false);
        setSuccess('Your premium subscription is now active. Thank you for subscribing.');
        return;
      }
      if (attempts >= 8) {
        setPendingPremiumConfirmation(false);
        setSuccess('Payment submitted. Premium access will appear here once Stripe confirms the payment.');
        return;
      }
      window.setTimeout(poll, 1500);
    };

    poll();
    return () => {
      cancelled = true;
    };
  }, [pendingPremiumConfirmation]);

  const selectedPremiumPence = () => {
    if (customPremiumAmount) {
      return poundsToPence(customPremiumAmount);
    }
    return premiumAmountPence;
  };

  const selectedContributionPence = () => {
    if (customContributionAmount) {
      return poundsToPence(customContributionAmount);
    }
    return contributionAmountPence;
  };

  const handleSubscribe = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    const amountPence = selectedPremiumPence();
    if (amountPence === null || amountPence < MIN_PREMIUM_PENCE || amountPence > MAX_AMOUNT_PENCE) {
      setError('Please enter a monthly amount between £4.99 and £100.00.');
      setLoading(false);
      return;
    }

    try {
      const { checkout_url } = await premiumAPI.createSubscriptionCheckout(amountPence);
      window.location.href = checkout_url;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create subscription. Please try again.');
      setLoading(false);
    }
  };

  const handleContribute = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    const amountPence = selectedContributionPence();
    if (amountPence === null || amountPence < MIN_CONTRIBUTION_PENCE || amountPence > MAX_AMOUNT_PENCE) {
      setError('Please enter a one-off amount between £1.00 and £100.00.');
      setLoading(false);
      return;
    }

    try {
      const { checkout_url } = await premiumAPI.createDonationCheckout(amountPence);
      window.location.href = checkout_url;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create contribution. Please try again.');
      setLoading(false);
    }
  };

  const handleChangeAmount = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    const amountPence = selectedPremiumPence();
    if (amountPence === null || amountPence < MIN_PREMIUM_PENCE || amountPence > MAX_AMOUNT_PENCE) {
      setError('Please enter a monthly amount between £4.99 and £100.00.');
      setLoading(false);
      return;
    }
    if (subscriptionInfo?.amount_pence === amountPence) {
      setError('That is already your monthly amount.');
      setLoading(false);
      return;
    }

    try {
      const status = await premiumAPI.updateSubscriptionAmount(amountPence);
      setPremiumStatus(Boolean(status.is_premium));
      setHasStripeSubscription(Boolean(status.has_stripe_subscription));
      persistPremiumFlag(Boolean(status.is_premium));
      if (status.subscription) {
        setSubscriptionInfo(status.subscription);
      }
      setSuccess(`Your monthly amount is now ${formatGbp(amountPence)}. Stripe will charge or credit the difference for the rest of this billing period.`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update the monthly amount. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { portal_url } = await premiumAPI.createCustomerPortal();
      window.location.href = portal_url;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load subscription management. Please try again.');
      setLoading(false);
    }
  };

  const premiumButtonLabel = () => {
    const amountPence = selectedPremiumPence();
    if (loading) {
      return 'Processing...';
    }
    if (amountPence) {
      return `Upgrade to Premium · ${formatGbp(amountPence)}/month`;
    }
    return 'Upgrade to Premium';
  };

  const changeAmountButtonLabel = () => {
    const amountPence = selectedPremiumPence();
    if (loading) {
      return 'Updating...';
    }
    if (amountPence) {
      return `Update monthly amount · ${formatGbp(amountPence)}`;
    }
    return 'Update monthly amount';
  };

  const nativeApp = isNativeApp();

  return (
    <div className="premium-tab">
      <div className="premium-content">
        <h2 className="premium-title">Premium & Support</h2>
        {nativeApp ? (
          <p className="premium-note">
            Premium purchases and contributions are completed on the Boojum website.
            Existing Premium access on your account still works in the Android app.
            Open{' '}
            <a href="https://www.boojumgames.com/dashboard?tab=premium" target="_blank" rel="noopener noreferrer">
              boojumgames.com
            </a>{' '}
            to manage billing.
          </p>
        ) : null}

        <div className="premium-section">
          <h3 className="section-title">Premium Subscription</h3>
          <div className="premium-status">
            <p className="status-label">Current Status:</p>
            <span className={`status-badge ${premiumStatus ? 'premium-active' : 'premium-inactive'}`}>
              {premiumStatus ? 'Premium Active' : 'Not Premium'}
            </span>
          </div>

          {!premiumStatus && (
            <div className="premium-benefits">
              <p className="benefits-title">Premium Benefits:</p>
              <ul className="benefits-list">
                <li>Board archives and expired daily boards</li>
                <li>More saved boards and public doodles</li>
                <li>Custom rooms</li>
                <li>Higher buddy limit</li>
              </ul>
              <p className="premium-note">
                Premium starts at £4.99 per month, including VAT. You can choose to pay more if you want to support the game.
                Paying above the minimum does not unlock additional premium features.
              </p>
              {!nativeApp ? (
              <>
              <div className="donation-amounts">
                {PREMIUM_AMOUNTS_PENCE.map((amount) => (
                  <button
                    key={amount}
                    className={`donation-amount-button ${!customPremiumAmount && premiumAmountPence === amount ? 'selected' : ''}`}
                    onClick={() => {
                      setPremiumAmountPence(amount);
                      setCustomPremiumAmount('');
                    }}
                  >
                    {formatGbp(amount)}
                  </button>
                ))}
              </div>
              <div className="custom-amount">
                <label htmlFor="custom-premium-amount">Custom monthly amount:</label>
                <div className="custom-amount-input">
                  <span className="currency-symbol">£</span>
                  <input
                    id="custom-premium-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="4.99 minimum"
                    value={customPremiumAmount}
                    onChange={(e) => setCustomPremiumAmount(e.target.value)}
                  />
                </div>
              </div>
              <button
                className="premium-button subscribe-button"
                onClick={handleSubscribe}
                disabled={loading}
              >
                {premiumButtonLabel()}
              </button>
              </>
              ) : null}
            </div>
          )}

          {premiumStatus && (
            <div className="premium-active-message">
              <p>Thank you for being a premium member!</p>

              {subscriptionInfo && subscriptionInfo.current_period_end ? (
                <div className="subscription-details">
                  {subscriptionInfo.amount_pence ? (
                    <p className="subscription-info">
                      Your monthly contribution is {formatGbp(subscriptionInfo.amount_pence)}.
                    </p>
                  ) : null}
                  {subscriptionInfo.cancel_at_period_end ? (
                    <p className="subscription-warning">
                      Your subscription will expire on{' '}
                      <strong>{new Date(subscriptionInfo.current_period_end).toLocaleDateString('en-GB', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}</strong>
                    </p>
                  ) : (
                    <p className="subscription-info">
                      Your subscription renews on{' '}
                      <strong>{new Date(subscriptionInfo.current_period_end).toLocaleDateString('en-GB', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}</strong>
                    </p>
                  )}
                </div>
              ) : (
                <div className="subscription-details">
                  <p className="subscription-info">
                    {hasStripeSubscription
                      ? 'Subscription details are being loaded...'
                      : 'This premium membership was granted without a Stripe subscription.'}
                  </p>
                </div>
              )}

              {hasStripeSubscription && !nativeApp && (
                <div className="change-amount">
                  <p className="premium-note">
                    You can change your monthly amount here. Paying above £4.99 does not unlock additional premium features.
                    Stripe will charge or credit the difference for the rest of this billing period.
                  </p>
                  <div className="donation-amounts">
                    {PREMIUM_AMOUNTS_PENCE.map((amount) => (
                      <button
                        key={amount}
                        className={`donation-amount-button ${!customPremiumAmount && premiumAmountPence === amount ? 'selected' : ''}`}
                        onClick={() => {
                          setPremiumAmountPence(amount);
                          setCustomPremiumAmount('');
                        }}
                      >
                        {formatGbp(amount)}
                      </button>
                    ))}
                  </div>
                  <div className="custom-amount">
                    <label htmlFor="change-premium-amount">Custom monthly amount:</label>
                    <div className="custom-amount-input">
                      <span className="currency-symbol">£</span>
                      <input
                        id="change-premium-amount"
                        type="text"
                        inputMode="decimal"
                        placeholder="4.99 minimum"
                        value={customPremiumAmount}
                        onChange={(e) => setCustomPremiumAmount(e.target.value)}
                      />
                    </div>
                  </div>
                  <button
                    className="premium-button subscribe-button"
                    onClick={handleChangeAmount}
                    disabled={loading || selectedPremiumPence() === subscriptionInfo?.amount_pence}
                  >
                    {changeAmountButtonLabel()}
                  </button>
                  <button
                    className="premium-button manage-subscription-button"
                    onClick={handleManageSubscription}
                    disabled={loading}
                  >
                    {loading ? 'Loading...' : 'Manage Subscription'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="premium-section">
          <h3 className="section-title">Support Boojum</h3>
          <p className="donation-description">
            Make a voluntary one-off contribution in appreciation of the game. This is a single payment, not a subscription,
            and it does not grant premium membership.
          </p>

          {!nativeApp ? (
          <div className="donation-options">
            <div className="donation-amounts">
              {CONTRIBUTION_AMOUNTS_PENCE.map((amount) => (
                <button
                  key={amount}
                  className={`donation-amount-button ${!customContributionAmount && contributionAmountPence === amount ? 'selected' : ''}`}
                  onClick={() => {
                    setContributionAmountPence(amount);
                    setCustomContributionAmount('');
                  }}
                >
                  {formatGbp(amount)}
                </button>
              ))}
            </div>

            <div className="custom-amount">
              <label htmlFor="custom-contribution-amount">Custom amount:</label>
              <div className="custom-amount-input">
                <span className="currency-symbol">£</span>
                <input
                  id="custom-contribution-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="1.00 minimum"
                  value={customContributionAmount}
                  onChange={(e) => setCustomContributionAmount(e.target.value)}
                />
              </div>
            </div>

            <button
              className="premium-button donate-button"
              onClick={handleContribute}
              disabled={loading}
            >
              {loading
                ? 'Processing...'
                : `Support Boojum · ${formatGbp(selectedContributionPence() || contributionAmountPence)} once`}
            </button>
          </div>
          ) : null}
        </div>

        {error && (
          <div className="premium-message error-message">
            {error}
          </div>
        )}
        {success && (
          <div className="premium-message success-message">
            {success}
          </div>
        )}
      </div>
    </div>
  );
};

export default PremiumTab;
