import { useNavigate, useLocation } from 'react-router-dom';
import { auth } from '../firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useState, useEffect } from 'react';

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [userPhoto, setUserPhoto] = useState('');

  const isActive = (path) => {
    if (path === '/profile') {
      return location.pathname.startsWith('/profile');
    }
    return location.pathname === path;
  };

  useEffect(() => {
    const fetchUserPhoto = async () => {
      if (auth.currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          if (userDoc.exists()) {
            setUserPhoto(userDoc.data().profilePhoto || auth.currentUser.photoURL || '');
          } else {
            setUserPhoto(auth.currentUser.photoURL || '');
          }
        } catch (error) {
          console.error('Error fetching user photo:', error);
        }
      }
    };
    fetchUserPhoto();
  }, []);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-black border-t border-gray-800">
      <div className="flex items-center justify-around px-2 py-2">
        {/* Search */}
        <button
          onClick={() => navigate('/search')}
          className={`flex flex-col items-center gap-1 transition-colors p-2 ${
            isActive('/search') 
              ? 'text-dipit-orange-500' 
              : 'text-gray-400 hover:text-white'
          }`}
          aria-label="Search"
        >
          <svg 
            className="w-6 h-6" 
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
          <span className="text-xs">Search</span>
        </button>

        {/* Favourite */}
        <button
          onClick={() => navigate('/favourite')}
          className={`flex flex-col items-center gap-1 transition-colors p-2 ${
            isActive('/favourite') 
              ? 'text-dipit-orange-500' 
              : 'text-gray-400 hover:text-white'
          }`}
          aria-label="Favourite"
        >
          <svg 
            className="w-6 h-6" 
            fill={isActive('/favourite') ? 'currentColor' : 'none'}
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
          <span className="text-xs">Favourite</span>
        </button>

        {/* Reels */}
        <button
          onClick={() => navigate('/reels')}
          className={`flex flex-col items-center gap-1 transition-colors p-2 ${
            isActive('/reels') || isActive('/')
              ? 'text-dipit-orange-500' 
              : 'text-gray-400 hover:text-white'
          }`}
          aria-label="Reels"
        >
          <svg 
            className="w-6 h-6" 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M8 5v14l11-7z" />
          </svg>
          <span className="text-xs">Reels</span>
        </button>

        {/* Messages */}
        <button
          onClick={() => navigate('/messages')}
          className={`flex flex-col items-center gap-1 transition-colors p-2 ${
            isActive('/messages') 
              ? 'text-dipit-orange-500' 
              : 'text-gray-400 hover:text-white'
          }`}
          aria-label="Messages"
        >
          <svg 
            className="w-6 h-6" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" 
            />
          </svg>
          <span className="text-xs">Messages</span>
        </button>

        {/* Profile */}
        <button
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center gap-1 transition-colors p-2 ${
            isActive('/profile') 
              ? 'text-dipit-orange-500' 
              : 'text-gray-400 hover:text-white'
          }`}
          aria-label="Profile"
        >
          {userPhoto ? (
            <img 
              src={userPhoto} 
              alt="Profile" 
              className="w-6 h-6 rounded-full object-cover border-2 border-transparent"
              style={{ borderColor: isActive('/profile') ? '#f97316' : 'transparent' }}
            />
          ) : (
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              isActive('/profile') ? 'bg-dipit-orange-500' : 'bg-gray-700'
            }`}>
              <svg 
                className="w-4 h-4 text-white" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" 
                />
              </svg>
            </div>
          )}
          <span className="text-xs">Profile</span>
        </button>
      </div>
    </div>
  );
};

export default Navigation;
