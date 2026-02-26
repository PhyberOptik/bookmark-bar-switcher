// indicator.js — Active Bar Indicator Page
// Desc: Sets the page title, icon, and favicon to match the active bar's color.
//       Uses canvas to generate a PNG favicon (more reliable for bookmark bar caching).
// Date: 2026-02-26

const params = new URLSearchParams(location.search);
const bar = params.get('bar');
const color = params.get('color') || '#4285f4';

// Derive gradient colors from the base color
function lighten(hex, amt) {
    let r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    r = Math.min(255, r + amt); g = Math.min(255, g + amt); b = Math.min(255, b + amt);
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}
function darken(hex, amt) { return lighten(hex, -amt); }

const colorTop = lighten(color, 50);
const colorMid = color;
const colorBot = darken(color, 40);

// Build the bookmark SVG for the page display
const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${colorTop}"/>
            <stop offset="50%" stop-color="${colorMid}"/>
            <stop offset="100%" stop-color="${colorBot}"/>
        </linearGradient>
        <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="white" stop-opacity="0.35"/>
            <stop offset="50%" stop-color="white" stop-opacity="0.05"/>
            <stop offset="100%" stop-color="white" stop-opacity="0"/>
        </linearGradient>
    </defs>
    <path d="M13 5 C13 2.2, 15.2 0, 18 0 L46 0 C48.8 0, 51 2.2, 51 5 L51 58 C51 60.5, 48 62, 46 60.5 L32 50 L18 60.5 C16 62, 13 60.5, 13 58 Z" fill="url(#g)"/>
    <path d="M17 5 C17 3.9, 17.9 3, 19 3 L45 3 C46.1 3, 47 3.9, 47 5 L47 53 L32 44 L17 53 Z" fill="url(#shine)"/>
    <rect x="17" y="3" width="30" height="6" rx="2" fill="white" fill-opacity="0.18"/>
</svg>`;

// Set page title
if (bar) {
    document.getElementById('barName').textContent = bar;
    document.title = `Active: ${bar}`;
}

// Show icon on page
document.getElementById('iconContainer').innerHTML = svgMarkup;

