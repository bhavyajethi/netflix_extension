// content.js - V20 (Remote Brain Architecture)

const OMDB_API_KEY = CONFIG.OMDB_KEY;
const GEMINI_API_KEY = CONFIG.GEMINI_KEY;
const REMOTE_CONFIG_URL = CONFIG.GITHUB_GIST;

console.log("%c [VibeCheck] V20 REMOTE BRAIN - CONNECTING... ", "background: #000; color: #00ff00");

// 1. DEFAULT SELECTORS (The Backup Plan)
// If GitHub is down, we use these hardcoded ones.
let SELECTORS = {
    container: ".previewModal-detailsMetadata", // Right sidebar
    fallback: ".previewModal-info",             // Left sidebar
    wrapper: ".previewModal--wrapper"           // The main popup window
};

// 2. FETCH REMOTE BRAIN (The Update Mechanism)
async function updateSelectors() {
    try {
        const response = await fetch(REMOTE_CONFIG_URL);
        const data = await response.json();
        
        // Update our global variable with fresh data from GitHub
        SELECTORS.container = data.container_sidebar;
        SELECTORS.fallback = data.container_fallback;
        
        console.log("[VibeCheck] 🧠 Remote Brain Updated:", SELECTORS);
    } catch (error) {
        console.warn("[VibeCheck] ⚠️ Could not reach GitHub. Using default selectors.");
    }
}

// Run this once when the page loads
updateSelectors();

// === MAIN LOOP ===
setInterval(() => {
    // We use the variable SELECTORS.wrapper instead of a hardcoded string
    const modal = document.querySelector(SELECTORS.wrapper) || 
                  document.querySelector('div[role="dialog"]');

    if (modal) {
        // Fix Z-Index
        if (getComputedStyle(modal).position === 'static') {
            modal.style.position = 'relative';
        }

        if (!modal.querySelector('#vibe-root')) {
            runVibeCheck(modal);
        }
    }
}, 2000);

function runVibeCheck(modal) {
    let fullTitle = document.title; 
    let cleanTitle = fullTitle.split(" - Netflix")[0];

    if (cleanTitle.includes("Home") || cleanTitle === "Netflix") return;

    fetchData(cleanTitle, modal);
}

async function fetchData(title, modal) {
    injectLoadingUI(modal);

    try {
        const omdbRes = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(title)}&apikey=${OMDB_API_KEY}`);
        const omdbData = await omdbRes.json();
        const aiVerdict = await callGeminiAI(title);

        updateUI(omdbData, aiVerdict);

    } catch (error) {
        console.error("[VibeCheck] ❌ Error:", error);
    }
}

// ... (Keep your callGeminiAI, injectLoadingUI, and updateUI functions exactly the same as V19)
async function callGeminiAI(title) {
    const prompt = `
        Analyze the show/movie "${title}" in exactly 4 sentences.
        Follow this strict format:
        1. One sentence hook describing the vibe/plot.
        2. Identify the absolute best season (the "banger").
        3. Identify the weakest/boring season or plot point.
        4. Final "Watch or Skip" verdict.
        Do not use bold text or bullet points. Keep it conversational.
    `;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

function injectLoadingUI(container) {
    if (document.getElementById('vibe-root')) return;
    const loader = document.createElement('div');
    loader.id = 'vibe-root'; 
    loader.innerHTML = `<div style="color: #888;">🤖 AI is finding the best seasons...</div>`;
    container.appendChild(loader);
}

function updateUI(movieData, aiText) {
    const vibeDiv = document.getElementById('vibe-root');
    if (!vibeDiv) return;

    const rating = parseFloat(movieData.imdbRating) || 0;
    const color = rating >= 7.0 ? "#46d369" : "#e5b800";

    vibeDiv.textContent = '';

    const hdr = document.createElement('div');
    hdr.className = 'vibe-header';

    const tSpan = document.createElement('span');
    tSpan.className = 'vibe-title';
    tSpan.textContent = 'AI SEASON GUIDE';

    const sSpan = document.createElement('span');
    sSpan.className = 'vibe-score';
    sSpan.style.color = color;
    sSpan.textContent = `⭐ ${movieData.imdbRating}`;

    hdr.appendChild(tSpan);
    hdr.appendChild(sSpan);

    const bdy = document.createElement('div');
    bdy.className = 'vibe-body';
    bdy.textContent = aiText;

    vibeDiv.appendChild(hdr);
    vibeDiv.appendChild(bdy);
}