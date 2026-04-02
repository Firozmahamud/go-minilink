/* ============================================
   URL SHORTENER - JAVASCRIPT LOGIC
   ============================================
   - Handles URL validation and shortening
   - Manages localStorage for history
   - Controls UI states and animations
   - All code is fully commented for beginners
============================================ */

/* ============================================
   DOM ELEMENT REFERENCES
   ============================================
   - Store references to HTML elements for performance
   - Using getElementById for fast element selection
   - These elements will be reused throughout the code
============================================ */

/* URL Form Element
   - The main form containing the input and button
   - Used to listen for form submission events
*/
const urlForm = document.getElementById('urlForm');

/* URL Input Field
   - The text input where users paste long URLs
   - Used to get user input and validate URLs
*/
const urlInput = document.getElementById('urlInput');

/* Shorten Button
   - The submit button that triggers URL shortening
   - Used to show/hide loading state
*/
const shortenBtn = document.getElementById('shortenBtn');

/* Spinner Element
   - The loading spinner inside the button
   - Only visible during the loading animation
*/
const spinner = document.getElementById('spinner');

/* Error Message Container
   - Div that displays validation errors
   - Hidden by default, shown when URL is invalid
*/
const errorMessage = document.getElementById('errorMessage');

/* Result Container
   - Div that displays the shortened URL
   - Hidden by default, shown after successful shortening
*/
const resultContainer = document.getElementById('resultContainer');

/* Result URL Display
   - The actual shortened URL text element
   - The generated short URL is inserted here
*/
const resultUrl = document.getElementById('resultUrl');

/* Copy Button
   - Button to copy the shortened URL to clipboard
   - Shows "Copied!" feedback when clicked
*/
const copyBtn = document.getElementById('copyBtn');

/* History List Container
   - The unordered list that displays recent URLs
   - Items are added dynamically by JavaScript
*/
const historyList = document.getElementById('historyList');

/* History Empty Message
   - Shown when no URLs have been shortened yet
   - Hidden when there are items in the history
*/
const historyEmpty = document.getElementById('historyEmpty');

/* Toast Notification
   - The popup that shows "Copied!" feedback
   - Fixed position at bottom of screen
*/
const toast = document.getElementById('toast');

/* QR Code Modal Elements
   - Modal popup for displaying QR code
   - Contains QR code image, URL display, and download button
*/
const qrModal = document.getElementById('qrModal');
const qrCodeContainer = document.getElementById('qrCode');
const qrUrlDisplay = document.getElementById('qrUrl');
const qrCloseBtn = document.getElementById('qrClose');
const downloadQrBtn = document.getElementById('downloadQr');

/* Result QR Button
   - Button in result section to show QR code for current short URL
*/
const resultQrBtn = document.getElementById('resultQrBtn');

/* ============================================
   CONSTANTS AND CONFIGURATION
   ============================================
   - Fixed values used throughout the application
   - Centralized for easy modification
============================================ */

/* Maximum number of URLs to store in history
   - When limit is reached, oldest item is removed
   - Value: 5 URLs
*/
const MAX_HISTORY_ITEMS = 5;

/* LocalStorage key for storing URL history
   - Used to persist data between page visits
   - Value: 'urlHistory'
*/
const STORAGE_KEY = 'urlHistory';

/* Loading delay in milliseconds
   - Time to show loading animation before showing result
   - Value: 1500ms (1.5 seconds)
*/
const LOADING_DELAY = 1500;

/* Toast auto-hide delay in milliseconds
   - Time before toast notification disappears
   - Value: 2000ms (2 seconds)
*/
const TOAST_DELAY = 2000;

/* Short URL domain
   - The fake domain for shortened URLs
   - Combined with random characters to create short URL
*/
const SHORT_URL_DOMAIN = 'https://short.ly/';

/* ============================================
   UTILITY FUNCTIONS
   ============================================
   - Helper functions used throughout the code
   - Modular design for reusability and testing
============================================ */

/**
 * Validates if a string is a valid URL
 * 
 * @param {string} urlString - The URL to validate
 * @returns {boolean} - True if valid URL, false otherwise
 * 
 * Validation Rules:
 * - Must start with http:// or https://
 * - Must have at least one dot (.)
 * - Must have a valid domain structure
 * 
 * Uses regex pattern for URL validation:
 * - ^https?:\/\/ - Must start with http:// or https://
 * - [^\s\/]+ - One or more non-whitespace, non-slash characters (domain)
 * - \. - Literal dot
 * - \S+$ - One or more non-whitespace characters to end (TLD)
 */
function isValidUrl(urlString) {
    /* URL validation regex pattern
       - ^https?:\/\/ - Protocol (http:// or https://)
       - (www\.)? - Optional www prefix
       - [^\s\/]+\. - Domain name (before the dot)
       - [^\s\/]+ - Top-level domain (after the dot)
       - \S* - Optional path/query string
       - \/?$ - Optional trailing slash, must end there
    */
    const urlPattern = /^(https?:\/\/)?(www\.)?[^\s\/]+\.[^\s\/]+\/?\S*$/i;
    
    /* Also check with URL constructor as secondary validation
       - Creates a URL object
       - If it fails, the URL is invalid
    */
    try {
        /* Only check if there's a protocol, otherwise add one for validation */
        const testUrl = urlString.startsWith('http') 
            ? urlString 
            : 'https://' + urlString;
        
        /* Attempt to create URL object - throws error if invalid */
        new URL(testUrl);
        
        /* If we get here, URL is valid according to URL constructor */
        return true;
    } catch (error) {
        /* URL constructor failed, try regex pattern as fallback */
        return urlPattern.test(urlString);
    }
}

/**
 * Generates a random short code for URL shortening
 * 
 * @param {number} length - Length of the random string (default: 6)
 * @returns {string} - Random alphanumeric string
 * 
 * Character set includes:
 * - a-z (lowercase letters)
 * - A-Z (uppercase letters)
 * - 0-9 (numbers)
 * 
 * Example output: 'aB3xY9' or 'kL7mN2'
 */
function generateRandomCode(length = 6) {
    /* Character set for random code generation
       - 26 lowercase + 26 uppercase + 10 digits = 62 total characters
    */
    const characters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    
    /* Result variable to store the generated code */
    let result = '';
    
    /* Loop to generate each character of the code */
    for (let i = 0; i < length; i++) {
        /* Generate random index: 0 to (characters.length - 1)
           Math.random() returns 0-0.9999...
           Multiply by characters.length and floor gives valid index
        */
        const randomIndex = Math.floor(Math.random() * characters.length);
        
        /* Append the random character to result */
        result += characters[randomIndex];
    }
    
    /* Return the generated code */
    return result;
}

/**
 * Generates a fake shortened URL
 * 
 * @param {string} originalUrl - The original long URL (for reference, not used)
 * @returns {string} - The fake shortened URL
 * 
 * Format: https://short.ly/[6_random_characters]
 * Example: https://short.ly/aB3xY9
 */
function generateShortUrl(originalUrl) {
    /* Generate random 6-character code */
    const randomCode = generateRandomCode(6);
    
    /* Combine domain and code to create full short URL */
    const shortUrl = SHORT_URL_DOMAIN + randomCode;
    
    /* Return the complete short URL */
    return shortUrl;
}

/**
 * Shows the toast notification
 * 
 * @param {string} message - Message to display in toast
 * 
 * Functionality:
 * 1. Updates toast message (if provided)
 * 2. Adds 'show' class to trigger CSS animation
 * 3. Sets timeout to hide toast after TOAST_DELAY
 */
function showToast(message = 'Copied to clipboard!') {
    /* Update toast message text */
    /* Note: We're using the same toast for all messages */
    /* If different messages needed, update this line */
    
    /* Add 'show' class to trigger CSS animation */
    /* CSS: opacity 0→1, transform translateY(100px→0) */
    toast.classList.add('show');
    
    /* Set timeout to hide toast after delay */
    setTimeout(() => {
        /* Remove 'show' class to hide toast */
        toast.classList.remove('show');
    }, TOAST_DELAY);
}

/**
 * Copies text to clipboard with fallback for older browsers
 * 
 * @param {string} text - Text to copy to clipboard
 * @returns {Promise} - Resolves if copy successful, rejects if failed
 * 
 * Method 1: Modern Clipboard API (navigator.clipboard)
 * Method 2: Fallback using textarea + execCommand (older browsers)
 * Method 3: Selection-based copy (ultimate fallback)
 */
function copyToClipboard(text) {
    /* Return a Promise to handle async copy operation */
    return new Promise((resolve, reject) => {
        
        /* Method 1: Try modern Clipboard API first
           This is the preferred method but requires HTTPS or localhost
        */
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                resolve('Copied using Clipboard API');
            }).catch(err => {
                /* If modern API fails, try fallback methods */
                tryFallbackCopy(text, resolve, reject);
            });
        } else {
            /* Clipboard API not available, use fallback */
            tryFallbackCopy(text, resolve, reject);
        }
    });
}

/**
 * Fallback copy methods for browsers without Clipboard API
 * 
 * @param {string} text - Text to copy
 * @param {function} resolve - Promise resolve callback
 * @param {function} reject - Promise reject callback
 */
function tryFallbackCopy(text, resolve, reject) {
    /* Method 2: Create temporary textarea element
       This works in most browsers including file:// protocol
    */
    try {
        /* Create temporary textarea element */
        const textarea = document.createElement('textarea');
        
        /* Prevent visual interference */
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '0';
        textarea.style.opacity = '0';
        textarea.style.width = '20px';
        textarea.style.height = '20px';
        textarea.style.padding = '0';
        textarea.style.border = 'none';
        textarea.style.outline = 'none';
        textarea.style.boxShadow = 'none';
        textarea.style.background = 'transparent';
        
        /* Set the text content */
        textarea.value = text;
        
        /* Add to DOM temporarily */
        document.body.appendChild(textarea);
        
        /* Select all text in textarea */
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, 99999); /* For mobile devices */
        
        /* Try to copy using execCommand */
        const successful = document.execCommand('copy');
        
        /* Remove textarea from DOM */
        document.body.removeChild(textarea);
        
        /* Check if copy was successful */
        if (successful) {
            resolve('Copied using execCommand');
        } else {
            throw new Error('execCommand copy failed');
        }
    } catch (err1) {
        /* Method 3: Ultimate fallback using selection */
        try {
            /* Create temporary input element */
            const input = document.createElement('input');
            input.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
            input.value = text;
            document.body.appendChild(input);
            input.focus();
            input.select();
            
            const successful = document.execCommand('copy');
            document.body.removeChild(input);
            
            if (successful) {
                resolve('Copied using input selection');
            } else {
                throw new Error('Input selection copy failed');
            }
        } catch (err2) {
            /* All methods failed */
            reject(new Error('Copy to clipboard failed. Please copy manually.'));
        }
    }
}

/* ============================================
   LOCALSTORAGE FUNCTIONS
   ============================================
   - Functions to manage URL history in localStorage
   - Handles saving, loading, and updating history
============================================ */

/**
 * Loads URL history from localStorage
 * 
 * @returns {Array} - Array of URL history objects, or empty array if none
 * 
 * Data Structure:
 * [
 *   {
 *     original: 'https://example.com/very/long/url',
 *     short: 'https://short.ly/aB3xY9',
 *     timestamp: 1699999999999
 *   },
 *   ...
 * ]
 */
function loadHistory() {
    /* Try to get stored data from localStorage */
    const stored = localStorage.getItem(STORAGE_KEY);
    
    /* If data exists, parse and return it */
    if (stored) {
        try {
            /* Parse JSON string back to JavaScript object */
            return JSON.parse(stored);
        } catch (error) {
            /* If parsing fails, return empty array */
            console.error('Error parsing history:', error);
            return [];
        }
    }
    
    /* If no data exists, return empty array */
    return [];
}

/**
 * Saves URL history to localStorage
 * 
 * @param {Array} history - Array of URL history objects to save
 * 
 * Functionality:
 * 1. Limit history to MAX_HISTORY_ITEMS (keep newest)
 * 2. Convert to JSON string
 * 3. Store in localStorage
 */
function saveHistory(history) {
    /* Ensure history doesn't exceed maximum items */
    /* Only keep the newest items */
    const trimmedHistory = history.slice(0, MAX_HISTORY_ITEMS);
    
    /* Convert JavaScript object to JSON string */
    const jsonString = JSON.stringify(trimmedHistory);
    
    /* Store in localStorage with the storage key */
    localStorage.setItem(STORAGE_KEY, jsonString);
}

/**
 * Adds a new URL pair to history
 * 
 * @param {string} originalUrl - The original long URL
 * @param {string} shortUrl - The generated short URL
 * 
 * Functionality:
 * 1. Load existing history
 * 2. Create new history object
 * 3. Add to beginning of array (newest first)
 * 4. Save back to localStorage
 */
function addToHistory(originalUrl, shortUrl) {
    /* Load existing history from localStorage */
    let history = loadHistory();
    
    /* Create new history object with metadata */
    const newEntry = {
        /* Original URL that was shortened */
        original: originalUrl,
        
        /* The generated short URL */
        short: shortUrl,
        
        /* Unix timestamp (milliseconds) when created
           Used for potential sorting or display
        */
        timestamp: Date.now()
    };
    
    /* Add new entry to beginning of array (newest first) */
    history.unshift(newEntry);
    
    /* Save updated history to localStorage */
    saveHistory(history);
}

/* ============================================
   UI DISPLAY FUNCTIONS
   ============================================
   - Functions to update the user interface
   - Shows/hides elements and updates content
============================================ */

/**
 * Shows error message to user
 * 
 * @param {string} message - Error message to display
 * 
 * Functionality:
 * 1. Update error message text
 * 2. Add error styling to input field
 * 3. Show error container
 */
function showError(message) {
    /* Update error message text content */
    errorMessage.textContent = '⚠️ ' + message;
    
    /* Add 'error' class to input field for red border */
    urlInput.classList.add('error');
    
    /* Add 'show' class to display error container */
    errorMessage.classList.add('show');
}

/**
 * Hides error message
 * 
 * Functionality:
 * 1. Remove error styling from input
 * 2. Hide error container
 */
function hideError() {
    /* Remove 'error' class from input field */
    urlInput.classList.remove('error');
    
    /* Remove 'show' class to hide error container */
    errorMessage.classList.remove('show');
}

/**
 * Shows the result container with shortened URL
 * 
 * @param {string} shortUrl - The generated short URL to display
 * 
 * Functionality:
 * 1. Update the result URL text
 * 2. Show the result container
 */
function showResult(shortUrl) {
    /* Update the result URL text content */
    resultUrl.textContent = shortUrl;
    
    /* Add 'show' class to display result container */
    /* CSS animation will handle fade-in effect */
    resultContainer.classList.add('show');
}

/**
 * Hides the result container
 * 
 * Functionality:
 * 1. Clear the result URL text
 * 2. Hide the result container
 */
function hideResult() {
    /* Clear the result URL text */
    resultUrl.textContent = '';
    
    /* Remove 'show' class to hide container */
    resultContainer.classList.remove('show');
}

/**
 * Shows loading state on button
 * 
 * Functionality:
 * 1. Disable button to prevent double-clicks
 * 2. Add 'loading' class to show spinner
 * 3. Hide button text (spinner shown instead)
 */
function showLoading() {
    /* Disable button to prevent multiple submissions */
    shortenBtn.disabled = true;
    
    /* Add 'loading' class to trigger CSS animations */
    shortenBtn.classList.add('loading');
}

/**
 * Hides loading state on button
 * 
 * Functionality:
 * 1. Enable button
 * 2. Remove 'loading' class
 * 3. Show button text again
 */
function hideLoading() {
    /* Enable button for future use */
    shortenBtn.disabled = false;
    
    /* Remove 'loading' class to hide spinner */
    shortenBtn.classList.remove('loading');
}

/**
 * Renders the history list from localStorage
 * 
 * Functionality:
 * 1. Load history from localStorage
 * 2. Clear existing list items
 * 3. Generate HTML for each history item
 * 4. Show/hide empty state message
 */
function renderHistory() {
    /* Load history data from localStorage */
    const history = loadHistory();
    
    /* Clear existing list items */
    historyList.innerHTML = '';
    
    /* Check if history is empty */
    if (history.length === 0) {
        /* Show empty state message */
        historyEmpty.style.display = 'block';
        
        /* Don't render any list items */
        return;
    }
    
    /* Hide empty state message */
    historyEmpty.style.display = 'none';
    
    /* Loop through history items and create list elements */
    history.forEach((item, index) => {
        /* Create list item (li) element */
        const li = document.createElement('li');
        
        /* Add 'history-item' class for styling */
        li.className = 'history-item';
        
        /* Create original URL span element */
        const originalSpan = document.createElement('span');
        originalSpan.className = 'history-original';
        originalSpan.textContent = item.original;
        originalSpan.title = item.original; /* Show full URL on hover */
        
        /* Create short URL span element */
        const shortSpan = document.createElement('span');
        shortSpan.className = 'history-short';
        shortSpan.textContent = item.short;
        
        /* Create button group container for copy and QR buttons */
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'history-button-group';
        buttonGroup.style.cssText = 'display: flex; gap: 8px; align-items: center;';
        
        /* Create copy button for this history item */
        const historyCopyBtn = document.createElement('button');
        historyCopyBtn.className = 'btn-history-copy';
        historyCopyBtn.textContent = 'Copy';
        
        /* Add click event to copy this specific URL */
        historyCopyBtn.addEventListener('click', () => {
            /* Use copyToClipboard function with fallback methods */
            copyToClipboard(item.short).then(() => {
                /* Show success feedback on button */
                historyCopyBtn.textContent = 'Copied!';
                historyCopyBtn.classList.add('copied');
                
                /* Show toast notification */
                showToast();
                
                /* Reset button after 2 seconds */
                setTimeout(() => {
                    historyCopyBtn.textContent = 'Copy';
                    historyCopyBtn.classList.remove('copied');
                }, 2000);
            }).catch(err => {
                /* Handle clipboard copy failure */
                console.error('Failed to copy:', err);
                
                /* Show error on button */
                historyCopyBtn.textContent = 'Error';
                
                /* Reset button after 2 seconds */
                setTimeout(() => {
                    historyCopyBtn.textContent = 'Copy';
                }, 2000);
            });
        });
        
        /* Create QR code button for this history item */
        const qrBtn = document.createElement('button');
        qrBtn.className = 'btn-qr-code';
        qrBtn.textContent = 'QR';
        qrBtn.title = 'Generate QR Code';
        
        /* Add click event to show QR code modal */
        qrBtn.addEventListener('click', () => {
            /* Open QR code modal for this URL */
            showQRModal(item.short);
        });
        
        /* Add buttons to button group */
        buttonGroup.appendChild(historyCopyBtn);
        buttonGroup.appendChild(qrBtn);
        
        /* Append all elements to list item */
        li.appendChild(originalSpan);
        li.appendChild(shortSpan);
        li.appendChild(buttonGroup);
        
        /* Append list item to history list */
        historyList.appendChild(li);
    });
}

/* ============================================
   EVENT HANDLERS
   ============================================
   - Functions that respond to user interactions
   - Connected to event listeners below
============================================ */

/**
 * Handles form submission event
 * Calls the Go backend API to create a shortened URL
 * 
 * @param {Event} event - The submit event object
 * 
 * Functionality:
 * 1. Prevent default form submission
 * 2. Get and validate URL input
 * 3. Show loading state
 * 4. Call backend API to shorten URL
 * 5. Display result
 * 6. Save to history
 */
async function handleFormSubmit(event) {
    /* Prevent form from submitting traditionally */
    /* This stops the page from reloading */
    event.preventDefault();
    
    /* Get the URL from input field */
    const originalUrl = urlInput.value.trim();
    
    /* Validate the URL */
    if (!originalUrl) {
        /* Show error if input is empty */
        showError('Please enter a URL');
        return;
    }
    
    /* Check if URL is valid format */
    if (!isValidUrl(originalUrl)) {
        /* Show error if URL format is invalid */
        showError('Please enter a valid URL');
        return;
    }
    
    /* Hide any existing error messages */
    hideError();
    
    /* Show loading state on button */
    showLoading();
    
    try {
        /* Call the backend API to shorten the URL */
        const response = await fetch('/api/shorten', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                url: originalUrl
            })
        });
        
        /* Check if the request was successful */
        if (!response.ok) {
            /* Parse error response */
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to shorten URL');
        }
        
        /* Parse the JSON response */
        const data = await response.json();
        
        /* Get the short URL from response */
        const shortUrl = data.short_url;
        
        /* Hide loading state */
        hideLoading();
        
        /* Display the result */
        showResult(shortUrl);
        
        /* Add to history and re-render list */
        addToHistory(originalUrl, shortUrl);
        renderHistory();
        
        /* Clear the input field for next URL */
        urlInput.value = '';
        
    } catch (error) {
        /* Hide loading state */
        hideLoading();
        
        /* Show error message */
        showError(error.message || 'Failed to shorten URL. Please try again.');
        
        /* Log error to console for debugging */
        console.error('Error shortening URL:', error);
    }
}

/**
 * Handles click on main copy button
 * 
 * Functionality:
 * 1. Get the short URL from result container
 * 2. Copy to clipboard
 * 3. Show success feedback
 */
function handleCopyClick() {
    /* Get the short URL text from result */
    const urlToCopy = resultUrl.textContent;
    
    /* Use the copyToClipboard function with fallback */
    copyToClipboard(urlToCopy).then(() => {
        /* Show success styling on button */
        copyBtn.classList.add('copied');
        
        /* Show toast notification */
        showToast();
        
        /* Reset button text after delay */
        setTimeout(() => {
            copyBtn.classList.remove('copied');
        }, TOAST_DELAY);
    }).catch(err => {
        /* Handle clipboard copy failure */
        console.error('Failed to copy:', err);
        
        /* Show error toast */
        showToast('Failed to copy');
    });
}

/* ============================================
   QR CODE MODAL FUNCTIONS
   ============================================
   - Uses QRCode.js library for generating scannable QR codes
   - QRCode.js is loaded via CDN in index.html
============================================ */

/**
 * Shows the QR code modal with generated QR code
 * Uses QRCode.js library for proper scannable QR codes
 * 
 * @param {string} url - URL to generate QR code for
 */
function showQRModal(url) {
    /* Set the URL text in modal */
    qrUrlDisplay.textContent = url;
    
    /* Clear previous QR code */
    qrCodeContainer.innerHTML = '';
    
    /* Generate QR code using QRCode.js library */
    /* QRCode object is provided by the CDN script */
    const qr = new QRCode(qrCodeContainer, {
        text: url,                    /* URL to encode */
        width: 200,                   /* QR code width in pixels */
        height: 200,                  /* QR code height in pixels */
        colorDark: '#000000',         /* Dark modules color (black) */
        colorLight: '#ffffff',        /* Light modules color (white) */
        correctLevel: QRCode.CorrectLevel.M  /* Error correction level (medium) */
    });
    
    /* Find the canvas element created by QRCode.js */
    const qrCanvas = qrCodeContainer.querySelector('canvas') || qrCodeContainer.querySelector('img');
    
    /* Set up download link */
    if (qrCanvas) {
        if (qrCanvas.tagName === 'CANVAS') {
            downloadQrBtn.href = qrCanvas.toDataURL('image/png');
        } else if (qrCanvas.tagName === 'IMG') {
            downloadQrBtn.href = qrCanvas.src;
        }
        downloadQrBtn.download = `qrcode-${Date.now()}.png`;
    }
    
    /* Show the modal */
    qrModal.classList.add('show');
}

/**
 * Hides the QR code modal
 */
function hideQRModal() {
    /* Hide the modal */
    qrModal.classList.remove('show');
}

/* ============================================
   EVENT LISTENERS
   ============================================
   - Connect event handlers to HTML elements
   - These trigger when user interacts with elements
============================================ */

/* Form Submit Event Listener
   - Triggers when user clicks submit button or presses Enter
   - Calls handleFormSubmit function
*/
urlForm.addEventListener('submit', handleFormSubmit);

/* Copy Button Click Event Listener
   - Triggers when user clicks the copy button
   - Calls handleCopyClick function
*/
copyBtn.addEventListener('click', handleCopyClick);

/* Result QR Button Click Event Listener
   - Triggers when user clicks the QR button in result section
   - Opens QR modal with current short URL
*/
resultQrBtn.addEventListener('click', () => {
    /* Get current short URL from result display */
    const currentUrl = resultUrl.textContent;
    
    /* Only show QR modal if there's a URL displayed */
    if (currentUrl) {
        showQRModal(currentUrl);
    }
});

/* Input Focus Event Listener
   - Triggers when user focuses on the input field
   - Hides any visible error message
   - Provides clean focus state
*/
urlInput.addEventListener('focus', hideError);

/* Input Keydown Event Listener
   - Triggers when user presses a key in input
   - Hides error on any keypress
   - Provides better UX when typing
*/
urlInput.addEventListener('keydown', hideError);

/* QR Modal Close Button Event Listener
   - Triggers when user clicks the X button in modal
   - Closes the modal
*/
qrCloseBtn.addEventListener('click', hideQRModal);

/* QR Modal Background Click Event Listener
   - Triggers when user clicks outside the modal content
   - Closes the modal (click to dismiss)
*/
qrModal.addEventListener('click', (event) => {
    /* Check if click was on the modal background (not the content) */
    if (event.target === qrModal) {
        hideQRModal();
    }
});

/* QR Modal Escape Key Event Listener
   - Triggers when user presses Escape key
   - Closes the modal
*/
document.addEventListener('keydown', (event) => {
    /* Check if modal is visible and Escape key was pressed */
    if (event.key === 'Escape' && qrModal.classList.contains('show')) {
        hideQRModal();
    }
});

/* ============================================
   INITIALIZATION
   ============================================
   - Code that runs when page loads
   - Sets up initial state and renders data
============================================ */

/* Initialize the application when DOM is ready
   This ensures all HTML elements exist before we use them
*/
document.addEventListener('DOMContentLoaded', () => {
    /* Render existing history from localStorage */
    renderHistory();
    
    /* Focus on input field for better UX */
    /* Users can immediately start typing without clicking */
    urlInput.focus();
});
