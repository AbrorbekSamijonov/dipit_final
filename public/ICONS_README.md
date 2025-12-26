# PWA Icons Setup Guide

## Required Icons

Your PWA needs these icon files in the `public/` directory:

1. **icon-192.png** - 192x192 pixels (Android)
2. **icon-512.png** - 512x512 pixels (Android)
3. **apple-touch-icon.png** - 180x180 pixels (iOS)

## How to Generate Icons

### Option 1: Online Tools (Easiest)

1. **PWA Asset Generator** (Recommended):
   - Visit: https://www.pwabuilder.com/imageGenerator
   - Upload a 512x512 or larger square image
   - Download generated icons
   - Place them in the `public/` folder

2. **RealFaviconGenerator**:
   - Visit: https://realfavicongenerator.net/
   - Upload your icon
   - Download and extract to `public/` folder

3. **Favicon.io**:
   - Visit: https://favicon.io/
   - Create or upload icon
   - Download and extract to `public/` folder

### Option 2: Design Your Own

Create icons with these specifications:
- **Format**: PNG with transparency
- **Sizes**: 
  - 192x192 (icon-192.png)
  - 512x512 (icon-512.png)
  - 180x180 (apple-touch-icon.png)
- **Design**: 
  - Use your app logo/branding
  - Keep it simple and recognizable
  - Ensure it looks good at small sizes
  - Use your brand colors (orange #f97316, black #000000)

### Option 3: Use Emoji/Text

For a quick placeholder, you can create simple icons:
- Use the 🍔 emoji or "DipIt" text
- Create in any image editor
- Export as PNG with required sizes

## Icon Design Tips

- **Simple**: Icons should be recognizable at small sizes
- **Branded**: Use your app colors and style
- **Square**: Icons are displayed in square containers
- **High Quality**: Use high-resolution source images
- **No Text**: Avoid small text that won't be readable

## Quick Placeholder

If you need icons immediately for testing, you can:
1. Create a simple orange square with a food emoji
2. Use online emoji-to-image converters
3. Use a temporary logo generator

## After Creating Icons

1. Place all icon files in the `public/` directory
2. Rebuild your app: `npm run build`
3. Test the PWA installation
4. Icons will appear when users install the app

## Example Icon Structure

```
public/
  ├── icon-192.png      (192x192)
  ├── icon-512.png      (512x512)
  └── apple-touch-icon.png (180x180)
```

---

**Note**: The app will work without custom icons, but browsers will use a default icon. It's recommended to create proper icons for a professional appearance.

