import { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';

const Favourite = ({ user }) => {
  const [savedPosts, setSavedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadSavedPosts();
  }, [user]);

  const loadSavedPosts = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      // Get saved post IDs from user's saved collection
      const savedRef = collection(db, 'users', user.uid, 'saved');
      const savedSnapshot = await getDocs(savedRef);
      const savedPostIds = savedSnapshot.docs.map((doc) => doc.data().postId);

      if (savedPostIds.length === 0) {
        setSavedPosts([]);
        setLoading(false);
        return;
      }

      // Fetch actual post data
      const postsData = [];
      for (const postId of savedPostIds) {
        try {
          const postDoc = await getDoc(doc(db, 'posts', postId));
          if (postDoc.exists()) {
            postsData.push({
              id: postDoc.id,
              ...postDoc.data(),
            });
          }
        } catch (error) {
          console.error(`Error fetching post ${postId}:`, error);
        }
      }

      // Sort by saved date (most recent first)
      const sortedPosts = postsData.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA;
      });

      setSavedPosts(sortedPosts);
    } catch (error) {
      console.error('Error loading saved posts:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-black pb-20">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-black border-b border-gray-800 px-4 py-4">
        <h1 className="text-2xl font-bold text-white">Saved Posts</h1>
      </div>

      {savedPosts.length === 0 ? (
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="text-center px-4">
            <svg
              className="w-16 h-16 text-gray-600 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
            <p className="text-gray-400 text-xl mb-2">No saved posts yet</p>
            <p className="text-gray-500">Save posts you love to view them later</p>
          </div>
        </div>
      ) : (
        <div className="px-1 py-4">
          {/* Instagram-style grid layout */}
          <div className="grid grid-cols-3 gap-1">
            {savedPosts.map((post) => (
              <button
                key={post.id}
                onClick={() => navigate('/reels')}
                className="aspect-square bg-gray-900 rounded overflow-hidden relative group"
              >
                {post.videoUrl ? (
                  <>
                    {post.videoUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                      <img
                        src={post.videoUrl}
                        alt={post.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={post.videoUrl}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    )}
                  </>
                ) : (
                  <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                    <p className="text-gray-400 text-xs">No media</p>
                  </div>
                )}
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="text-center">
                    <svg
                      className="w-6 h-6 text-white mx-auto mb-1"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    <p className="text-white text-xs font-semibold">{post.likesCount || 0}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Favourite;

