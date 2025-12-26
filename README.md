# DipIt - Food Social Media Platform

A social media platform focused on food, meals, cookies, and drinks. Discover amazing food through video reels, order directly, and share your food adventures.

## Features

- **Video Feed**: Scroll through food videos (TikTok/Instagram style)
- **Play/Pause Controls**: Manual video control with sound
- **Order System**: Order food directly from posts
- **Social Features**: Like, comment, share, and save posts
- **Profile Management**: Upload photos, set username, view posts and orders
- **Authentication**: Google Sign-In and Email/Password
- **Cloud Storage**: All data saved to Firebase and Cloudinary

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- Firebase account
- Cloudinary account

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Firebase:**
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
   - Enable Authentication (Email/Password and Google)
   - Create a Firestore database
   - Copy your Firebase config to `src/firebase/config.js`

3. **Configure Cloudinary:**
   - Sign up at [Cloudinary](https://cloudinary.com) (free tier)
   - Create an unsigned upload preset named "dipit-uploads"
   - Update `CLOUDINARY_CLOUD_NAME` and `CLOUDINARY_UPLOAD_PRESET` in `src/firebase/config.js`

4. **Deploy Firestore Rules:**
   ```bash
   npx firebase deploy --only firestore:rules
   ```

5. **Run development server:**
   ```bash
   npm run dev
   ```

## Deployment

1. **Build for production:**
   ```bash
   npm run build
   ```

2. **Deploy to Firebase Hosting:**
   ```bash
   npm run deploy
   ```

## Design

- **Orange** (#f97316): Primary color for CTAs and accents
- **Black** (#000000): Background
- **White** (#ffffff): Text

## Project Structure

```
src/
├── pages/
│   ├── Home.jsx          # Main video feed
│   ├── Profile.jsx        # User profile
│   ├── CreatePost.jsx    # Create new post
│   ├── Order.jsx         # Order placement
│   ├── Login.jsx         # Authentication
│   └── SignUp.jsx        # Registration
├── components/
│   ├── VideoPost.jsx     # Video post component
│   ├── Navigation.jsx   # Bottom navigation
│   └── LoadingSpinner.jsx
├── firebase/
│   └── config.js        # Firebase configuration
└── utils/
    ├── cloudinary.js    # Media upload
    └── geolocation.js   # Location services
```

## Database Structure

- **users**: User profiles with username and photo
- **posts**: Food posts with video, product info, and engagement metrics
- **orders**: User orders with status tracking
- **posts/{postId}/comments**: Comments on posts
- **users/{uid}/shared**: Shared posts
- **users/{uid}/saved**: Saved posts

## License

Private and proprietary.
