# AI Sales Discovery Assistant

This project is an intelligent sales discovery assistant that helps users understand their needs and recommends solutions across different categories. It features a modern, premium web UI built with Vanilla CSS and a powerful Python backend using FastAPI and DeepSeek-V3.2 via SambaNova.

## Project Structure

The project has been upgraded from a Streamlit-only application to a fully decoupled architecture for a premium, fast, and highly customizable user experience.

- `api/main.py`: The FastAPI server that handles the chat logic, AI streaming, and serves the frontend.
- `frontend/`: Contains the custom web application.
  - `index.html`: The structural layout of the chat interface.
  - `style.css`: Custom animations and glassmorphism styling.
  - `app.js`: Logic for chat history, streaming responses, and DOM updates.
- `main.py` (Legacy): The older Streamlit version of the application.

## Prerequisites

Make sure you have an active SambaNova API key. Create a `.env` file in the root directory and add your key:

```env
SAMBANOVA_API_KEY=your_api_key_here
```

## How to Run the Project (Recommended)

To run the modern, high-performance web application:

1. **Install Dependencies**:
   Ensure you have the required Python packages installed:
   ```bash
   pip install fastapi uvicorn langchain-google-genai python-dotenv
   ```

2. **Start the Backend Server**:
   Run the FastAPI application using Uvicorn:
   ```bash
   uvicorn api.main:app --port 8000 --reload
   ```

3. **Open the Application**:
   Open your web browser and navigate to:
   - [http://localhost:8000](http://localhost:8000)

## How to Run the Legacy Version

If you wish to run the original Streamlit prototype:

1. Start the Streamlit server:
   ```bash
   streamlit run main.py
   ```
2. The application will automatically open in your browser, typically at `http://localhost:8501`.

## How to Deploy to Vercel

The project is configured for seamless deployment to Vercel:

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Deploy**:
   Run the following command in the project root:
   ```bash
   vercel
   ```

3. **Configure Environment Variables**:
   In your Vercel project settings, add the following environment variable:
   - `SAMBANOVA_API_KEY`: Your SambaNova API Key.

4. **Exclude Legacy Files**:
   The deployment automatically excludes `main.py` and local environment files using the `.vercelignore` file.
