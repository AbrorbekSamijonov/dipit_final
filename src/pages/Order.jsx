import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import LoadingSpinner from '../components/LoadingSpinner';

const Order = ({ user }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { postId } = useParams();
  const post = location.state?.post;
  const [postData, setPostData] = useState(post);
  const [orderData, setOrderData] = useState({
    name: '',
    phone: '',
    address: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!post);

  // Fetch post if not provided
  useEffect(() => {
    const fetchPost = async () => {
      if (!post && postId) {
        try {
          const postDoc = await getDoc(doc(db, 'posts', postId));
          if (postDoc.exists()) {
            setPostData({ id: postDoc.id, ...postDoc.data() });
          }
        } catch (error) {
          console.error('Error fetching post:', error);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchPost();
  }, [post, postId]);

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!postData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <p className="text-gray-400 mb-4">Post not found</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white font-semibold rounded-lg"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!orderData.name || !orderData.phone || !orderData.address) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);

    try {
      await addDoc(collection(db, 'orders'), {
        postId: postData.id,
        userId: user.uid,
        productName: postData.productName,
        placeName: postData.placeName,
        price: postData.price,
        customerName: orderData.name,
        customerPhone: orderData.phone,
        deliveryAddress: orderData.address,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      navigate('/profile?orderSuccess=true');
    } catch (error) {
      setError('Error placing order: ' + error.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black pb-24">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="mb-4 text-dipit-orange-400 hover:text-dipit-orange-500 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <h1 className="text-3xl font-bold text-white mb-2">Place Your Order</h1>
          <p className="text-gray-400">Complete your order details below</p>
        </div>

        {/* Order Summary */}
        <div className="bg-gray-900 rounded-2xl p-6 mb-6 border border-gray-800">
          <h2 className="text-xl font-bold text-white mb-4">Order Summary</h2>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Product:</span>
              <span className="text-white font-semibold">{postData.productName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Place:</span>
              <span className="text-white">{postData.placeName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Price:</span>
              <span className="text-white">${postData.price?.toFixed(2) || 'N/A'}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-700">
              <span className="text-gray-400">Total:</span>
              <span className="text-dipit-orange-500 text-xl font-bold">
                ${postData.price?.toFixed(2) || '0.00'}
              </span>
            </div>
          </div>
        </div>

        {/* Order Form */}
        <div className="bg-gray-900 rounded-2xl p-6 border border-gray-800">
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
            <div>
              <label htmlFor="order-name" className="block text-sm font-medium mb-2 text-white">Your Name *</label>
              <input
                id="order-name"
                name="name"
                type="text"
                value={orderData.name}
                onChange={(e) => setOrderData({ ...orderData, name: e.target.value })}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="John Doe"
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="order-phone" className="block text-sm font-medium mb-2 text-white">Phone Number *</label>
              <input
                id="order-phone"
                name="phone"
                type="tel"
                value={orderData.phone}
                onChange={(e) => setOrderData({ ...orderData, phone: e.target.value })}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="+1 234 567 8900"
              />
            </div>

            {/* Delivery Address */}
            <div>
              <label htmlFor="order-address" className="block text-sm font-medium mb-2 text-white">Delivery Address *</label>
              <textarea
                id="order-address"
                name="address"
                value={orderData.address}
                onChange={(e) => setOrderData({ ...orderData, address: e.target.value })}
                required
                rows={3}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white resize-none"
                placeholder="123 Main St, City, State, ZIP"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white font-bold text-lg rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              style={{ boxShadow: '0 4px 20px rgba(249, 115, 22, 0.4)' }}
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  Placing Order...
                </span>
              ) : (
                `Place Order - $${postData.price?.toFixed(2) || '0.00'}`
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Order;
