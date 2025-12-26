# DipIt Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (or use existing)
3. Enable **Authentication**:
   - Go to Authentication > Sign-in method
   - Enable **Email/Password**
   - Enable **Google** (add your OAuth consent screen)
4. Create **Firestore Database**:
   - Go to Firestore Database
   - Click "Create database"
   - Start in **test mode** (we'll deploy rules later)
5. Copy your Firebase config:
   - Go to Project Settings > General
   - Scroll to "Your apps" > Web app
   - Copy the config object
6. Update `src/firebase/config.js` with your Firebase config

## Step 3: Cloudinary Setup

1. Sign up at [Cloudinary](https://cloudinary.com) (free tier available)
2. Go to Settings > Upload
3. Click "Add upload preset"
4. Create preset:
   - **Preset name**: `dipit-uploads`
   - **Signing mode**: **Unsigned** (important!)
   - **Folder**: `dipit-media` (optional)
   - **Resource type**: **Auto** (for both images and videos)
5. Update `src/firebase/config.js`:
   - Replace `YOUR_CLOUDINARY_CLOUD_NAME` with your Cloudinary cloud name

## Step 4: Deploy Firestore Security Rules

```bash
# Login to Firebase
npx firebase login

# Deploy rules
npx firebase deploy --only firestore:rules
```

Or manually:
1. Go to Firestore Database > Rules
2. Copy contents from `firestore.rules`
3. Paste and click "Publish"

## Step 5: Update Firebase Project ID

Update `.firebaserc` with your Firebase project ID:
```json
{
  "projects": {
    "default": "your-project-id"
  }
}
```

## Step 6: Run the App

```bash
npm run dev
```

The app will open at `http://localhost:3000`

## Step 7: Test

1. Create an account (Google or email)
2. Create a post with a video/image
3. View the feed
4. Place an order
5. Check your profile

## Troubleshooting

### Geolocation Errors
- These are normal in development (localhost)
- The app will use default location (Tashkent, Uzbekistan)
- In production (HTTPS), geolocation will work properly

### Firebase Errors
- Make sure Authentication is enabled
- Make sure Firestore is created
- Check that security rules are deployed

### Cloudinary Errors
- Verify upload preset is set to "Unsigned"
- Check cloud name is correct
- Make sure preset allows video and image uploads

## Next Steps

1. Upload sample food videos/images
2. Test all features
3. Build for production: `npm run build`
4. Deploy to Firebase Hosting: `npm run deploy`

