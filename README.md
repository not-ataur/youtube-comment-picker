# TubePicker Pro 🎥🎟️

A premium, client-side **YouTube Random Comment Picker & Raffle Tool** designed with modern glassmorphism aesthetics, responsive styling, and satisfying interactive feedback. It makes hosting giveaways, raffle draws, and contests on YouTube videos and shorts engaging and fair.

---

## Key Features

- **CS:GO-Style Roulette Spinner**: A smooth, physics-inspired slot-machine scrolling visualizer that lands precisely on comment cards.
- **Web Audio API sound ticks**: Synthetically generated analog click/ticking sounds that align with card boundary crossings on screen, plus winner chimes.
- **Support for Large Videos**: Removed API pagination caps, loading comments sequentially (100 per page) with a real-time progress bar counting up to 100% of comments.
- **Multi-Winner Drawing Sequences**: Spin consecutively for up to 10 winners, displaying results in a final summary grid with direct links to comments.
- **Creator Exclusion Toggle**: Prevents video uploaders/channel owners from winning their own raffles.
- **Advanced Filtering Options**:
  - Filter duplicates (only one entry allowed per user handle).
  - Include/exclude reply threads.
  - Require minimum like thresholds.
  - Case-insensitive text keyword / hashtag filters.
- **100% Client-Side & Secure**: API keys are saved locally inside your browser's `localStorage` and sent directly to Google Cloud. No database or third-party servers see your credentials.
- **Zero-Config Demo Mode**: Open the app with no URL or key to run tests with pre-populated dummy comments instantly.

---

## Getting Started

### 📂 Running Locally
Since this is a vanilla HTML5 application, it requires no build steps or dependencies:
1. Clone this repository.
2. Open **`index.html`** directly in any modern browser by double-clicking it.
3. Alternatively, spin up a local development server using Python:
   ```bash
   python -m http.server 8000
   ```
   Then navigate to `http://localhost:8000`.

---

## 🔑 How to Get a Free YouTube API Key

To load real comments, you will need a YouTube Data API Key from Google. It is **100% free** and takes 2 minutes to obtain:

1. **Go to Google Cloud Console**: Open [console.cloud.google.com](https://console.cloud.google.com/) and sign in with your Google account.
2. **Create a New Project**: Click the project dropdown in the top-left corner, click **"New Project"**, name it (e.g., `TubePicker`), and click **Create**.
3. **Enable YouTube Data API**: In the search box at the top, type `YouTube Data API v3`, click it from the results, and click **Enable**.
4. **Create API Credentials**: Go to the **Credentials** tab on the left navigation sidebar. Click **`+ Create Credentials`** at the top of the screen and choose **API Key**.
5. Copy the generated key and paste it directly into the input field in the TubePicker Pro interface.

---

## 📜 Copyright & Association
- **Copyright belongs to**: **[FRPOS.shop](https://frpos.shop)**
- **Associated with**: **[Labinitial.com](https://labinitial.com)**
- **Powered by**: **[FRPOS.shop](https://frpos.shop)**
