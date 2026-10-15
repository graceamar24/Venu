"""Shared exception for problems talking to outside APIs."""


class ExternalAPIError(Exception):
    """Raised when Ticketmaster or setlist.fm cannot give us a usable answer.

    Attributes:
        message: Human readable description of what went wrong.
        status_code: HTTP status the Flask route should send back.
    """

    def __init__(self, message, status_code=502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
