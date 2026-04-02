/* ============================================
   URL SHORTENER - GOLANG BACKEND
   ============================================
   - Simple URL shortener using net/http
   - No heavy frameworks, pure Go standard library
   - Beginner friendly with detailed comments
============================================ */

package main

/* ============================================
   IMPORTS
   ============================================
   - encoding/json: For parsing and creating JSON
   - math/rand: For generating random short codes
   - time: For timestamps
   - net/http: For HTTP server and routing
   - net/url: For URL validation
   - strings: For string manipulation
   - sync: For thread-safe operations
============================================ */
import (
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

/* ============================================
   GLOBAL VARIABLES
   ============================================
   - urlStore: In-memory storage for URLs
   - mu: Mutex for thread-safe operations
   - baseURL: The base URL for shortened links
============================================ */

// URL struct represents a shortened URL entry
// Stores both the original URL and its shortened code
type URL struct {
	OriginalURL string    `json:"original_url"` // The full original URL
	ShortCode   string    `json:"short_code"`   // The 6-character short code
	CreatedAt   time.Time `json:"created_at"`   // Timestamp when created
}

// URLStore struct holds the in-memory URL storage
// Uses a map with mutex for thread-safe operations
type URLStore struct {
	urls map[string]URL // Map of short code to URL struct
	mu   sync.RWMutex   // Read-write mutex for thread safety
}

// Global URL store instance
var store *URLStore

/* ============================================
   HELPER FUNCTIONS
   ============================================ */

func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

func getBaseURL(r *http.Request) string {
	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	} else if proto := r.Header.Get("X-Forwarded-Proto"); proto != "" {
		scheme = proto
	}
	return fmt.Sprintf("%s://%s", scheme, r.Host)
}

// init function runs before main
// Initializes the URL store and seeds random number generator
func init() {
	// Initialize the URL store
	store = &URLStore{
		urls: make(map[string]URL),
	}

	// Seed random number generator for short code generation
	// Uses current time to ensure different codes each run
	rand.Seed(time.Now().UnixNano())
}

// generateShortCode creates a random 6-character alphanumeric code
// Returns a string like "abc123" or "xyz789"
// Uses lowercase letters and digits for readability
func generateShortCode() string {
	// Character set for short codes
	// Mix of lowercase letters and digits (no confusing chars like 0/O, 1/l)
	const charset = "abcdefghijkmnpqrstuvwxyz23456789"

	// Create a byte slice to hold the code
	code := make([]byte, 6)

	// Generate 6 random characters
	for i := range code {
		// Pick a random character from the charset
		// rand.Intn(len(charset)) returns 0 to len(charset)-1
		code[i] = charset[rand.Intn(len(charset))]
	}

	// Return as string
	return string(code)
}

// isValidURL checks if a string is a valid URL
// Returns true if the URL has a valid scheme and host
func isValidURL(str string) bool {
	// Parse the URL string
	// If parsing fails, it's not a valid URL
	parsedURL, err := url.Parse(str)
	if err != nil {
		return false
	}

	// Check if URL has a valid scheme (http or https)
	scheme := strings.ToLower(parsedURL.Scheme)
	if scheme != "http" && scheme != "https" {
		return false
	}

	// Check if URL has a host
	// A valid URL must have a host (e.g., example.com)
	if parsedURL.Host == "" {
		return false
	}

	// URL is valid
	return true
}

// enableCORS adds CORS headers to the response
// This allows the frontend to make requests to this API
// even if they're served from a different origin
func enableCORS(w *http.ResponseWriter) {
	// Access the ResponseWriter through pointer
	rw := *w

	// Allow all origins (for development)
	// In production, you'd want to restrict this to your frontend domain
	rw.Header().Set("Access-Control-Allow-Origin", "*")

	// Allow these HTTP methods
	rw.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

	// Allow these headers
	rw.Header().Set("Access-Control-Allow-Headers", "Content-Type")
}

// ============================================
// REQUEST/RESPONSE STRUCTS
// ============================================

// ShortenRequest represents the JSON body for POST /api/shorten
// Example: { "url": "https://example.com/long/path" }
type ShortenRequest struct {
	URL string `json:"url"` // The URL to shorten
}

// ShortenResponse represents the JSON response for POST /api/shorten
// Example: { "short_url": "http://localhost:8080/abc123" }
type ShortenResponse struct {
	ShortURL string `json:"short_url"` // The shortened URL
}

// ErrorResponse represents an error JSON response
// Example: { "error": "Invalid URL provided" }
type ErrorResponse struct {
	Error string `json:"error"` // Error message
}

/* ============================================
   HTTP HANDLERS
   ============================================ */

// handleShorten handles POST /api/shorten
// Creates a new shortened URL from the provided URL
//
// Request body:
//
//	{"url": "https://example.com/very/long/path"}
//
// Response:
//
//	{"short_url": "http://localhost:8080/abc123"}
func handleShorten(w http.ResponseWriter, r *http.Request) {
	// Enable CORS for this request
	enableCORS(&w)

	// Only allow POST method
	// Return 405 Method Not Allowed for other methods
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Method not allowed"})
		return
	}

	// Parse JSON request body
	// Create decoder and decode into ShortenRequest struct
	var req ShortenRequest
	decoder := json.NewDecoder(r.Body)

	// Decode JSON and check for errors
	err := decoder.Decode(&req)
	if err != nil {
		// Invalid JSON
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Invalid JSON format"})
		return
	}

	// Trim whitespace from URL
	req.URL = strings.TrimSpace(req.URL)

	// Check if URL is empty
	if req.URL == "" {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "URL cannot be empty"})
		return
	}

	// Add https:// if no scheme provided
	// Many users paste URLs without http:// or https://
	if !strings.HasPrefix(req.URL, "http://") && !strings.HasPrefix(req.URL, "https://") {
		req.URL = "https://" + req.URL
	}

	// Validate the URL
	// Must have valid scheme and host
	if !isValidURL(req.URL) {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Invalid URL provided"})
		return
	}

	// Generate unique short code
	// Keep generating until we find one that doesn't exist
	var shortCode string
	for {
		shortCode = generateShortCode()

		// Check if code already exists
		store.mu.RLock()
		_, exists := store.urls[shortCode]
		store.mu.RUnlock()

		// If code doesn't exist, we're good
		if !exists {
			break
		}
		// Otherwise, generate another code
		// (This is extremely unlikely with 6 characters)
	}

	// Create URL struct
	newURL := URL{
		OriginalURL: req.URL,
		ShortCode:   shortCode,
		CreatedAt:   time.Now(),
	}

	// Store in memory
	store.mu.Lock()
	store.urls[shortCode] = newURL
	store.mu.Unlock()

	// Create full short URL using request host
	shortURL := fmt.Sprintf("%s/%s", getBaseURL(r), shortCode)

	// Send JSON response
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(ShortenResponse{ShortURL: shortURL})

	// Log the shortening action (optional, for debugging)
	fmt.Printf("Shortened: %s -> %s\n", req.URL, shortURL)
}

// handleGetURL handles GET /api/{code}
// Returns the original URL for a given short code
//
// Response (success):
//
//	{"original_url": "https://example.com/long/path", "short_code": "abc123"}
//
// Response (not found):
//
//	Status: 404 Not Found
func handleGetURL(w http.ResponseWriter, r *http.Request) {
	// Enable CORS
	enableCORS(&w)

	// Only allow GET method
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Method not allowed"})
		return
	}

	// Extract short code from URL path
	// Path format: /api/{code}
	path := r.URL.Path

	// Remove "/api/" prefix
	// strings.TrimPrefix removes the prefix if it exists
	shortCode := strings.TrimPrefix(path, "/api/")

	// Validate short code format
	// Should be exactly 6 alphanumeric characters
	if len(shortCode) != 6 {
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Invalid short code"})
		return
	}

	// Look up the short code in our store
	store.mu.RLock()
	urlData, exists := store.urls[shortCode]
	store.mu.RUnlock()

	// Check if code exists
	if !exists {
		w.WriteHeader(http.StatusNotFound)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "Short URL not found"})
		return
	}

	// Return the original URL
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)

	// Encode and send response
	response := map[string]string{
		"original_url": urlData.OriginalURL,
		"short_code":   urlData.ShortCode,
	}
	json.NewEncoder(w).Encode(response)
}

// handleRedirect handles GET /{code}
// Redirects the user to the original URL
//
// If found: HTTP 302 Redirect to original URL
// If not found: HTTP 404 Not Found
func handleRedirect(w http.ResponseWriter, r *http.Request) {
	// Extract short code from URL path
	// Path format: /{code}
	path := r.URL.Path

	// Remove leading slash
	shortCode := strings.TrimPrefix(path, "/")

	// Skip if it's an API request or static file
	if shortCode == "api" || strings.Contains(shortCode, ".") {
		// Let the file server handle this
		return
	}

	// Validate short code format
	if len(shortCode) != 6 {
		http.NotFound(w, r)
		return
	}

	// Look up the short code
	store.mu.RLock()
	urlData, exists := store.urls[shortCode]
	store.mu.RUnlock()

	// If not found, return 404
	if !exists {
		http.NotFound(w, r)
		return
	}

	// Redirect to the original URL
	// Using HTTP 302 Found (temporary redirect)
	// Use http.StatusMovedPermanently (301) for permanent redirects
	http.Redirect(w, r, urlData.OriginalURL, http.StatusFound)

	// Log the redirect (optional)
	fmt.Printf("Redirected: %s/%s -> %s\n", getBaseURL(r), shortCode, urlData.OriginalURL)
}

// handleHome serves the frontend HTML file
// This is the main page that users see
func handleHome(w http.ResponseWriter, r *http.Request) {
	// Only serve on root path
	if r.URL.Path != "/" {
		// Let static file server handle other paths
		return
	}

	// Serve the index.html file from the frontend directory
	// This is the main entry point for the URL shortener UI
	http.ServeFile(w, r, "../frontend/index.html")
}

// handlerAPI handles all API requests
// This function routes API calls to the appropriate handlers
func handlerAPI(w http.ResponseWriter, r *http.Request) {
	// Get the path without /api prefix
	path := r.URL.Path

	// Route based on path
	switch {
	case path == "/api/shorten" && r.Method == http.MethodPost:
		// POST /api/shorten - Create short URL
		handleShorten(w, r)
	case strings.HasPrefix(path, "/api/") && r.Method == http.MethodGet:
		// GET /api/{code} - Get original URL
		handleGetURL(w, r)
	default:
		// 404 Not Found for unknown API paths
		w.WriteHeader(http.StatusNotFound)
		json.NewEncoder(w).Encode(ErrorResponse{Error: "API endpoint not found"})
	}
}

// ============================================
// MAIN FUNCTION
// ============================================

func main() {
	// Display startup message
	fmt.Println("================================================")
	fmt.Println("  URL Shortener Backend - Go")
	fmt.Println("================================================")
	fmt.Println()

	// Register HTTP handlers
	// HandleFunc registers a handler function for a given path

	// Root path - serve frontend
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path

		// Root path - serve index.html
		if path == "/" {
			handleHome(w, r)
			return
		}

		// API paths - let the API handler deal with it
		if strings.HasPrefix(path, "/api/") {
			return // Let http.HandleFunc("/api/", handlerAPI) handle it
		}

		// Check if it's a short code (6 alphanumeric chars)
		shortCode := strings.TrimPrefix(path, "/")
		if len(shortCode) == 6 && isAlphanumeric(shortCode) {
			handleRedirect(w, r)
			return
		}

		// Otherwise serve static files
		fs := http.FileServer(http.Dir("../frontend"))
		fs.ServeHTTP(w, r)
	})

	// API endpoints
	http.HandleFunc("/api/", handlerAPI)

	// Server address
	addr := getEnv("ADDR", ":8080")
	fmt.Println("  Server running at:", addr)
	fmt.Println("================================================")
	fmt.Println()

	// Start the HTTP server
	// ListenAndServe starts an HTTP server on port 8080
	// It blocks until the server is stopped
	err := http.ListenAndServe(addr, nil)
	if err != nil {
		// If server fails to start, print error and exit
		fmt.Printf("Server error: %v\n", err)
	}
}

// isAlphanumeric checks if a string contains only letters and numbers
// Used to validate short codes
func isAlphanumeric(s string) bool {
	for _, c := range s {
		// Check if character is letter or digit
		if !((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')) {
			return false
		}
	}
	return true
}
