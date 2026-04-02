# F1 3D Car Simulation

A full-stack 3D Formula 1 simulation web application that allows users to visualize real F1 telemetry data in an interactive 3D environment. This project retrieves real telemetry data (X, Y, Z coordinates, and speed) of fastest laps from any historical F1 race using `fastf1`, and uses an AI-powered natural language query feature to get the context and specific parameters.

## Features

- **Natural Language Search:** Uses Google's Generative AI (Gemini) to parse user queries (e.g., "Verstappen vs Hamilton Abu Dhabi 2021") to automatically identify the year, track, and drivers, alongside generating a thrilling historical summary of their battle.
- **Real Telemetry Data:** Integrates with the `fastf1` Python library to retrieve actual telemetry data consisting of track positions (X, Y, Z) and car speeds for requested drivers' fastest laps.
- **3D Visualization:** Employs a Next.js frontend with React Three Fiber to render paths and car representations accurately within a 3D space, capturing real driving lines.
- **FastAPI Backend:** A lightweight and performant FastAPI backend to act as the intermediary between FastF1, the LLM, and the user interface.

## Project Structure

- `backend/`: FastF1 and FastAPI backend responsible for LLM querying and telemetry extraction.
- `frontend/`: Next.js & React Three Fiber frontend for dynamic 3D rendering of the tracks and racing lines.

## Backend Setup

1. Navigate to the `backend/` directory.
2. Create a virtual environment and activate it:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows use: .venv\Scripts\activate
   ```
3. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up your `.env` file with your Google API Key:
   ```env
   GOOGLE_API_KEY="your-gemini-api-key"
   ```
5. Run the FastAPI development server:
   ```bash
   uvicorn main:app --reload
   ```
   The backend will be available at `http://localhost:8000`.

## API Endpoints

- `POST /api/search`: Parses a natural language query into structured JSON (`year`, `track_name`, `driver_1_code`, `driver_2_code`, and `summary`).
- `POST /api/telemetry`: Retrieves the fastest lap X, Y, Z, and Speed telemetry for two specified drivers at a given race.
- `GET /health`: Checks if the backend is running.
