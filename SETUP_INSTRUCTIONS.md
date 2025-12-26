# DipIt Setup Instructions

## Step 1: Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (or use existing)
3. Enable **Authentication**:
   - Go to Authentication > Sign-in method
   - Enable **Email/Password**
   - Enable **Google** (add your OAuth consent screen)
4. Create **Firestore Database**:
   - Go to Firestore Database
   - Create database in production mode
   - Start in test mode (we'll add rules)
5. Copy your Firebase config:
   - Go to Project Settings > General
   - Scroll to "Your apps" > Web app
   - Copy the config object
6. Update `src/firebase/config.js` with your Firebase config

## Step 2: Cloudinary Setup

1. Sign up at [Cloudinary](https://cloudinary.com) (free tier available)
2. Go to Settings > Upload
3. Create an **unsigned upload preset**:
   - Name: `dipit-uploads`
   - Signing mode: **Unsigned**
   - Folder: `dipit-media` (optional)
   - Resource type: **Auto**
4. Copy your Cloud Name
5. Update `src/firebase/config.js`:
   ```javascript
   export const CLOUDINARY_CLOUD_NAME = "your_cloud_name";
   export const CLOUDINARY_UPLOAD_PRESET = "dipit-uploads";
   ```

## Step 3: Deploy Firestore Rules

1. Update `.firebaserc` with your Firebase project ID
2. Deploy rules:
   ```bash
   # First, navigate to the project directory
   cd /Users/abrorbeksamijonov/Desktop/unicorn_startup
   
   # Then login to Firebase (run these commands separately)
   npx firebase login
   
   # After login, deploy the rules
   npx firebase deploy --only firestore:rules
   ```
   
   **Note**: Run `npx firebase login` and `npx firebase deploy --only firestore:rules` as separate commands, not on the same line.

## Step 4: Run the App

```bash
npm run dev
```

The app will open at `http://localhost:3000`

## Step 5: Test Features

1. **Sign Up**: Create account with Google or Email
2. **Create Post**: Upload a video/image of food
3. **Browse Feed**: Scroll through videos
4. **Interact**: Like, comment, share, save posts
5. **Order**: Place an order from a post
6. **Profile**: View your posts, orders, shared, and saved items

## Troubleshooting

### Geolocation Errors
- Normal in development (localhost)
- Will work in production (HTTPS)
- App falls back to default location

### Firebase Permission Errors
- Make sure Firestore rules are deployed
- Check that user is authenticated
- Verify rules in Firebase Console

### Video Upload Fails
- Check Cloudinary credentials
- Verify upload preset is unsigned
- Check file size limits (Cloudinary free tier: 10MB)

## Next Steps

1. Add sample food videos to populate feed
2. Customize design colors if needed
3. Deploy to Firebase Hosting for production
4. Set up custom domain (optional)

