# F1 3D Car Simulation

A robust, web-based 3D simulation of Formula 1 races based on real-world telemetry data. This project fetches telemetry via FastF1 (Python/FastAPI) and renders the race seamlessly using a modern frontend (Next.js, React Three Fiber).

## Features

- **3D Track Geometry**: Accurate, 1:1 replica of real-world F1 circuits, synchronizing 2D minimaps with 3D track paths.
- **Realistic Telemetry Simulation**: Cars behave precisely according to historical telemetry, featuring linear interpolation for smooth car movement tracking over time.
- **Dynamic Camera Systems**: Seamless transitions between dynamic chase cameras and static, high-angle isometric isometric cameras.
- **Performance Optimized**: Maintains consistent 60fps utilizing optimized React Three Fiber rendering loops and buffered geometry for progressive racing paths.
- **Scalable Architecture**: Flexible backend based on FastAPI, paired with a Next.js App Router front end.

## Architecture & Tech Stack

**Frontend**:
- Framework: Next.js (TypeScript, tailwind CSS)
- 3D Rendering engine: React Three Fiber, Three.js
- Styling: Tailwind CSS

**Backend**:
- Framework: Python with FastAPI
- Data Fetching: FastF1 for importing historical race data.
- Setup: Pydantic models, uvicorn

## Setup Instructions

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   source venv/Scripts/activate # Windows
   # source venv/bin/activate # Mac/Linux
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy `.env.example` to `.env` and fill it in (if applicable):
   ```bash
   cp .env.example .env
   ```
5. Start the backend:
   ```bash
   uvicorn main:app --reload
   ```

### 2. Frontend Setup

1. Navigate to the frontend workspace (e.g. `frontend/opensource-compass-frontend`):
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` to view the running app.

## Project Structure
- `/backend`: The FastAPI application fetching the historical F1 data.
- `/frontend`: The Next.js 3D implementation displaying the visual output.
- `start-backend.bat` & `start-frontend.bat`: Shortcut scripts to launch individual services.

## License

MIT License
