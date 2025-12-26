import { useState, useEffect } from 'react';
import { collection, query, getDocs, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';

const Search = ({ user }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestedPosts, setSuggestedPosts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Load suggested posts when component mounts
    loadSuggestedPosts();
  }, []);

  const loadSuggestedPosts = async () => {
    try {
      const postsRef = collection(db, 'posts');
      const q = query(postsRef, orderBy('likesCount', 'desc'), limit(20));
      const querySnapshot = await getDocs(q);
      const postsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      // Shuffle for randomness
      const shuffled = postsData.sort(() => 0.5 - Math.random());
      setSuggestedPosts(shuffled.slice(0, 12));
    } catch (error) {
      console.error('Error loading suggested posts:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setPosts([]);
      setUsers([]);
      return;
    }

    setLoading(true);
    try {
      const queryLower = searchQuery.toLowerCase();

      // Search posts by product name, place name, location, uploader and hashtags
      const postsRef = collection(db, 'posts');
      const postsQuery = query(postsRef, limit(50));
      const postsSnapshot = await getDocs(postsQuery);
      const allPosts = postsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const filteredPosts = allPosts.filter((post) => {
        const product = post.productName?.toLowerCase() || '';
        const place = post.placeName?.toLowerCase() || '';
        const location = post.location?.toLowerCase() || '';
        const uploader = post.uploaderName?.toLowerCase() || '';
        const hashtags = (post.hashtags || []).map((t) => (t || '').toLowerCase());

        return (
          product.includes(queryLower) ||
          place.includes(queryLower) ||
          location.includes(queryLower) ||
          uploader.includes(queryLower) ||
          hashtags.some((tag) => tag.includes(queryLower))
        );
      });

      setPosts(filteredPosts);

      // Search users by username, email, or business name
      const usersRef = collection(db, 'users');
      const usersQuery = query(usersRef, limit(50));
      const usersSnapshot = await getDocs(usersQuery);
      const allUsers = usersSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      const filteredUsers = allUsers.filter((u) => {
        const username = u.username?.toLowerCase() || '';
        const email = u.email?.toLowerCase() || '';
        const businessName = u.businessName?.toLowerCase() || '';
        return (
          username.includes(queryLower) ||
          email.includes(queryLower) ||
          businessName.includes(queryLower)
        );
      });

      setUsers(filteredUsers);
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch();
    }, 300); // Debounce search

    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-black pb-20">
      {/* Search Header */}
      <div className="sticky top-0 z-40 bg-black border-b border-gray-800 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search accounts, places, products..."
              className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-dipit-orange-500"
            />
          </div>
        </div>
      </div>

      <div className="px-4 py-6">
        {loading ? (
          <LoadingSpinner />
        ) : searchQuery.trim() ? (
          <>
            {/* Search Results */}
            {users.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-white mb-4">Accounts</h2>
                <div className="space-y-3">
                  {users.map((userResult) => (
                    <button
                      key={userResult.id}
                      onClick={() => navigate(`/profile/${userResult.id}`)}
                      className="w-full flex items-center gap-3 p-3 bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors"
                    >
                      {userResult.profilePhoto ? (
                        <img
                          src={userResult.profilePhoto}
                          alt={userResult.username}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                          {userResult.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="text-white font-semibold">{userResult.username || 'User'}</p>
                        <p className="text-gray-400 text-sm">{userResult.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {posts.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-white mb-4">Posts</h2>
                <div className="grid grid-cols-3 gap-1">
                  {posts.map((post) => (
                    <button
                      key={post.id}
                      onClick={() => navigate('/reels')}
                      className="aspect-[9/16] bg-gray-900 rounded overflow-hidden relative group"
                    >
                      {post.videoUrl ? (
                        <video
                          src={post.videoUrl}
                          className="w-full h-full object-cover"
                          muted
                          playsInline
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                          <p className="text-gray-400 text-xs">No media</p>
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-xs font-semibold truncate">{post.productName}</p>
                        <p className="text-dipit-orange-400 text-xs">${post.price?.toFixed(2)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {users.length === 0 && posts.length === 0 && (
              <div className="text-center py-16">
                <p className="text-gray-400 text-xl">No results found</p>
                <p className="text-gray-500 mt-2">Try a different search term</p>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Suggested Posts */}
            <h2 className="text-xl font-bold text-white mb-4">Suggested for You</h2>
            {suggestedPosts.length > 0 ? (
              <div className="grid grid-cols-3 gap-1">
                {suggestedPosts.map((post) => (
                  <button
                    key={post.id}
                    onClick={() => navigate('/reels')}
                    className="aspect-[9/16] bg-gray-900 rounded overflow-hidden relative group"
                  >
                    {post.videoUrl ? (
                      <video
                        src={post.videoUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                        <p className="text-gray-400 text-xs">No media</p>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-white text-xs font-semibold truncate">{post.productName}</p>
                      <p className="text-dipit-orange-400 text-xs">${post.price?.toFixed(2)}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <p className="text-gray-400">No suggestions available</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Search;

