"""Entry point for running the backend locally."""

from dotenv import load_dotenv

from app import create_app

# Load API keys and settings from the local .env file (never committed).
load_dotenv()

app = create_app()

if __name__ == "__main__":
    # Port 5001 avoids the AirPlay conflict on port 5000 on newer Macs.
    app.run(debug=True, port=5001)
