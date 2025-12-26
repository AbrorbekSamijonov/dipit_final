import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUserWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const SignUp = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState('customer'); // 'customer' | 'business'
  const [businessName, setBusinessName] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      
      const isBusiness = accountType === 'business';

      // Create user document in Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email,
        username: name,
        profilePhoto: '',
        createdAt: new Date().toISOString(),
        accountType: isBusiness ? 'business' : 'customer',
        isBusinessApproved: !isBusiness, // business requires manual approval
        businessName: isBusiness ? (businessName || name) : null,
        businessLocation: isBusiness ? (businessLocation || '') : null,
      });

      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);

    try {
      const userCredential = await signInWithPopup(auth, googleProvider);
      const user = userCredential.user;
      
      // By default, Google sign up is treated as a customer account
      await setDoc(
        doc(db, 'users', user.uid),
        {
          email: user.email,
          username: user.displayName || 'User',
          profilePhoto: user.photoURL || '',
          createdAt: new Date().toISOString(),
          accountType: 'customer',
          isBusinessApproved: false,
        },
        { merge: true }
      );

      navigate('/');
    } catch (err) {
      console.error('Google signup error:', err);
      // Provide more helpful error messages
      if (err.code === 'auth/popup-blocked') {
        setError('Popup was blocked. Please allow popups for this site and try again.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (err.code === 'auth/internal-error') {
        setError('An internal error occurred. Please check your browser console for CSP errors and try refreshing the page.');
      } else {
        setError(err.message || 'Failed to sign up with Google. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-2 text-white">🍔 DipIt</h1>
          <p className="text-gray-400">Join the food community</p>
        </div>

        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800">
          <h2 className="text-2xl font-bold mb-6 text-center text-white">Sign Up</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleEmailSignUp} className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-sm font-medium mb-2 text-white">Name</label>
              <input
                id="signup-name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="Your name"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-sm font-medium mb-2 text-white">Email</label>
              <input
                id="signup-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="your@email.com"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-sm font-medium mb-2 text-white">Password</label>
              <input
                id="signup-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="••••••••"
              />
            </div>

            {/* Account Type */}
            <div>
              <p className="block text-sm font-medium mb-2 text-white">Account Type</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAccountType('customer')}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                    accountType === 'customer'
                      ? 'bg-dipit-orange-500 border-dipit-orange-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-300'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('business')}
                  className={`flex-1 px-4 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                    accountType === 'business'
                      ? 'bg-dipit-orange-500 border-dipit-orange-500 text-white'
                      : 'bg-gray-800 border-gray-700 text-gray-300'
                  }`}
                >
                  Business
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                Business accounts can post products and see orders. We will review and approve your business before it becomes active.
              </p>
            </div>

            {/* Business Details */}
            {accountType === 'business' && (
              <>
                <div>
                  <label htmlFor="signup-business-name" className="block text-sm font-medium mb-2 text-white">
                    Business Name
                  </label>
                  <input
                    id="signup-business-name"
                    name="businessName"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required={accountType === 'business'}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                    placeholder="e.g., Safia Gelato"
                  />
                </div>
                <div>
                  <label htmlFor="signup-business-location" className="block text-sm font-medium mb-2 text-white">
                    Business Location
                  </label>
                  <input
                    id="signup-business-location"
                    name="businessLocation"
                    type="text"
                    value={businessLocation}
                    onChange={(e) => setBusinessLocation(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                    placeholder="City, Country or address"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-white"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-700"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-900 text-gray-400">OR</span>
            </div>
          </div>

          <button
            onClick={handleGoogleSignUp}
            disabled={loading}
            className="w-full py-3 bg-white hover:bg-gray-100 text-gray-900 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="mt-6 text-center text-gray-400">
            Already have an account?{' '}
            <Link to="/login" className="text-dipit-orange-500 hover:text-dipit-orange-400 font-semibold">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
