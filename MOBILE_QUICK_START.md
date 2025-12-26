# Mobile App Quick Start

## 🚀 Get Started in 5 Steps

### Step 1: Install Capacitor

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npm install @capacitor/app @capacitor/haptics @capacitor/keyboard @capacitor/status-bar @capacitor/splash-screen
```

### Step 2: Initialize Capacitor

```bash
npx cap init
```

When prompted:
- **App name**: `DipIt`
- **App ID**: `com.dipit.app`
- **Web directory**: `dist`

### Step 3: Build Your App

```bash
npm run build
```

### Step 4: Add Platforms

**For Android:**
```bash
npm run cap:add:android
npm run cap:android
```

**For iOS (macOS only):**
```bash
npm run cap:add:ios
npm run cap:ios
```

### Step 5: Configure & Build

1. **Android**: Open in Android Studio, configure, and build
2. **iOS**: Open in Xcode, configure signing, and build

---

## 📱 Next Steps

See `MOBILE_APP_GUIDE.md` for:
- Detailed configuration
- App store publishing
- Icons and splash screens
- Testing checklist

---

## ⚠️ Important Notes

1. **Android Studio** required for Android builds
2. **Xcode** required for iOS builds (macOS only)
3. **Developer accounts** needed:
   - Google Play: $25 one-time
   - App Store: $99/year
4. **Privacy Policy** required for both stores

---

## 🔧 Useful Commands

```bash
# Build and sync
npm run cap:sync

# Open Android Studio
npm run cap:android

# Open Xcode
npm run cap:ios
```

---

**Ready to go mobile! 📱**

