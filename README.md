# Cadence — Emotion Detection with Bi-GRU and FastAPI

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cadence%20%E2%80%94%20Emotion%20Insights-059669?style=for-the-badge&logo=render&logoColor=white)](https://cadence-emotion-detection.onrender.com/)

![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-009688?logo=fastapi&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.20%2B-FF6F00?logo=tensorflow&logoColor=white)
![Keras](https://img.shields.io/badge/Keras-3-D00000?logo=keras&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-18181B)

> [!TIP]
> **Try the Live App:** [**Cadence — Emotion Insights**](https://cadence-emotion-detection.onrender.com/) — https://cadence-emotion-detection.onrender.com/

**Cadence** is an end-to-end Deep Learning web application that detects the emotional tone behind written text in real time. Powered by a trained **Bidirectional Gated Recurrent Unit (Bi-GRU)** neural network served through a **FastAPI** backend and a responsive vanilla web interface, it classifies user-entered sentences across six core emotion categories:

- **Sadness** 😢
- **Joy** 😃
- **Love** 💘
- **Anger** 😡
- **Fear** 😨
- **Surprise** 😲

When a user submits a sentence or reflection, the backend normalizes the text, converts it into integer sequences using a saved tokenizer, pads the sequence to a fixed length, and passes it through the Bi-GRU model. The interface highlights the primary predicted emotion with its confidence percentage alongside an animated probability breakdown across all six emotions.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [API Documentation](#api-documentation)
- [Model Workflow](#model-workflow)
- [Future Improvements](#future-improvements)

---

## Live Demo

Try the deployed web application directly in your browser:

- **Live App:** [Cadence — Emotion Insights](https://cadence-emotion-detection.onrender.com/)
- **Direct URL:** https://cadence-emotion-detection.onrender.com/

### Walkthrough Demo

<p align="center">
  <img src="docs/cadence-demo.gif" alt="Cadence live emotion detection demo showing sample text input, probability breakdown, dark mode, and the six emotional tones section" width="100%" />
</p>

> **Full HD Video (1440×1080, 60 fps MP4):** [Watch or download `docs/cadence-linkedin-demo.mp4`](docs/cadence-linkedin-demo.mp4) — captures live inference in Light and Dark modes, the six-emotion confidence breakdown, and the recognized emotional tones section.

---

## Screenshots

All screenshots below were captured directly from the live application running locally against the FastAPI backend and the trained Bi-GRU model.

### Main Interface — Light and Dark Modes

| Light Mode | Dark Mode |
| :---: | :---: |
| ![Main application interface in Light Mode](docs/screenshots/home-light.png) | ![Main application interface in Dark Mode](docs/screenshots/home-dark.png) |
| *Main workspace with text composer, example prompts, live health indicator, and ready state (Light Mode).* | *Persisted Dark Mode theme toggled from the navigation bar.* |

### Live Emotion Prediction and Probability Breakdown

![Emotion prediction result for a joyful sentence in Light Mode](docs/screenshots/emotion-prediction.png)
*Genuine model output in Light Mode for `"I just heard the wonderful news and I cannot stop smiling."` — predicting **Joy** (59.5% confidence) with sorted probabilities across all six emotions.*

![All six emotion probabilities in Dark Mode](docs/screenshots/emotion-probabilities.png)
*Genuine model output in Dark Mode for `"I feel completely lonely, exhausted, and heartbroken after everything that happened today."` — predicting **Sadness** (99.9% confidence) with full probability bars.*

### Responsive Mobile Layout

<p align="center">
  <img src="docs/screenshots/mobile-view.png" alt="Responsive mobile view of the emotion prediction results" width="320" />
</p>
<p align="center"><em>Mobile layout (390×844) showing single-row header navigation, theme toggle, status indicator, and stacked probability breakdown.</em></p>

---

## Architecture

The application separates model inference and API validation in Python from a framework-free browser frontend served directly by FastAPI.

```mermaid
flowchart TD
    A["User"] --> B["Frontend (HTML, CSS, JavaScript)"]
    B -->|"POST /predict (JSON)"| C["FastAPI Backend"]
    C --> D["Text Preprocessing"]
    D --> E["Tokenization"]
    E --> F["Sequence Padding (maxlen = 50)"]
    F --> G["Trained Bi-GRU Model"]
    G --> H["Emotion Prediction"]
    H --> I["Confidence and Probability Scores"]
    I -->|"JSON Response"| J["Frontend Results Display"]
```

### Component Responsibilities

| Component | Responsibility |
| :--- | :--- |
| **Frontend (`static/`)** | Captures text input (up to 10,000 characters), validates non-empty/readable text, polls `GET /health` for service availability, sends `POST /predict` requests, manages Light/Dark theme state via `localStorage`, and renders animated probability bars. |
| **FastAPI Backend (`main.py`)** | Loads the trained `.keras` model and pickled tokenizer during application `lifespan` startup, serves the frontend at `/` and `/static`, validates payloads with Pydantic, and exposes `/health` and `/predict`. |
| **Text Preprocessing (`preprocess`)** | Lowercases input, removes apostrophes, strips non-alphanumeric characters, normalizes whitespace, and returns HTTP `422` if no valid tokens remain. |
| **Tokenization (`tokenizer.pickle`)** | Maps cleaned words to integer token indices using the fitted Keras `Tokenizer` vocabulary (`num_words = 10000`, `oov_token = "<unk>"`). |
| **Sequence Padding (`pad_sequences`)** | Standardizes variable-length token lists to `Max_sequence_length = 50` using post-padding and post-truncation. |
| **Trained Bi-GRU Model (`BIGRU_model.keras`)** | Computes a 6-class softmax probability distribution over the padded sequence using embedding and bidirectional GRU layers. |

---

## Features

- **Deep Learning Emotion Classification:** Predicts six emotions (`sadness`, `joy`, `love`, `anger`, `fear`, `surprise`) using a trained Bidirectional GRU network.
- **Automated NLP Pipeline:** Applies lowercase regex preprocessing, saved-vocabulary tokenization, and fixed-length (`50` tokens) sequence padding before inference.
- **Confidence & Full Probability Breakdown:** Displays the dominant emotion with its emoji and confidence score alongside horizontal animated probability bars for all six emotions.
- **FastAPI REST API:** Provides validated `POST /predict` inference, `GET /health` model-readiness reporting, CORS middleware, and static frontend serving.
- **Responsive Single-Page UI:** Built with semantic HTML5, CSS3, and Vanilla JavaScript (`static/`) featuring clickable example sentences, a live `0 / 10,000` character counter, `Ctrl/Cmd + Enter` keyboard submission, skeleton loading states, and human-friendly error handling.
- **Light & Dark Theme Toggle:** Minimal navigation bar switch that smoothly transitions between daylight and dark studio palettes and saves the user's choice in `localStorage`.
- **Live Backend Status Indicator:** Polls `GET /health` to indicate whether the service is ready, still loading, or unavailable.

---

## Technology Stack

| Category | Technologies Used |
| :--- | :--- |
| **Programming Language** | Python 3.11+, HTML5, CSS3, JavaScript (ES6+) |
| **Deep Learning** | TensorFlow (`tensorflow-cpu>=2.20.0`), Keras 3 (`keras>=3.15.1`), Bidirectional GRU (`Sequential`) |
| **NLP & Text Processing** | Python Regular Expressions (`re`), Keras `Tokenizer`, `pad_sequences` |
| **Backend & API** | FastAPI, Uvicorn (`uvicorn[standard]`), Pydantic (`BaseModel`, `Field`), `CORSMiddleware`, `StaticFiles`, `FileResponse` |
| **Frontend** | Vanilla HTML5, CSS3 (Custom Properties, Grid, Flexbox), Vanilla JavaScript (Fetch API, `localStorage`) |
| **Data Processing** | NumPy (`numpy>=1.26.0`) |
| **Model Serialization & Storage** | Keras Native Format (`.keras`), HDF5 Backup (`.h5`), Python `pickle`, `h5py` |

---

## Project Structure

```text
.
├── Artifacts/
│   ├── BIGRU_model.keras        # Trained Bi-GRU model loaded by FastAPI at startup
│   ├── BIGRU_model.h5           # Legacy HDF5 copy of the trained model
│   └── tokenizer.pickle         # Fitted Keras Tokenizer saved with pickle
├── docs/
│   ├── cadence-demo.gif             # Animated README walkthrough preview
│   ├── cadence-linkedin-demo.mp4    # Full HD (1440×1080, 60 fps) demo video
│   └── screenshots/
│       ├── home-light.png
│       ├── home-dark.png
│       ├── emotion-prediction.png
│       ├── emotion-probabilities.png
│       └── mobile-view.png
├── static/
│   ├── index.html               # Single-page application markup
│   ├── styles.css               # Light/Dark design tokens, layout, and animations
│   └── app.js                   # API client, state handling, and theme persistence
├── .gitignore                   # Git exclusions (keeps Artifacts/ tracked for deploy)
├── final_clean.ipynb            # Model experimentation and training notebook
├── final_clean_prac.ipynb       # Practice / exploration notebook
├── main.py                      # FastAPI application, preprocessing, and inference routes
├── render.yaml                  # Render Blueprint configuration for deployment
├── requirements.txt             # Python dependencies
└── README.md                    # Project documentation
```

### Key Files

- **`main.py`**: Defines FastAPI lifecycle hooks (`lifespan`) to load `Artifacts/BIGRU_model.keras` and `Artifacts/tokenizer.pickle` once on startup, serves `static/index.html` at `/`, mounts `/static`, and implements `GET /health` and `POST /predict`.
- **`Artifacts/`**: Stores the serialized Bi-GRU model (`BIGRU_model.keras`, `BIGRU_model.h5`) and vocabulary tokenizer (`tokenizer.pickle`).
- **`static/`**: Holds the separated frontend assets (`index.html`, `styles.css`, `app.js`) with a single configurable `API_CONFIG` object at the top of `static/app.js`.
- **`requirements.txt` & `render.yaml`**: Pin compatible TensorFlow/Keras 3 and FastAPI dependencies and configure web service deployment on Render.
- **`docs/`**: Contains the live demo walkthrough ([`cadence-linkedin-demo.mp4`](docs/cadence-linkedin-demo.mp4), [`cadence-demo.gif`](docs/cadence-demo.gif)) and verified UI screenshots (`docs/screenshots/`).

---

## Installation and Setup

### Prerequisites

- Python **3.11 or newer** (required by Keras 3; `render.yaml` specifies `3.11.11`).
- `pip` package manager.

### Local Setup Steps

1. **Clone the repository**

   ```bash
   git clone <your-repository-url>
   cd <repository-folder>
   ```

2. **Create a Python virtual environment**

   ```bash
   python -m venv venv
   ```

3. **Activate the virtual environment**

   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Windows (Command Prompt):**
     ```cmd
     venv\Scripts\activate.bat
     ```
   - **Linux / macOS:**
     ```bash
     source venv/bin/activate
     ```

4. **Install dependencies**

   ```bash
   pip install -r requirements.txt
   ```

5. **Verify model and tokenizer paths**

   Ensure `Artifacts/BIGRU_model.keras` and `Artifacts/tokenizer.pickle` exist relative to the repository root, as configured in `main.py`:

   ```python
   model_path = "Artifacts/BIGRU_model.keras"
   tokenizer_path = "Artifacts/tokenizer.pickle"
   ```

6. **Start the FastAPI server using Uvicorn**

   ```bash
   uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

   *(Wait a few seconds for startup to load TensorFlow, the Bi-GRU model, and the tokenizer into memory.)*

7. **Open the application in your browser**

   - Web UI: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
   - Swagger API Docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## API Documentation

### Health Check

**`GET /health`**

Reports whether the FastAPI server is running and whether both the Bi-GRU model and tokenizer are loaded in memory.

**Example Response (`200 OK`):**

```json
{
  "status": "Server is Running",
  "model_loaded": true
}
```

---

### Emotion Prediction

**`POST /predict`**

Analyzes the submitted text and returns the predicted emotion, confidence score, and probability breakdown across all six classes.

#### Request Body

| Field | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `text` | `string` | Required, length `1`–`10000` | Input sentence or text to classify. |

**Example Request:**

```json
{
  "text": "I just heard the wonderful news and I cannot stop smiling."
}
```

#### Response Body (`200 OK`)

**Example Response (captured from live inference):**

```json
{
  "text": "I just heard the wonderful news and I cannot stop smiling.",
  "predicted_emotion": "joy",
  "confidence": 0.5951589345932007,
  "all_probability": {
    "sadness": 0.0712682455778122,
    "joy": 0.5951589345932007,
    "love": 0.015040842816233635,
    "anger": 0.23547250032424927,
    "fear": 0.04595306143164635,
    "surprise": 0.037106383591890335
  }
}
```

#### Response Field Reference

| Field | Type | Description |
| :--- | :--- | :--- |
| `text` | `string` | Echoes the original submitted text. |
| `predicted_emotion` | `string` | Highest-probability emotion label (`sadness`, `joy`, `love`, `anger`, `fear`, or `surprise`). |
| `confidence` | `float` | Softmax probability (`0.0` to `1.0`) assigned to `predicted_emotion`. |
| `all_probability` | `object` | Mapping from each of the six emotion labels to its predicted probability (`float`). |

#### Supported Emotion Categories

| Label | Emoji | Description |
| :--- | :---: | :--- |
| `sadness` | 😢 | Reflects loss, longing, or quiet heaviness |
| `joy` | 😃 | Reflects warmth, relief, or bright optimism |
| `love` | 💘 | Reflects affection, care, and deep gratitude |
| `anger` | 😡 | Reflects frustration, tension, or sharp hurt |
| `fear` | 😨 | Reflects worry, unease, or anticipation of risk |
| `surprise` | 😲 | Reflects sudden wonder or an unexpected turn |

#### Error Responses

- **`422 Unprocessable Entity`:** Returned when input validation fails or when `preprocess(text)` leaves no alphanumeric characters (`"Please provide meaningful text for emotion analysis."`).
- **`503 Service Unavailable`:** Returned if the model or tokenizer is not loaded in memory yet (`"Model is not Loaded yet. please Try again later"`).

---

## Model Workflow

### Inference Pipeline

1. **User Input:** The user enters text (1 to 10,000 characters) in the frontend composer and triggers analysis.
2. **Text Preprocessing (`preprocess`):** The backend converts text to lowercase, removes apostrophes (`'`), replaces non-alphanumeric characters with spaces, collapses repeated whitespace, and strips leading/trailing spaces.
3. **Tokenization:** The cleaned string is transformed into a list of integer word IDs via `tokenizer_model.texts_to_sequences([clean_text])` (`num_words = 10000`, `oov_token = "<unk>"`).
4. **Sequence Padding:** `pad_sequences` standardizes the sequence length to `50` tokens (`padding="post"`, `truncating="post"`).
5. **Bi-GRU Model Inference:** The padded tensor passes through the saved Keras Sequential network in `Artifacts/BIGRU_model.keras`:
   - `InputLayer` `(batch, 50)`
   - `Embedding(input_dim=10000, output_dim=300)`
   - `Bidirectional(GRU(128, return_sequences=True))`
   - `Dropout(0.5)`
   - `Bidirectional(GRU(64))`
   - `Dropout(0.5)`
   - `Dense(6, activation="softmax")`
6. **Probability Extraction:** The softmax layer outputs six floating-point probabilities summing to approximately `1.0`, zipped with `emotions_label`.
7. **Top Emotion Selection:** `np.argmax` selects the emotion label with the highest probability as `predicted_emotion` and extracts its score as `confidence`.
8. **Frontend Display:** The UI renders the predicted emotion card and sorts all six probabilities into animated horizontal bars.

### Why a Bidirectional GRU?

In natural language, emotional meaning often depends on context from both earlier and later words in a sentence (for example, negation, qualifiers, or delayed reveals such as *"I thought I would fail, until I saw the final result"*). A standard unidirectional recurrent network reads tokens strictly left-to-right. A **Bidirectional GRU** processes the sequence in both forward and backward directions simultaneously, combining context before and after each word while using gating mechanisms to retain relevant long-range dependencies more efficiently than a plain RNN.

---

## Future Improvements

The items below represent potential future enhancements and are **not** currently implemented:

- **Automated Test Suite:** Add `pytest` API tests (using FastAPI `TestClient`) and Playwright end-to-end UI tests in CI.
- **Unicode & Emoji Preservation:** Enhance text preprocessing and tokenization to retain non-ASCII scripts and expressive emojis.
- **Session History & Export:** Allow users to compare or export multiple analyzed reflections locally in JSON or CSV format without server-side persistence.
- **Containerization:** Add a `Dockerfile` for reproducible local and cloud deployments across memory-constrained environments.
- **Batch Analysis Endpoint:** Support analyzing multi-line journal entries or multiple sentences in a single request.
