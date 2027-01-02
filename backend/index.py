"""Entry point for the backend.

Local dev:   python index.py
Production:  gunicorn index:app   (Render uses this)

`app` is defined at module level so gunicorn can import it as `index:app`.
"""

import os
import sys

from dotenv import load_dotenv

# Make the backend folder importable regardless of where it is launched from.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Load .env for local development. On Render there is no .env file and the
# environment variables are provided by the dashboard, so this is a no-op.
load_dotenv()

from app import create_app  # noqa: E402

app = create_app()

if __name__ == "__main__":
    # Port 5001 avoids the AirPlay conflict on port 5000 on newer Macs.
    app.run(debug=True, port=5001)
