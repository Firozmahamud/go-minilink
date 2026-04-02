# URL Shortener - Go Backend + Modern Frontend

A complete URL shortener web application with a Go (Golang) backend and a modern React frontend.

## Features

- **Backend (Go)**:
  - RESTful API with net/http (no frameworks)
  - In-memory URL storage
  - 6-character random short codes
  - CORS enabled for frontend integration
  - Serves frontend files

- **Frontend (Modern UI)**:
  - Clean, modern design with gradient background
  - URL shortening with copy functionality
  - QR code generation for each short URL
  - History of last 5 URLs (localStorage)
  - Fully responsive design
  - Loading animations and error handling

## Project Structure

```
E:\AI\url_shortner\
├── backend/                    # Go backend
│   ├── main.go               # Main server file
│   └── go.mod                # Go module file
│
├── frontend/                  # Frontend files
│   ├── index.html           # Main HTML file
│   ├── css/
│   │   └── style.css        # All styles
│   ├── js/
│   │   └── script.js        # Frontend logic
│   └── assets/
│       ├── logo.svg         # Brand logo
│       └── favicon.svg      # Tab icon
│
└──README.md                  # This file
```

## Requirements

- **Go** 1.16 or higher ([Install Go](https://golang.org/doc/install))
- **Web browser** (Chrome, Firefox, Safari, or Edge)

## How to Run

### 1. Start the Backend Server

Navigate to the backend directory and run:

```bash
cd backend
go run main.go
```

Or build and run the compiled binary:

```bash
cd backend
go build -o urlshortener
./urlshortener
```

The server will start on **http://localhost:8080**

### 2. Open in Browser

Open your web browser and visit:

```
http://localhost:8080
```

### 3. Shorten a URL

1. Paste a long URL in the input field
2. Click "Shorten URL"
3. Copy the shortened URL or generate a QR code

## API Endpoints

### POST /api/shorten

Create a new shortened URL.

**Request:**
```json
{
  "url": "https://example.com/very/long/path"
}
```

**Response:**
```json
{
  "short_url": "http://localhost:8080/abc123"
}
```

### GET /api/{code}

Get the original URL for a short code.

**Response (success):**
```json
{
  "original_url": "https://example.com/very/long/path",
  "short_code": "abc123"
}
```

**Response (not found):**
```json
{
  "error": "Short URL not found"
}
```

### GET /{code}

Redirect to the original URL.

- If found: HTTP 302 redirect to original URL
- If not found: HTTP 404 Not Found

## Frontend Features

### URL Shortening
- Input validation (checks for valid URL format)
- Automatically adds https:// if missing
- Loading spinner during API call
- Error messages for invalid URLs

### Copy Functionality
- One-click copy to clipboard
- Fallback methods for different browsers
- Toast notification on successful copy
- Works on file:// and http:// protocols

### QR Code Generation
- Generate QR code for any short URL
- Modal popup with QR code display
- Download QR code as PNG image
- Works with any QR scanner app

### History
- Stores last 5 shortened URLs
- Persisted in localStorage
- Each item has copy and QR code buttons
- Responsive design

## Configuration

### Change Server Port

Edit `backend/main.go` and change the `addr` variable:

```go
addr := ":3000"  // Change from :8080 to :3000
```

### Change Base URL

Edit `backend/main.go` and change the `baseURL` variable:

```go
var baseURL = "https://yourdomain.com"
```

### Change History Limit

Edit `frontend/js/script.js` and change the constant:

```javascript
const MAX_HISTORY_ITEMS = 10;  // Change from 5 to 10
```

## Troubleshooting

### "Connection refused" error

Make sure the Go server is running:
```bash
cd backend
go run main.go
```

### CORS errors

The backend is configured to allow all origins for development. For production, update the `enableCORS` function in `main.go` to restrict to your domain.

### QR code not scanning

- Make sure you're scanning the correct URL
- QR codes are generated using a reliable library
- Try downloading the QR code as PNG and scanning from there

### URLs not shortening

- Check the browser console for errors
- Make sure the backend is running on port 8080
- Try restarting the backend server

## Development

### Adding New Features

1. **Backend**: Add new handlers in `backend/main.go`
2. **Frontend**: Add new functions in `frontend/js/script.js`
3. **Styling**: Edit `frontend/css/style.css`

### Testing the API

Using curl:

```bash
# Shorten a URL
curl -X POST http://localhost:8080/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Get original URL
curl http://localhost:8080/api/abc123
```

## License

This project is for educational purposes. Feel free to use and modify.

## Author

Created as a demonstration of building a full-stack URL shortener with Go and modern web technologies.

## Credits

- QR Code generation: [QRCode.js](https://davidshimjs.github.io/qrcodejs/)
- Font: [Poppins](https://fonts.google.com/specimen/Poppins) by Google Fonts
