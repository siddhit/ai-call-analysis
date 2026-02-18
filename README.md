# Sales Call Analysis Pipeline

**Automated pipeline to download, transcribe, and analyze sales call recordings — turning raw audio into actionable marketing insights.**

Built to solve a real problem: a call handling service (Perceptionist) had no API and no export feature. I needed to extract 150+ call recordings, transcribe them, and analyze what language converts prospects into customers.

## The Problem

Our outsourced call handlers took sales calls through a legacy dashboard with no data export capabilities. I needed to:

1. **Extract call recordings** from a platform with no API
2. **Transcribe** hours of audio into searchable text
3. **Analyze** what was being said on successful calls vs. failed ones
4. **Generate insights** for marketing — which phrases, pain points, and keywords actually drive conversions

## The Solution

A four-stage automated pipeline:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  1. EXTRACT  │────▶│ 2. DOWNLOAD  │────▶│ 3. TRANSCRIBE│────▶│  4. ANALYZE  │
│              │     │              │     │              │     │              │
│  Puppeteer   │     │  URL-based   │     │   Deepgram   │     │  OpenAI GPT  │
│  DOM scraping│     │  batch fetch │     │   + FFmpeg    │     │  + batching  │
│  (failed)    │     │  via tqdm    │     │   validation │     │              │
└─────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### Stage 1 → 2: Getting the Audio Out

**Attempt 1 — Puppeteer DOM Scraping** (`puppeteer-script/`):
Wrote a headless browser script to log into the dashboard, apply filters (Outcome = "Sale"), and scrape interaction IDs from the table DOM. This worked for extracting IDs but was brittle — the dashboard used dynamic Blazor/MudBlazor selectors that changed between sessions.

**Attempt 2 — URL Pattern Discovery** (`download-twilio.js`):
Discovered that each recording had a predictable API endpoint: `/api/Recordings/PlayCallRecording?interactionID={id}`. Exported the filtered interaction list to Excel, then wrote a script to read IDs from the spreadsheet and batch-download all recordings using Puppeteer session cookies for auth.

**What actually shipped**: The Excel + URL approach with `tqdm` progress tracking (`audio-download.py`). Fed it a spreadsheet of ~150 interaction IDs, downloaded all MP3s in minutes.

### Stage 3: Transcription

**Tool**: Deepgram Speech-to-Text API

**Challenge**: Many downloaded files were corrupt or had encoding issues from the platform's export.

**Fix**: Added FFmpeg validation to check each audio file before sending to Deepgram. Corrupt files get logged to `corrupt_files.log` and skipped gracefully instead of crashing the pipeline.

### Stage 4: AI Analysis

**Tool**: OpenAI GPT-4

Two levels of analysis:

1. **Per-call analysis** — Each transcript evaluated against a detailed rubric: pickup time, keyword usage, service explanation quality, agent performance, outcome factors

2. **Batch marketing analysis** — Transcripts preprocessed (filler word removal), combined into batches of 5, then analyzed for high-value keywords, customer pain points, and actionable suggestions for Google PPC, social media ads, and website copy

## Key Outcome

The analysis revealed specific phrases prospects responded positively to, which were then injected into our paid media and social marketing messaging. This directly informed ad copy, landing page CTAs, and keyword targeting.

## Project Structure

```
call_analysis/
├── puppeteer-script/              # Stage 1-2: Extraction & download
│   ├── download-recordings.js     # v1: Puppeteer DOM scraping approach
│   ├── scrape-download-recordings.js  # v2: Improved selectors
│   ├── download-twilio.js         # v3: Excel + URL batch download (final JS version)
│   ├── deepgram-transcription.py  # Early transcription script
│   └── package.json               # Node.js dependencies
│
├── Perceptionist/
│   └── outcome-sales-python/      # Stage 2-4: Python pipeline (production)
│       ├── audio-download.py      # Batch download with tqdm + validation
│       ├── deepgram-transcription.py  # Transcribe + per-call GPT analysis
│       ├── combined_transcripts_analysis.py  # Batch marketing analysis
│       ├── combine_analysis.py    # Merge all batch results
│       └── requirements.txt       # Python dependencies
│
├── .env.example                   # Environment variable template
├── .gitignore                     # Excludes data, audio, transcripts, keys
└── README.md
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Scraping** | Puppeteer, Axios | Headless browser automation, HTTP downloads |
| **Data** | pandas, openpyxl, xlsx | Excel parsing for interaction IDs |
| **Audio** | FFmpeg | Audio validation and repair |
| **Transcription** | Deepgram API | Speech-to-text conversion |
| **Analysis** | OpenAI GPT-4 | Transcript analysis and marketing insights |
| **Utilities** | tqdm, dotenv | Progress bars, environment management |

## Setup

### Prerequisites
- Node.js 18+ and Python 3.10+
- FFmpeg installed (`brew install ffmpeg` on macOS)
- API keys for [Deepgram](https://deepgram.com) and [OpenAI](https://platform.openai.com)

### Installation

```bash
# Clone
git clone https://github.com/siddhit/ai-call-analysis.git
cd ai-call-analysis

# Configure environment
cp .env.example .env
# Edit .env with your API keys and credentials

# Node.js dependencies (for Puppeteer scripts)
cd puppeteer-script && npm install && cd ..

# Python dependencies
cd Perceptionist/outcome-sales-python
pip install -r requirements.txt
```

### Usage

```bash
# 1. Download recordings (after configuring .env with credentials)
python Perceptionist/outcome-sales-python/audio-download.py

# 2. Transcribe + analyze individual calls
python Perceptionist/outcome-sales-python/deepgram-transcription.py

# 3. Batch marketing analysis across all transcripts
python Perceptionist/outcome-sales-python/combined_transcripts_analysis.py

# 4. Combine all batch analyses into final report
python Perceptionist/outcome-sales-python/combine_analysis.py
```

## What I Learned

- **When there's no API, make one**: URL pattern discovery was more reliable than DOM scraping on dynamic frameworks
- **Validate everything**: Audio files from web platforms are frequently corrupt — FFmpeg validation saved hours of debugging
- **Batch for scale**: Combining transcripts into batches prevented token limit issues and made GPT-4 analysis more cost-effective
- **Real data → real insights**: The phrases that converted in actual calls became the foundation for ad copy that actually performed

## Limitations & Future Work

- The call handling service eventually changed their URL patterns, breaking the download pipeline
- Could add speaker diarization to separate agent vs. prospect speech
- Sentiment analysis per-segment would add another dimension
- A dashboard to visualize trends across calls over time

## Author

**Sid** — [siddh.it](https://siddh.it) · [GitHub](https://github.com/siddhit)
