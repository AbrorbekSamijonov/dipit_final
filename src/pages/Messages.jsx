import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, doc, getDoc, updateDoc, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';

const Messages = ({ user }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const loadConversations = async () => {
    if (!user) return;

    try {
      // Get all conversations where user is a participant
      const conversationsRef = collection(db, 'conversations');
      const q = query(
        conversationsRef,
        where('participants', 'array-contains', user.uid),
        orderBy('lastMessageAt', 'desc'),
        limit(50)
      );

      const querySnapshot = await getDocs(q);
      const conversationsData = await Promise.all(
        querySnapshot.docs.map(async (doc) => {
          const data = doc.data();
          const otherUserId = data.participants.find((id) => id !== user.uid);
          let otherUser = null;

          if (otherUserId) {
            try {
              const otherUserDoc = await getDoc(doc(db, 'users', otherUserId));
              if (otherUserDoc.exists()) {
                otherUser = { id: otherUserDoc.id, ...otherUserDoc.data() };
              }
            } catch (error) {
              console.error('Error fetching other user:', error);
            }
          }

          return {
            id: doc.id,
            ...data,
            otherUser,
          };
        })
      );

      setConversations(conversationsData);
    } catch (error) {
      console.error('Error loading conversations:', error);
      // If query fails (e.g., no index), create empty array
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = (conversationId) => {
    if (!conversationId) return;

    const messagesRef = collection(db, 'conversations', conversationId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const messagesData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMessages(messagesData);
    });

    return unsubscribe;
  };

  const sendMessage = async () => {
    if (!messageText.trim() || !selectedConversation || !user) return;

    try {
      const messagesRef = collection(db, 'conversations', selectedConversation.id, 'messages');
      await addDoc(messagesRef, {
        senderId: user.uid,
        text: messageText.trim(),
        type: 'text',
        createdAt: new Date().toISOString(),
      });

      // Update conversation last message
      await updateDoc(doc(db, 'conversations', selectedConversation.id), {
        lastMessage: messageText.trim(),
        lastMessageAt: new Date().toISOString(),
      });

      setMessageText('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const startConversation = async (otherUserId) => {
    if (!user || !otherUserId) return;

    try {
      // Check if conversation already exists
      const conversationsRef = collection(db, 'conversations');
      const q = query(
        conversationsRef,
        where('participants', 'array-contains', user.uid)
      );

      const querySnapshot = await getDocs(q);
      let existingConversation = null;

      querySnapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.participants.includes(otherUserId)) {
          existingConversation = { id: doc.id, ...data };
        }
      });

      if (existingConversation) {
        setSelectedConversation(existingConversation);
      } else {
        // Create new conversation
        const newConversation = {
          participants: [user.uid, otherUserId],
          lastMessage: '',
          lastMessageAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };

        const docRef = await addDoc(conversationsRef, newConversation);
        setSelectedConversation({ id: docRef.id, ...newConversation });
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (selectedConversation) {
    // Show message thread
    return (
      <div className="min-h-screen bg-black pb-20 flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-40 bg-black border-b border-gray-800 px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setSelectedConversation(null)}
            className="text-white"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          {selectedConversation.otherUser && (
            <>
              {selectedConversation.otherUser.profilePhoto ? (
                <img
                  src={selectedConversation.otherUser.profilePhoto}
                  alt={selectedConversation.otherUser.username}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                  {selectedConversation.otherUser.username?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div>
                <p className="text-white font-semibold">{selectedConversation.otherUser.username || 'User'}</p>
              </div>
            </>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.senderId === user.uid ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] rounded-lg px-4 py-2 ${
                  message.senderId === user.uid
                    ? 'bg-dipit-orange-500 text-white'
                    : 'bg-gray-800 text-white'
                }`}
              >
                {message.type === 'text' && <p>{message.text}</p>}
                {message.type === 'post' && (
                  <div className="space-y-2">
                    <p className="text-sm opacity-90">Shared a post</p>
                    {message.postData && (
                      <div className="bg-black/20 rounded p-2">
                        <p className="font-semibold">{message.postData.productName}</p>
                        <p className="text-xs opacity-75">{message.postData.placeName}</p>
                      </div>
                    )}
                  </div>
                )}
                <p className="text-xs opacity-75 mt-1">
                  {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Message Input */}
        <div className="sticky bottom-0 bg-black border-t border-gray-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Message..."
              className="flex-1 px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-dipit-orange-500"
            />
            <button
              onClick={sendMessage}
              disabled={!messageText.trim()}
              className="px-4 py-2 bg-dipit-orange-500 hover:bg-dipit-orange-600 rounded-lg text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show conversations list
  return (
    <div className="min-h-screen bg-black pb-20">
      <div className="sticky top-0 z-40 bg-black border-b border-gray-800 px-4 py-4">
        <h1 className="text-2xl font-bold text-white">Messages</h1>
      </div>

      {conversations.length === 0 ? (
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
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
            <p className="text-gray-400 text-xl mb-2">No messages yet</p>
            <p className="text-gray-500">Start a conversation by sharing a post</p>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-gray-800">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => setSelectedConversation(conversation)}
              className="w-full flex items-center gap-3 p-4 hover:bg-gray-900 transition-colors"
            >
              {conversation.otherUser ? (
                <>
                  {conversation.otherUser.profilePhoto ? (
                    <img
                      src={conversation.otherUser.profilePhoto}
                      alt={conversation.otherUser.username}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-dipit-orange-500 flex items-center justify-center text-white font-bold">
                      {conversation.otherUser.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <div className="flex-1 text-left">
                    <p className="text-white font-semibold">{conversation.otherUser.username || 'User'}</p>
                    <p className="text-gray-400 text-sm truncate">{conversation.lastMessage || 'No messages yet'}</p>
                  </div>
                </>
              ) : (
                <div className="flex-1 text-left">
                  <p className="text-gray-400">Unknown user</p>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default Messages;

