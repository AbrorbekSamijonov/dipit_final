# DipIt - Deployment & Run Guide

## 🚀 Quick Start

### Running Locally (Development)

1. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

2. **Start development server**:
   ```bash
   npm run dev
   ```

3. **Access the app**:
   - The app will automatically open at `http://localhost:3000`
   - Or manually navigate to `http://localhost:3000` in your browser

---

## 📦 Building for Production

### Step 1: Build the Application

```bash
npm run build
```

This will:
- Compile and optimize your React app
- Create a `dist/` folder with production-ready files
- Minify JavaScript and CSS
- Optimize assets

### Step 2: Preview Production Build (Optional)

Test the production build locally before deploying:

```bash
npm run preview
```

This serves the `dist/` folder at `http://localhost:4173` (or another port if 4173 is busy).

---

## 🌐 Deploying to Firebase Hosting

### Prerequisites

1. **Firebase CLI installed** (already in devDependencies):
   ```bash
   # Verify Firebase CLI is available
   npx firebase --version
   ```

2. **Firebase project configured**:
   - Make sure `src/firebase/config.js` has your Firebase credentials
   - Verify `firebase.json` exists (already configured)

3. **Logged into Firebase**:
   ```bash
   npx firebase login
   ```
   - This will open a browser window for authentication
   - Follow the prompts to authorize

4. **Firebase project initialized** (if not already):
   ```bash
   npx firebase init
   ```
   - Select: Hosting
   - Use existing project or create new
   - Public directory: `dist` (already configured)
   - Single-page app: Yes
   - Overwrite index.html: No (if asked)

### Deployment Steps

#### Option 1: One-Command Deploy (Recommended)

```bash
npm run deploy
```

This command:
1. Builds the app (`npm run build`)
2. Deploys to Firebase Hosting (`firebase deploy --only hosting`)

#### Option 2: Manual Deploy

```bash
# Step 1: Build
npm run build

# Step 2: Deploy
npx firebase deploy --only hosting
```

### After Deployment

1. **Get your live URL**:
   - Firebase will provide a URL like: `https://your-project-id.web.app`
   - Or: `https://your-project-id.firebaseapp.com`

2. **View deployment**:
   ```bash
   npx firebase open hosting:site
   ```

3. **View deployment history**:
   ```bash
   npx firebase hosting:channel:list
   ```

---

## 🔧 Additional Deployment Commands

### Deploy Everything (Hosting + Firestore Rules)

```bash
# Build and deploy hosting
npm run build
npx firebase deploy
```

### Deploy Only Firestore Rules

```bash
npx firebase deploy --only firestore:rules
```

### Deploy to Preview Channel (for testing)

```bash
npm run build
npx firebase hosting:channel:deploy preview-channel-name
```

This creates a temporary URL for testing before going live.

---

## ✅ Pre-Deployment Checklist

Before deploying, make sure:

- [ ] Firebase credentials are configured in `src/firebase/config.js`
- [ ] Cloudinary credentials are configured in `src/firebase/config.js`
- [ ] Firestore rules are deployed (`npx firebase deploy --only firestore:rules`)
- [ ] Authentication is enabled in Firebase Console:
  - [ ] Email/Password
  - [ ] Google Sign-In
- [ ] Firestore database is created
- [ ] Test the app locally (`npm run dev`) and verify:
  - [ ] Sign up works
  - [ ] Login works
  - [ ] Posts can be created
  - [ ] Videos/images upload correctly

---

## 🐛 Troubleshooting

### Build Errors

**Error: "Cannot find module"**
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**Error: "Firebase config not found"**
- Check that `src/firebase/config.js` has your Firebase credentials
- Verify the config object is properly formatted

### Deployment Errors

**Error: "Firebase login required"**
```bash
npx firebase login
```

**Error: "No Firebase project found"**
```bash
# Initialize Firebase project
npx firebase init hosting
# Or link to existing project
npx firebase use --add
```

**Error: "Permission denied"**
- Make sure you're logged into Firebase with the correct account
- Verify you have permission to deploy to the Firebase project

### Runtime Errors After Deployment

**CSP (Content Security Policy) Errors:**
- The `firebase.json` already includes CSP headers
- If you add new external services, update the CSP in `firebase.json`

**Authentication not working:**
- Verify authorized domains in Firebase Console:
  - Go to Authentication > Settings > Authorized domains
  - Add your Firebase Hosting domain if not listed

---

## 📝 Environment-Specific Configuration

### Development
- Runs on `http://localhost:3000`
- Hot reload enabled
- Source maps available
- Verbose error messages

### Production
- Served from Firebase Hosting
- Optimized and minified
- No source maps (for security)
- Production error handling

---

## 🔄 Continuous Deployment (Optional)

For automated deployments, you can set up:

1. **GitHub Actions** - Deploy on push to main branch
2. **Firebase CI/CD** - Use Firebase GitHub integration
3. **Custom scripts** - Add to your CI/CD pipeline

Example GitHub Actions workflow (`.github/workflows/deploy.yml`):
```yaml
name: Deploy to Firebase

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          projectId: your-project-id
```

---

## 📊 Monitoring After Deployment

1. **Firebase Console**:
   - View hosting analytics
   - Monitor errors
   - Check usage statistics

2. **Firebase Performance Monitoring** (optional):
   - Add to track app performance
   - Monitor load times
   - Track user interactions

---

## 🎯 Quick Reference

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run deploy` | Build and deploy to Firebase |
| `npx firebase login` | Login to Firebase |
| `npx firebase deploy` | Deploy all services |
| `npx firebase deploy --only hosting` | Deploy only hosting |
| `npx firebase deploy --only firestore:rules` | Deploy only Firestore rules |

---

## 📞 Need Help?

- **Firebase Docs**: https://firebase.google.com/docs/hosting
- **Vite Docs**: https://vitejs.dev/guide/build.html
- **Firebase Support**: https://firebase.google.com/support

---

**Your app is ready to deploy! 🚀**

