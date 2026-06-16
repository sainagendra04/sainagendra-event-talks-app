# BigQuery Release Notes Explorer

A beautiful, glassmorphic Python Flask web application that fetches, parses, and formats the latest Google Cloud BigQuery release notes from the official Atom feed, allowing you to browse, search, filter, and share updates on Twitter (X).

## Features
- **Atom Feed Parser**: Automatically fetches and parses release notes directly from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
- **Granular Updates**: Splits entries into individual, readable feature/issue/change cards instead of grouping everything under a single date block.
- **Filtering & Search**: Instantly filter updates by category (Features, Changes, Issues, Announcements, Breaking) or search details in real-time.
- **Interactive Tweet Composer**: Includes an interactive in-app composer modal mimicking the Twitter post format, calculating character counts (accounting for Twitter's 23-character URL shortening) before redirecting to Twitter's web share intent.
- **Premium UI/UX**: Dark mode glassmorphic styling, custom typography, smooth CSS micro-animations, spinner indicators, and responsive layouts.

## Getting Started

1. **Activate Virtual Environment**:
   ```powershell
   .venv\Scripts\activate
   ```

2. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Run Flask Application**:
   ```bash
   python app.py
   ```

4. **Access UI**:
   Open your browser and navigate to `http://127.0.0.1:5000`.
