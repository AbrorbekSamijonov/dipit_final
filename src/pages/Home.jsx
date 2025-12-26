import { useState, useEffect, useRef } from 'react';
import { collection, query, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import VideoPost from '../components/VideoPost';
import LoadingSpinner from '../components/LoadingSpinner';

const Reels = ({ user }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const isScrollingRef = useRef(false);

  useEffect(() => {
    // Fetch posts and randomize order
    const loadPosts = async () => {
      try {
        const postsRef = collection(db, 'posts');
        const q = query(postsRef, limit(100)); // Get more posts for better randomization
        
        const querySnapshot = await getDocs(q);
        const postsData = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        
        // Shuffle posts randomly (Fisher-Yates shuffle)
        const shuffled = [...postsData];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        
        setPosts(shuffled);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching posts:', error);
        setPosts([]);
        setLoading(false);
      }
    };

    loadPosts();
  }, []);

  // Handle smooth scroll to detect active video
  useEffect(() => {
    const container = containerRef.current;
    if (!container || posts.length === 0) return;

    let scrollTimeout;
    const handleScroll = () => {
      if (!isScrollingRef.current) {
        isScrollingRef.current = true;
      }

      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isScrollingRef.current = false;
      }, 150);

      const containerHeight = container.clientHeight;
      const scrollTop = container.scrollTop;
      const newActiveIndex = Math.round(scrollTop / containerHeight);
      
      if (newActiveIndex !== activeIndex && newActiveIndex >= 0 && newActiveIndex < posts.length) {
        setActiveIndex(newActiveIndex);
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [posts, activeIndex]);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      {/* Video Feed Container */}
      <div
        ref={containerRef}
        className="h-full overflow-y-scroll snap-y snap-mandatory"
        style={{ 
          scrollBehavior: 'smooth',
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        {posts.length === 0 ? (
          <div className="h-screen flex items-center justify-center">
            <div className="text-center px-4">
              <p className="text-gray-400 text-xl mb-2">No videos yet</p>
              <p className="text-gray-500 mb-4">Be the first to post a video!</p>
            </div>
          </div>
        ) : (
          posts.map((post, index) => (
            <div
              key={post.id}
              className="snap-start snap-always"
              style={{ height: '100vh' }}
            >
              <VideoPost
                post={post}
                user={user}
                isActive={index === activeIndex}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Reels;
