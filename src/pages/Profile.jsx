import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, getDoc, updateDoc, setDoc, setDoc as setDocument, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useNavigate, useParams } from 'react-router-dom';
import { db, auth } from '../firebase/config';
import { uploadToCloudinary } from '../utils/cloudinary';
import LoadingSpinner from '../components/LoadingSpinner';

const Profile = ({ user }) => {
  const { userId } = useParams();
  const isOwnProfile = !userId || userId === user.uid;
  const profileUserId = userId || user.uid;
  const navigate = useNavigate();
  
  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sharedPosts, setSharedPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followersList, setFollowersList] = useState([]);
  const [followingList, setFollowingList] = useState([]);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);


  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch profile user data
        const userDoc = await getDoc(doc(db, 'users', profileUserId));
        if (userDoc.exists()) {
          setProfileUser({ id: userDoc.id, ...userDoc.data() });
          setNewUsername(userDoc.data().username || '');
        } else if (isOwnProfile && user) {
          // Create user document if it doesn't exist (for existing users)
          const defaultUsername = user.displayName || user.email?.split('@')[0] || 'User';
          const newUserData = {
            id: user.uid,
            email: user.email || '',
            username: defaultUsername,
            profilePhoto: user.photoURL || '',
            createdAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'users', user.uid), newUserData, { merge: true });
          setProfileUser(newUserData);
          setNewUsername(defaultUsername);
        } else {
          // If viewing someone else's profile and it doesn't exist, show error
          setProfileUser(null);
        }

        // Fetch user posts
        const postsRef = collection(db, 'posts');
        const querySnapshot = await getDocs(postsRef);
        const allPosts = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const userPosts = allPosts
          .filter((post) => post.uploaderId === profileUserId)
          .sort((a, b) => {
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
          });
        setPosts(userPosts);

        // Fetch orders (only for own profile)
        if (isOwnProfile) {
          const ordersRef = collection(db, 'orders');
          const ordersQuery = query(ordersRef, where('userId', '==', user.uid));
          const ordersSnapshot = await getDocs(ordersQuery);
          const userOrders = ordersSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })).sort((a, b) => {
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
          });
          setOrders(userOrders);

          // Fetch shared posts
          const sharedRef = collection(db, 'users', user.uid, 'shared');
          const sharedSnapshot = await getDocs(sharedRef);
          const sharedPostIds = sharedSnapshot.docs.map(doc => doc.data().postId);
          const sharedPostsData = allPosts.filter(post => sharedPostIds.includes(post.id));
          setSharedPosts(sharedPostsData);

          // Fetch saved posts
          const savedRef = collection(db, 'users', user.uid, 'saved');
          const savedSnapshot = await getDocs(savedRef);
          const savedPostIds = savedSnapshot.docs.map(doc => doc.data().postId);
          const savedPostsData = allPosts.filter(post => savedPostIds.includes(post.id));
          setSavedPosts(savedPostsData);
        }

        // Followers / Following
        const followersRef = collection(db, 'users', profileUserId, 'followers');
        const followersSnapshot = await getDocs(followersRef);
        setFollowersCount(followersSnapshot.size);
        setFollowersList(
          await Promise.all(
            followersSnapshot.docs.map(async (fDoc) => {
              const followerId = fDoc.id;
              try {
                const uDoc = await getDoc(doc(db, 'users', followerId));
                return uDoc.exists() ? { id: followerId, ...uDoc.data() } : null;
              } catch {
                return null;
              }
            })
          ).then((arr) => arr.filter(Boolean))
        );

        const followingRef = collection(db, 'users', profileUserId, 'following');
        const followingSnapshot = await getDocs(followingRef);
        setFollowingCount(followingSnapshot.size);
        setFollowingList(
          await Promise.all(
            followingSnapshot.docs.map(async (fDoc) => {
              const followingId = fDoc.id;
              try {
                const uDoc = await getDoc(doc(db, 'users', followingId));
                return uDoc.exists() ? { id: followingId, ...uDoc.data() } : null;
              } catch {
                return null;
              }
            })
          ).then((arr) => arr.filter(Boolean))
        );

        // Check if current user is following this profile
        if (user && profileUserId !== user.uid) {
          const followerDoc = await getDoc(doc(db, 'users', profileUserId, 'followers', user.uid));
          setIsFollowing(followerDoc.exists());
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        // If it's own profile and there's an error, still try to create user doc
        if (isOwnProfile && user && !profileUser) {
          try {
            const defaultUsername = user.displayName || user.email?.split('@')[0] || 'User';
            const newUserData = {
              id: user.uid,
              email: user.email || '',
              username: defaultUsername,
              profilePhoto: user.photoURL || '',
              createdAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', user.uid), newUserData, { merge: true });
            setProfileUser(newUserData);
            setNewUsername(defaultUsername);
          } catch (createError) {
            console.error('Error creating user document:', createError);
          }
        }
      } finally {
        setLoading(false);
      }
    };

    if (user || profileUserId) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [profileUserId, isOwnProfile, user?.uid]);

  const handleFollowToggle = async () => {
    if (!user || profileUserId === user.uid) return;

    try {
      const followerRef = doc(db, 'users', profileUserId, 'followers', user.uid);
      const followingRef = doc(db, 'users', user.uid, 'following', profileUserId);

      if (isFollowing) {
        await deleteDoc(followerRef);
        await deleteDoc(followingRef);
        setIsFollowing(false);
        setFollowersCount((c) => Math.max(0, c - 1));
      } else {
        await setDocument(followerRef, {
          followerId: user.uid,
          createdAt: new Date().toISOString(),
        });
        await setDocument(followingRef, {
          followingId: profileUserId,
          createdAt: new Date().toISOString(),
        });
        setIsFollowing(true);
        setFollowersCount((c) => c + 1);
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !isOwnProfile) return;

    setUploadingPhoto(true);
    try {
      const photoUrl = await uploadToCloudinary(file);
      await updateDoc(doc(db, 'users', user.uid), {
        profilePhoto: photoUrl,
      });
      setProfileUser({ ...profileUser, profilePhoto: photoUrl });
    } catch (error) {
      console.error('Error uploading photo:', error);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUsernameUpdate = async () => {
    if (!isOwnProfile || !newUsername.trim()) return;

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        username: newUsername.trim(),
      });
      setProfileUser({ ...profileUser, username: newUsername.trim() });
      setEditingUsername(false);
    } catch (error) {
      console.error('Error updating username:', error);
    }
  };


  if (loading) {
    return <LoadingSpinner />;
  }

  // If it's own profile and user exists but profileUser is null, keep loading
  // This ensures we create the user document before showing the profile
  if (!profileUser && isOwnProfile && user) {
    return <LoadingSpinner />;
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <p className="text-gray-400 mb-4">User not found</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 rounded-lg font-semibold transition-colors text-white"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Profile Header */}
      <div className="bg-gray-900 px-4 py-8 border-b border-gray-800">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              {/* Profile Photo */}
              <div className="relative">
                {profileUser.profilePhoto ? (
                  <img
                    src={profileUser.profilePhoto}
                    alt={profileUser.username}
                    className="w-20 h-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-dipit-orange-500 flex items-center justify-center text-3xl font-bold text-white">
                    {profileUser.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                {isOwnProfile && (
                  <label className="absolute bottom-0 right-0 bg-dipit-orange-500 rounded-full p-2 cursor-pointer hover:bg-dipit-orange-600 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      disabled={uploadingPhoto}
                    />
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </label>
                )}
              </div>
              <div>
                {editingUsername && isOwnProfile ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="px-3 py-1 bg-gray-800 border border-gray-700 rounded text-white"
                      autoFocus
                    />
                    <button
                      onClick={handleUsernameUpdate}
                      className="px-3 py-1 bg-dipit-orange-500 text-white rounded text-sm"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditingUsername(false);
                        setNewUsername(profileUser.username);
                      }}
                      className="px-3 py-1 bg-gray-700 text-white rounded text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-white">{profileUser.username || 'User'}</h1>
                    {isOwnProfile && (
                      <button
                        onClick={() => setEditingUsername(true)}
                        className="text-gray-400 hover:text-white"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    )}
                  </div>
                )}
                <p className="text-gray-400">{profileUser.email}</p>
              </div>
            </div>
            {isOwnProfile ? (
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-white"
              >
                Logout
              </button>
            ) : (
              <button
                onClick={handleFollowToggle}
                className={`px-4 py-2 rounded-lg transition-colors font-semibold ${
                  isFollowing
                    ? 'bg-gray-800 hover:bg-gray-700 text-white'
                    : 'bg-dipit-orange-500 hover:bg-dipit-orange-600 text-white'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-6 text-center">
            <div>
              <p className="text-2xl font-bold text-white">{posts.length}</p>
              <p className="text-gray-400 text-sm">Posts</p>
            </div>
            <button
              type="button"
              onClick={() => setShowFollowersModal(true)}
              className="text-left"
            >
              <p className="text-2xl font-bold text-white">{followersCount}</p>
              <p className="text-gray-400 text-sm">Followers</p>
            </button>
            <button
              type="button"
              onClick={() => setShowFollowingModal(true)}
              className="text-left"
            >
              <p className="text-2xl font-bold text-white">{followingCount}</p>
              <p className="text-gray-400 text-sm">Following</p>
            </button>
            {isOwnProfile && (
              <>
                <div>
                  <p className="text-2xl font-bold text-white">{orders.length}</p>
                  <p className="text-gray-400 text-sm">Orders</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{sharedPosts.length}</p>
                  <p className="text-gray-400 text-sm">Shared</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{savedPosts.length}</p>
                  <p className="text-gray-400 text-sm">Saved</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-4xl mx-auto px-4 pt-6">
        <div className="flex gap-4 border-b border-gray-800 mb-6">
          <button
            onClick={() => setActiveTab('posts')}
            className={`pb-3 px-4 font-semibold transition-colors ${
              activeTab === 'posts'
                ? 'text-dipit-orange-500 border-b-2 border-dipit-orange-500'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Posts
          </button>
          {isOwnProfile && (
            <>
              <button
                onClick={() => setActiveTab('orders')}
                className={`pb-3 px-4 font-semibold transition-colors ${
                  activeTab === 'orders'
                    ? 'text-dipit-orange-500 border-b-2 border-dipit-orange-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Orders
              </button>
              <button
                onClick={() => setActiveTab('shared')}
                className={`pb-3 px-4 font-semibold transition-colors ${
                  activeTab === 'shared'
                    ? 'text-dipit-orange-500 border-b-2 border-dipit-orange-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Shared
              </button>
              <button
                onClick={() => setActiveTab('saved')}
                className={`pb-3 px-4 font-semibold transition-colors ${
                  activeTab === 'saved'
                    ? 'text-dipit-orange-500 border-b-2 border-dipit-orange-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Saved
              </button>
            </>
          )}
        </div>

        {/* Posts Tab */}
        {activeTab === 'posts' && (
          <div>
            {posts.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400 text-xl mb-4">No posts yet</p>
                {isOwnProfile && (
                  <button
                    onClick={() => navigate('/create')}
                    className="px-6 py-3 bg-dipit-orange-500 hover:bg-dipit-orange-600 rounded-lg font-semibold transition-colors text-white"
                  >
                    Create Your First Post
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="relative aspect-[9/16] bg-gray-900 rounded-lg overflow-hidden cursor-pointer"
                    onClick={() => navigate('/')}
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
                        <p className="text-gray-400">No media</p>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                      <p className="text-white font-semibold text-sm truncate">{post.productName}</p>
                      <p className="text-gray-300 text-xs">${post.price?.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Orders Tab (orders placed by this user) */}
        {activeTab === 'orders' && isOwnProfile && (
          <div>
            {orders.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400 text-xl mb-4">No orders yet</p>
                <p className="text-gray-500">Place orders from reels to see them here</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-gray-900 rounded-lg p-6 border border-gray-800"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">
                          {order.productName}
                        </h3>
                        <p className="text-gray-400">{order.placeName}</p>
                      </div>
                      <span className="font-semibold capitalize text-yellow-400">
                        {order.status || 'pending'}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-gray-400">Price</p>
                        <p className="text-dipit-orange-400 font-bold text-lg">
                          ${order.price?.toFixed(2)}
                        </p>
                      </div>
                      {order.phoneNumber && (
                        <div>
                          <p className="text-gray-400">Phone</p>
                          <a href={`tel:${order.phoneNumber}`} className="text-white hover:text-dipit-orange-400">
                            {order.phoneNumber}
                          </a>
                        </div>
                      )}
                    </div>

                    <p className="text-gray-500 text-xs mt-2">
                      Ordered on {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Shared Tab */}
        {activeTab === 'shared' && isOwnProfile && (
          <div>
            {sharedPosts.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400 text-xl">No shared posts yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sharedPosts.map((post) => (
                  <div
                    key={post.id}
                    className="relative aspect-[9/16] bg-gray-900 rounded-lg overflow-hidden cursor-pointer"
                    onClick={() => navigate('/')}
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
                        <p className="text-gray-400">No media</p>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                      <p className="text-white font-semibold text-sm truncate">{post.productName}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Saved Tab */}
        {activeTab === 'saved' && isOwnProfile && (
          <div>
            {savedPosts.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400 text-xl">No saved posts yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedPosts.map((post) => (
                  <div
                    key={post.id}
                    className="relative aspect-[9/16] bg-gray-900 rounded-lg overflow-hidden cursor-pointer"
                    onClick={() => navigate('/')}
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
                        <p className="text-gray-400">No media</p>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                      <p className="text-white font-semibold text-sm truncate">{post.productName}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Followers Modal */}
      {showFollowersModal && (
        <>
          <div
            className="fixed inset-0 bg-black/60 z-40"
            onClick={() => setShowFollowersModal(false)}
          />
          <div className="fixed inset-x-4 top-20 bottom-20 bg-gray-900 rounded-2xl z-50 border border-gray-800 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-lg font-bold text-white">Followers</h3>
              <button
                onClick={() => setShowFollowersModal(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {followersList.length === 0 ? (
                <p className="text-gray-400 text-center mt-8">No followers yet</p>
              ) : (
                followersList.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      setShowFollowersModal(false);
                      navigate(`/profile/${u.id}`);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 text-left"
                  >
                    {u.profilePhoto ? (
                      <img
                        src={u.profilePhoto}
                        alt={u.username}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                        {u.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <div>
                      <p className="text-white font-semibold text-sm">{u.username || 'User'}</p>
                      <p className="text-gray-400 text-xs">{u.email}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Following Modal */}
      {showFollowingModal && (
        <>
          <div
            className="fixed inset-0 bg-black/60 z-40"
            onClick={() => setShowFollowingModal(false)}
          />
          <div className="fixed inset-x-4 top-20 bottom-20 bg-gray-900 rounded-2xl z-50 border border-gray-800 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-lg font-bold text-white">Following</h3>
              <button
                onClick={() => setShowFollowingModal(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {followingList.length === 0 ? (
                <p className="text-gray-400 text-center mt-8">Not following anyone yet</p>
              ) : (
                followingList.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      setShowFollowingModal(false);
                      navigate(`/profile/${u.id}`);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800 text-left"
                  >
                    {u.profilePhoto ? (
                      <img
                        src={u.profilePhoto}
                        alt={u.username}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                        {u.username?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <div>
                      <p className="text-white font-semibold text-sm">{u.username || 'User'}</p>
                      <p className="text-gray-400 text-xs">{u.email}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Profile;
