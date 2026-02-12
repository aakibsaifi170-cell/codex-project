# ImAngleChanger

ImAngleChanger is a React Native (Expo) app that lets users upload a photo, choose a camera angle (Front, Side, Top, or 45-degree), and send it to an AI endpoint for transformation.

## Features

- Upload a photo from the media library.
- Select target angle buttons: Front, Side, Top, 45-degree.
- Send image + `angle` parameter to an AI endpoint.
- Show transformed result image returned by the API.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the app:
   ```bash
   npm run start
   ```

## AI Endpoint

Update the endpoint URL in `App.js`:

```js
const AI_ENDPOINT = 'https://your-ai-service.example.com/transform-angle';
```

Expected JSON response format:

```json
{ "imageUrl": "https://example.com/modified.jpg" }
```

or

```json
{ "base64Image": "<base64-data>" }
```
