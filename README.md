# ImAngleChanger

ImAngleChanger is a React Native (Expo) app that lets users upload a photo, choose a camera angle (Front, Side, Top, or 45-degree), and send it to an AI endpoint for transformation.

## What makes this version usable

- You can set/change the AI endpoint URL directly in the app UI (no code edit required).
- The app clearly shows both **Original image** and **AI result** sections.
- It shows loading/error feedback so failed requests are understandable.
- The transform button is disabled until both an image and endpoint are present.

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

## AI Endpoint Contract

The app POSTs `multipart/form-data` with:

- `image`: file
- `angle`: one of `front`, `side`, `top`, `45-degree`

Expected JSON response format:

```json
{ "imageUrl": "https://example.com/modified.jpg" }
```

or

```json
{ "base64Image": "<base64-data>" }
```
