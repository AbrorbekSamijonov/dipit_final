import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { uploadToCloudinary } from '../utils/cloudinary';
import LoadingSpinner from '../components/LoadingSpinner';

const CreatePost = ({ user }) => {
  const [productName, setProductName] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [location, setLocation] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [telegramBot, setTelegramBot] = useState('');
  const [price, setPrice] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [hashtagsInput, setHashtagsInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type.startsWith('video/') || file.type.startsWith('image/')) {
        setVideoFile(file);
        setError('');
      } else {
        setError('Please select a video or image file');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!videoFile) {
      setError('Please select a video or image file');
      return;
    }

    if (!productName || !placeName || !location || !price) {
      setError('Please fill in all required fields');
      return;
    }

    if (!phoneNumber && !telegramBot) {
      setError('Please provide at least one contact method (Phone or Telegram)');
      return;
    }

    setUploading(true);

    try {
      // Get user info
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.exists() ? userDoc.data() : {};
      const userName = userData.username || user.displayName || 'User';
      const accountType = userData.accountType || 'customer';
      const isBusinessApproved = userData.isBusinessApproved ?? (accountType !== 'business');

      if (accountType !== 'business' || !isBusinessApproved) {
        setError('Only approved business accounts can create posts.');
        setUploading(false);
        return;
      }
      const userPhoto = userData.profilePhoto || user.photoURL || '';

      // Upload video/image to Cloudinary
      const mediaUrl = await uploadToCloudinary(videoFile, (progress) => {
        setProgress(progress);
      });

      // Build hashtags for search (auto + manual)
      const baseTags = [
        productName,
        placeName,
        location,
        userName,
      ]
        .filter(Boolean)
        .map((tag) => tag.toLowerCase());

      const manualTags = hashtagsInput
        .split(/[\s#,]+/)
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean);

      const hashtags = Array.from(new Set([...baseTags, ...manualTags]));

      // Save post data to Firestore
      await addDoc(collection(db, 'posts'), {
        productName,
        placeName,
        location,
        phoneNumber: phoneNumber || null,
        telegramBot: telegramBot || null,
        price: parseFloat(price) || 0,
        deliveryTime: deliveryTime || null,
        videoUrl: mediaUrl,
        uploaderId: user.uid,
        uploaderName: userName,
        uploaderPhoto: userPhoto,
        uploaderAccountType: accountType,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        savesCount: 0,
        likedBy: [],
        savedBy: [],
        hashtags,
        createdAt: new Date().toISOString(),
      });

      // Reset form and navigate
      setProductName('');
      setPlaceName('');
      setLocation('');
      setPhoneNumber('');
      setTelegramBot('');
      setPrice('');
      setDeliveryTime('');
      setVideoFile(null);
      setHashtagsInput('');
      setProgress(0);
      
      // Small delay to ensure data is saved
      setTimeout(() => {
        setUploading(false);
        navigate('/');
      }, 500);
    } catch (error) {
      console.error('Error creating post:', error);
      setError('Error creating post: ' + error.message);
      setUploading(false);
      setProgress(0);
    }
  };

  if (uploading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <LoadingSpinner />
          <p className="mt-4 text-gray-400">Uploading... {Math.round(progress)}%</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black px-4 py-8 pb-24">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center text-white">Create New Post</h1>

        <div className="bg-gray-900 rounded-2xl p-8 border border-gray-800">
          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Video/Image Upload */}
            <div>
              <label htmlFor="create-media" className="block text-sm font-medium mb-2 text-white">Video or Image *</label>
              <div className="mt-2">
                <input
                  id="create-media"
                  name="media"
                  type="file"
                  accept="video/*,image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-dipit-orange-500 file:text-white hover:file:bg-dipit-orange-600"
                  required
                />
              </div>
              {videoFile && (
                <p className="mt-2 text-sm text-gray-400">
                  Selected: {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            {/* Product Name */}
            <div>
              <label htmlFor="create-product-name" className="block text-sm font-medium mb-2 text-white">Product Name *</label>
              <input
                id="create-product-name"
                name="productName"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., Chocolate Lava Cake"
              />
            </div>

            {/* Place Name */}
            <div>
              <label htmlFor="create-place-name" className="block text-sm font-medium mb-2 text-white">Place Name *</label>
              <input
                id="create-place-name"
                name="placeName"
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., Joe's Pizza"
              />
            </div>

            {/* Location */}
            <div>
              <label htmlFor="create-location" className="block text-sm font-medium mb-2 text-white">Location *</label>
              <input
                id="create-location"
                name="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., 123 Main St, New York, NY 10001"
              />
              <p className="mt-2 text-xs text-gray-400">
                You can also paste a Google Maps link
              </p>
            </div>

            {/* Phone Number */}
            <div>
              <label htmlFor="create-phone" className="block text-sm font-medium mb-2 text-white">Phone Number</label>
              <input
                id="create-phone"
                name="phoneNumber"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., +1 234 567 8900"
              />
              <p className="mt-1 text-xs text-gray-400">At least one contact method required</p>
            </div>

            {/* Telegram Bot */}
            <div>
              <label htmlFor="create-telegram" className="block text-sm font-medium mb-2 text-white">Telegram Bot Link</label>
              <input
                id="create-telegram"
                name="telegramBot"
                type="url"
                value={telegramBot}
                onChange={(e) => setTelegramBot(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., https://t.me/your_bot"
              />
            </div>

            {/* Price */}
            <div>
              <label htmlFor="create-price" className="block text-sm font-medium mb-2 text-white">Price ($) *</label>
              <input
                id="create-price"
                name="price"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                min="0"
                step="0.01"
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., 15.99"
              />
            </div>

            {/* Delivery Time */}
            <div>
              <label htmlFor="create-delivery-time" className="block text-sm font-medium mb-2 text-white">Delivery Time</label>
              <input
                id="create-delivery-time"
                name="deliveryTime"
                type="text"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white"
                placeholder="e.g., 30-45 min"
              />
            </div>

            {/* Hashtags */}
            <div>
              <label htmlFor="create-hashtags" className="block text-sm font-medium mb-2 text-white">
                Hashtags
              </label>
              <textarea
                id="create-hashtags"
                name="hashtags"
                value={hashtagsInput}
                onChange={(e) => setHashtagsInput(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-dipit-orange-500 text-white text-sm"
                placeholder="#pizza #safia #newyork (we will also auto-add tags from your product, place and location)"
              />
              <p className="mt-1 text-xs text-gray-400">
                Use spaces or commas between hashtags. We also automatically add tags based on product, place, location and your profile.
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={uploading}
              className="w-full py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-white"
            >
              Upload Post
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;
