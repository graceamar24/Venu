"""Entry point for running the backend locally and on Vercel."""

import os
import sys

# Make the backend folder importable when running on Vercel.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app

app = create_app()

if __name__ == "__main__":
    # Port 5001 avoids the AirPlay conflict on port 5000 on newer Macs.
    app.run(debug=True, port=5001)