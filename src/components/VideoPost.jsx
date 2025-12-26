import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, arrayUnion, arrayRemove, getDoc, collection, query, orderBy, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const VideoPost = ({ post, user, isActive }) => {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [sharesCount, setSharesCount] = useState(post.sharesCount || 0);
  const [savesCount, setSavesCount] = useState(post.savesCount || 0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showPlayButton, setShowPlayButton] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [isConfirmingOrder, setIsConfirmingOrder] = useState(false);
  const videoRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user has liked/saved this post
    const checkInteractionStatus = async () => {
      if (user && post.id) {
        const postDoc = await getDoc(doc(db, 'posts', post.id));
        if (postDoc.exists()) {
          const data = postDoc.data();
          setIsLiked((data.likedBy || []).includes(user.uid));
          setIsSaved((data.savedBy || []).includes(user.uid));
          setLikesCount(data.likesCount || 0);
          setCommentsCount(data.commentsCount || 0);
          setSharesCount(data.sharesCount || 0);
          setSavesCount(data.savesCount || 0);
        }
      }
    };
    checkInteractionStatus();
  }, [user, post.id]);

  // Check if media is an image
  const isImage = post.videoUrl && post.videoUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i);

  // Autoplay logic: when this post becomes active, start playing automatically (muted),
  // and pause when it's no longer active.
  useEffect(() => {
    if (!videoRef.current || !post.videoUrl || isImage) return;

    if (isActive) {
      // Try to autoplay (muted for browser policies).
      // Only mark as playing if the play() promise actually resolves.
      videoRef.current.muted = true;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch((error) => {
            console.log('Autoplay prevented:', error);
            setIsPlaying(false);
          });
      } else {
        setIsPlaying(true);
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isActive, post.videoUrl, isImage]);

  useEffect(() => {
    if (showComments && post.id) {
      loadComments();
    }
  }, [showComments, post.id]);

  const loadComments = async () => {
    setLoadingComments(true);
    try {
      const commentsRef = collection(db, 'posts', post.id, 'comments');
      const q = query(commentsRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const commentsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setComments(commentsData);
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const handlePlayPause = () => {
    if (videoRef.current && !isImage) {
      // Show play/pause button briefly after tap
      setShowPlayButton(true);
      setTimeout(() => setShowPlayButton(false), 1500);

      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsPlaying(true);
            })
            .catch((error) => {
              console.log('Play failed:', error);
            });
        }
      }
    }
  };

  const handleLike = async () => {
    if (!user || !post.id) return;

    const postRef = doc(db, 'posts', post.id);
    const newLikedState = !isLiked;

    try {
      if (newLikedState) {
        await updateDoc(postRef, {
          likedBy: arrayUnion(user.uid),
          likesCount: likesCount + 1,
        });
        setLikesCount(likesCount + 1);
      } else {
        await updateDoc(postRef, {
          likedBy: arrayRemove(user.uid),
          likesCount: Math.max(0, likesCount - 1),
        });
        setLikesCount(Math.max(0, likesCount - 1));
      }
      setIsLiked(newLikedState);
    } catch (error) {
      console.error('Error updating like:', error);
    }
  };

  const handleSave = async () => {
    if (!user || !post.id) return;

    const postRef = doc(db, 'posts', post.id);
    const userSavedRef = collection(db, 'users', user.uid, 'saved');
    const newSavedState = !isSaved;

    try {
      if (newSavedState) {
        await updateDoc(postRef, {
          savedBy: arrayUnion(user.uid),
          savesCount: savesCount + 1,
        });
        await addDoc(userSavedRef, {
          postId: post.id,
          savedAt: new Date().toISOString(),
        });
        setSavesCount(savesCount + 1);
      } else {
        await updateDoc(postRef, {
          savedBy: arrayRemove(user.uid),
          savesCount: Math.max(0, savesCount - 1),
        });
        // Remove from saved collection
        const savedQuery = query(userSavedRef, orderBy('savedAt', 'desc'));
        const savedSnapshot = await getDocs(savedQuery);
        savedSnapshot.docs.forEach(async (doc) => {
          if (doc.data().postId === post.id) {
            await doc.ref.delete();
          }
        });
        setSavesCount(Math.max(0, savesCount - 1));
      }
      setIsSaved(newSavedState);
    } catch (error) {
      console.error('Error updating save:', error);
    }
  };

  const loadContacts = async () => {
    if (!user) return;

    try {
      // Get all conversations where user is a participant
      const conversationsRef = collection(db, 'conversations');
      const conversationsQuery = query(conversationsRef);
      const conversationsSnapshot = await getDocs(conversationsQuery);
      
      const contactIds = new Set();
      conversationsSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.participants && data.participants.includes(user.uid)) {
          data.participants.forEach((id) => {
            if (id !== user.uid) contactIds.add(id);
          });
        }
      });

      // Fetch user data for contacts
      const contactsData = await Promise.all(
        Array.from(contactIds).map(async (userId) => {
          try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (userDoc.exists()) {
              return { id: userDoc.id, ...userDoc.data() };
            }
          } catch (error) {
            console.error('Error fetching contact:', error);
          }
          return null;
        })
      );

      setContacts(contactsData.filter(Boolean));
    } catch (error) {
      console.error('Error loading contacts:', error);
      setContacts([]);
    }
  };

  const handleShare = async () => {
    if (!user || !post.id) return;
    
    // Load contacts and show share modal
    await loadContacts();
    setShowShareModal(true);
  };

  const shareToContact = async (contactId) => {
    if (!user || !post.id) return;

    try {
      // Find or create conversation
      const conversationsRef = collection(db, 'conversations');
      const conversationsQuery = query(conversationsRef);
      const conversationsSnapshot = await getDocs(conversationsQuery);
      
      let conversationId = null;
      conversationsSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.participants && data.participants.includes(user.uid) && data.participants.includes(contactId)) {
          conversationId = doc.id;
        }
      });

      if (!conversationId) {
        // Create new conversation
        const newConversation = await addDoc(conversationsRef, {
          participants: [user.uid, contactId],
          lastMessage: `Shared: ${post.productName}`,
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        });
        conversationId = newConversation.id;
      }

      // Add message with post
      const messagesRef = collection(db, 'conversations', conversationId, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        type: 'post',
        postId: post.id,
        postData: {
          productName: post.productName,
          placeName: post.placeName,
          price: post.price,
          videoUrl: post.videoUrl,
        },
        text: `Check out ${post.productName || 'this food'} at ${post.placeName || 'this place'}!`,
        createdAt: new Date().toISOString(),
      });

      // Update conversation
      await updateDoc(doc(db, 'conversations', conversationId), {
        lastMessage: `Shared: ${post.productName}`,
        lastMessageAt: new Date().toISOString(),
      });

      // Update share count
      const postRef = doc(db, 'posts', post.id);
      await updateDoc(postRef, {
        sharesCount: sharesCount + 1,
      });
      setSharesCount(sharesCount + 1);

      setShowShareModal(false);
      navigate('/messages');
    } catch (error) {
      console.error('Error sharing to contact:', error);
    }
  };

  const handleOrder = () => {
    if (!post.phoneNumber && !post.telegramBot) {
      alert('Contact information not available for this post');
      return;
    }
    setShowOrderModal(true);
  };

  const handleCall = () => {
    if (post.phoneNumber) {
      window.location.href = `tel:${post.phoneNumber}`;
      // Show confirmation after a delay
      setTimeout(() => {
        setShowOrderModal(false);
        setOrderConfirmed(true);
      }, 1000);
    }
  };

  const handleTelegram = () => {
    if (post.telegramBot) {
      window.open(post.telegramBot, '_blank');
      // Show confirmation after a delay
      setTimeout(() => {
        setShowOrderModal(false);
        setOrderConfirmed(true);
      }, 1000);
    }
  };

  const confirmOrder = async () => {
    if (!user || !post.id) {
      alert('You need to be logged in to confirm an order.');
      return;
    }

    setIsConfirmingOrder(true);

    try {
      // Add to orders collection
      const ordersRef = collection(db, 'orders');
      await addDoc(ordersRef, {
        userId: user.uid,
        sellerId: post.uploaderId || null,
        postId: post.id,
        productName: post.productName,
        placeName: post.placeName,
        price: post.price,
        phoneNumber: post.phoneNumber,
        telegramBot: post.telegramBot,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      setOrderConfirmed(false);
      alert('Order added to your profile! You can see it in your Orders tab.');
    } catch (error) {
      console.error('Error confirming order:', error);
      alert('Could not add order. Please try again.');
    } finally {
      setIsConfirmingOrder(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user || !post.id || !commentText.trim()) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.exists() ? userDoc.data() : {};
      const userName = userData.username || user.displayName || user.email?.split('@')[0] || 'User';
      
      if (!userName || userName === 'undefined') {
        throw new Error('Username is required');
      }
      
      const commentsRef = collection(db, 'posts', post.id, 'comments');
      await addDoc(commentsRef, {
        userId: user.uid,
        userName: userName,
        text: commentText.trim(),
        createdAt: new Date().toISOString(),
      });

      const postRef = doc(db, 'posts', post.id);
      await updateDoc(postRef, {
        commentsCount: commentsCount + 1,
      });
      setCommentsCount(commentsCount + 1);
      setCommentText('');
      loadComments();
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Failed to add comment. Please try again.');
    }
  };

  const handleProfileClick = () => {
    navigate(`/profile/${post.uploaderId}`);
  };

  const getGoogleMapsUrl = (address) => {
    if (!address) {
      return 'https://www.google.com/maps';
    }
    if (address.includes('maps.google.com') || address.includes('goo.gl/maps')) {
      return address;
    }
    const encodedAddress = encodeURIComponent(address);
    return `https://www.google.com/maps/search/?query=${encodedAddress}`;
  };

  return (
    <div className="relative w-full h-screen flex items-center justify-center bg-black snap-start">
      {/* Video or Image */}
      {post.videoUrl ? (
        isImage ? (
          <img
            src={post.videoUrl}
            alt={post.productName || 'Food post'}
            className="w-full h-full object-cover"
            onError={() => setMediaError(true)}
          />
        ) : (
          <video
            ref={videoRef}
            src={post.videoUrl}
            className="w-full h-full object-cover"
            loop
            muted={!isPlaying}
            playsInline
            crossOrigin="anonymous"
            onError={(e) => {
              console.error('Video error:', e);
              setMediaError(true);
            }}
            onLoadedData={() => {
              if (isActive && isPlaying) {
                const playPromise = videoRef.current?.play();
                if (playPromise !== undefined) {
                  playPromise.catch(() => {
                    // Autoplay prevented
                  });
                }
              }
            }}
          />
        )
      ) : (
        <div className="w-full h-full bg-gray-900 flex items-center justify-center">
          <p className="text-gray-400">No media available</p>
        </div>
      )}
      
      {mediaError && (
        <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-400 mb-2">Failed to load media</p>
            <button
              onClick={() => setMediaError(false)}
              className="text-dipit-orange-400 hover:text-dipit-orange-300"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Play/Pause Button Overlay - Only for videos */}
      {!isImage && post.videoUrl && (
        <button
          onClick={handlePlayPause}
          className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/10 transition-colors z-10"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          <div className={`w-20 h-20 bg-black/60 rounded-full flex items-center justify-center transition-opacity duration-300 ${
            (!isPlaying || showPlayButton) ? 'opacity-100' : 'opacity-0'
          }`}>
            {!isPlaying ? (
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : showPlayButton ? (
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
            ) : null}
          </div>
        </button>
      )}

      {/* Left Bottom Info Overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-6 pb-24 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
        {/* Product Name - MOST VISIBLE */}
        <h2 className="text-4xl font-bold mb-3 text-white drop-shadow-2xl">
          {post.productName || 'Food Item'}
        </h2>

        {/* Restaurant Name */}
        <div className="mb-2">
          <p className="text-xl font-semibold text-white mb-1">{post.placeName || 'Unknown Place'}</p>
        </div>

        {/* Location */}
        {post.location && (
          <div className="mb-2">
            <a
              href={getGoogleMapsUrl(post.location)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-dipit-orange-400 hover:text-dipit-orange-300 flex items-center gap-2 text-base font-medium"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {post.location}
            </a>
          </div>
        )}

        {/* Phone Number */}
        {post.phoneNumber && (
          <div className="mb-2">
            <a
              href={`tel:${post.phoneNumber}`}
              className="text-dipit-orange-400 hover:text-dipit-orange-300 flex items-center gap-2 text-base font-medium"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              {post.phoneNumber}
            </a>
          </div>
        )}

        {/* Price - BIG AND VISIBLE */}
        <p className="text-3xl font-bold text-dipit-orange-500 mb-2">
          ${post.price?.toFixed(2) || 'N/A'}
        </p>

        {/* Delivery Time */}
        {post.deliveryTime && (
          <p className="text-sm text-gray-300 mb-3">
            🚚 Delivery: {post.deliveryTime}
          </p>
        )}

        {/* Uploader Info - Clickable */}
        <button
          onClick={handleProfileClick}
          className="flex items-center gap-2 mt-2 hover:opacity-80 transition-opacity"
        >
          {post.uploaderPhoto ? (
            <img
              src={post.uploaderPhoto}
              alt={post.uploaderName}
              className="w-8 h-8 rounded-full"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
              {post.uploaderName?.charAt(0).toUpperCase() || 'U'}
            </div>
          )}
          <span className="text-white font-medium">{post.uploaderName}</span>
        </button>
      </div>

      {/* Order Button - Positioned to not interfere */}
      {(post.phoneNumber || post.telegramBot) && (
        <button
          onClick={handleOrder}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 px-4 py-2 bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white font-bold rounded-full shadow-2xl transition-all z-10"
          style={{ boxShadow: '0 4px 20px rgba(249, 115, 22, 0.6)' }}
        >
          Order Now
        </button>
      )}

      {/* Right Side Action Buttons */}
      <div className="absolute right-4 bottom-32 flex flex-col items-center gap-4 z-10">
        {/* Like Button */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={handleLike}
            className={`p-3 rounded-full transition-all ${
              isLiked
                ? 'bg-dipit-orange-500 text-white'
                : 'bg-black/60 backdrop-blur-sm text-white hover:bg-black/80'
            }`}
            aria-label="Like"
          >
            <svg
              className="w-7 h-7"
              fill={isLiked ? 'currentColor' : 'none'}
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
          </button>
          <span className="text-white font-bold text-sm drop-shadow-lg">{likesCount}</span>
        </div>

        {/* Comment Button */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={() => setShowComments(!showComments)}
            className="p-3 rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 transition-all"
            aria-label="Comment"
          >
            <svg
              className="w-7 h-7"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </button>
          <span className="text-white font-bold text-sm drop-shadow-lg">{commentsCount}</span>
        </div>

        {/* Share Button */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={handleShare}
            className="p-3 rounded-full bg-black/60 backdrop-blur-sm text-white hover:bg-black/80 transition-all"
            aria-label="Share"
          >
            <svg
              className="w-7 h-7"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
          </button>
          <span className="text-white font-bold text-sm drop-shadow-lg">{sharesCount}</span>
        </div>

        {/* Save Button */}
        <div className="flex flex-col items-center gap-1">
          <button
            onClick={handleSave}
            className={`p-3 rounded-full transition-all ${
              isSaved
                ? 'bg-dipit-orange-500 text-white'
                : 'bg-black/60 backdrop-blur-sm text-white hover:bg-black/80'
            }`}
            aria-label="Save"
          >
            <svg
              className="w-7 h-7"
              fill={isSaved ? 'currentColor' : 'none'}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
              />
            </svg>
          </button>
          <span className="text-white font-bold text-sm drop-shadow-lg">{savesCount}</span>
        </div>
      </div>

      {/* Comments Modal - Instagram Style (60% height from bottom) */}
      {showComments && (
        <>
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 z-20"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments(false);
            }}
          />
          {/* Comments Panel */}
          <div className="absolute bottom-0 left-0 right-0 h-[60vh] bg-black rounded-t-3xl z-30 flex flex-col shadow-2xl border-t border-gray-800 mb-24">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h3 className="text-xl font-bold text-white">Comments ({commentsCount})</h3>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowComments(false);
                }}
                className="text-gray-400 hover:text-white transition-colors p-2"
                aria-label="Close comments"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingComments ? (
                <div className="flex justify-center items-center h-32">
                  <div className="w-8 h-8 border-4 border-dipit-orange-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : comments.length === 0 ? (
                <p className="text-center text-gray-400 py-8">No comments yet. Be the first to comment!</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="bg-gray-900 rounded-lg p-3">
                    <p className="font-semibold text-white mb-1">@{comment.userName || 'User'}</p>
                    <p className="text-gray-300">{comment.text}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleComment} className="p-4 pb-6 border-t border-gray-800 bg-black">
                <div className="flex gap-2">
                  <label htmlFor={`comment-input-${post.id}`} className="sr-only">Add a comment</label>
                  <input
                    id={`comment-input-${post.id}`}
                    name="comment"
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-dipit-orange-500"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="px-6 py-2 bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Post
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}

      {/* Order Modal */}
      {showOrderModal && (
        <>
          <div 
            className="absolute inset-0 bg-black/70 z-40"
            onClick={() => setShowOrderModal(false)}
          />
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 rounded-2xl p-6 z-50 w-80 max-w-[90vw]">
            <h3 className="text-xl font-bold text-white mb-4 text-center">Contact Restaurant</h3>
            <div className="space-y-3">
              {post.phoneNumber && (
                <button
                  onClick={handleCall}
                  className="w-full py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  Call {post.phoneNumber}
                </button>
              )}
              {post.telegramBot && (
                <button
                  onClick={handleTelegram}
                  className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161c-.166 1.618-1.16 5.536-1.633 7.35-.201.794-.597 1.059-.981 1.085-.825.056-1.449-.545-2.248-1.069-1.247-.81-1.951-1.314-3.161-2.105-1.397-.89-.49-1.38.304-2.18.21-.211 3.856-3.54 3.93-3.842.01-.037.019-.175-.066-.247-.085-.072-.21-.043-.301-.025-.129.023-2.18 1.388-6.155 4.073-.583.406-1.111.604-1.586.594-.521-.011-1.523-.294-2.268-.536-.914-.295-1.64-.45-1.577-.93.033-.247.39-.5 1.074-.76 4.19-1.83 6.97-3.04 8.48-3.63 3.94-1.54 4.76-1.81 5.3-1.83.118-.003.383-.023.555.14.135.128.175.301.193.422.018.121.04.396.021.612z"/>
                  </svg>
                  Telegram Bot
                </button>
              )}
            </div>
            <button
              onClick={() => setShowOrderModal(false)}
              className="w-full mt-4 py-2 text-gray-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </>
      )}

      {/* Order Confirmation Modal */}
      {orderConfirmed && (
        <>
          <div 
            className="absolute inset-0 bg-black/70 z-40"
            onClick={() => setOrderConfirmed(false)}
          />
          <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-900 rounded-2xl p-6 z-50 w-80 max-w-[90vw]">
            <h3 className="text-xl font-bold text-white mb-4 text-center">Did you place an order?</h3>
            <div className="space-y-3">
              <button
                type="button"
                onClick={confirmOrder}
                disabled={isConfirmingOrder}
                className="w-full py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg"
              >
                Yes, I Ordered
              </button>
              <button
                type="button"
                onClick={() => setOrderConfirmed(false)}
                className="w-full py-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg"
              >
                No, Not Yet
              </button>
            </div>
          </div>
        </>
      )}

      {/* Share Modal - Instagram Style */}
      {showShareModal && (
        <>
          <div 
            className="absolute inset-0 bg-black/60 z-40"
            onClick={() => setShowShareModal(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-black rounded-t-3xl z-50 max-h-[70vh] flex flex-col mb-24">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h3 className="text-xl font-bold text-white">Share to</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {contacts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-400">No contacts yet</p>
                  <p className="text-gray-500 text-sm mt-2">Start a conversation to share posts</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => shareToContact(contact.id)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-900 rounded-lg transition-colors"
                    >
                      {contact.profilePhoto ? (
                        <img
                          src={contact.profilePhoto}
                          alt={contact.username}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                          {contact.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="text-white font-semibold">{contact.username || 'User'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VideoPost;
