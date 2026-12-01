"""Entry point for running the backend locally."""


from app import create_app

app = create_app()

if __name__ == "__main__":
    # Port 5001 avoids the AirPlay conflict on port 5000 on newer Macs.
    app.run(debug=True, port=5001)