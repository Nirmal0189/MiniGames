// Enhanced game loading with animations
async function loadGames() {
    try {
        let res = await fetch("/games");
        let data = await res.json();

        document.getElementById("loading").style.display = "none";

        let trendingHTML = "";
        let fullHTML = "";

        data.forEach((g, i) => {
            // Generate thumbnail with game-specific hash
            let gameHash = btoa(g.title).substring(0, 10);
            let thumb = `https://img.gamedistribution.com/${gameHash}.jpg`;

            // Create card with enhanced styling
            let card = `
                <a class="card" href="game.html?title=${encodeURIComponent(g.title)}&url=${encodeURIComponent(g.url)}" style="animation-delay: ${i * 0.05}s">
                    ${i < 6 ? `<div class="badge">🔥 Trending</div>` : ""}
                    <img src="${thumb}" alt="${g.title}" loading="lazy" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22280%22 height=%22200%22%3E%3Crect width=%22280%22 height=%22200%22 fill=%22%23667eea%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2224%22 fill=%22white%22%3E🎮%3C/text%3E%3C/svg%3E'">
                    <div class="card-title">${g.title}</div>
                </a>
            `;

            fullHTML += card;
            if (i < 6) trendingHTML += card;
        });

        // Add staggered fade-in animation
        const style = document.createElement('style');
        style.textContent = `
            .card {
                animation: cardFadeIn 0.6s ease-out backwards;
            }
            @keyframes cardFadeIn {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
        `;
        document.head.appendChild(style);

        document.getElementById("game-grid").innerHTML = fullHTML;
        document.getElementById("trending").innerHTML = trendingHTML;

    } catch (error) {
        document.getElementById("loading").innerHTML = "❌ Failed to load games. Please refresh the page.";
        console.error("Error loading games:", error);
    }
}

// Enhanced search with debouncing for better performance
let searchTimeout;
document.getElementById("search").addEventListener("input", function () {
    clearTimeout(searchTimeout);

    const term = this.value.toLowerCase().trim();

    searchTimeout = setTimeout(() => {
        const cards = document.querySelectorAll(".card");
        let visibleCount = 0;

        cards.forEach(card => {
            const title = card.querySelector('.card-title').innerText.toLowerCase();
            const isVisible = title.includes(term);

            card.style.display = isVisible ? "flex" : "none";

            if (isVisible) {
                visibleCount++;
                // Re-apply stagger animation for visible cards
                card.style.animation = `cardFadeIn 0.4s ease-out ${visibleCount * 0.03}s backwards`;
            }
        });

        // Show message if no results
        const noResults = document.getElementById("no-results");
        if (visibleCount === 0 && term !== "") {
            if (!noResults) {
                const msg = document.createElement("div");
                msg.id = "no-results";
                msg.className = "loading";
                msg.innerHTML = "🔍 No games found. Try a different search term.";
                document.getElementById("game-grid").appendChild(msg);
            }
        } else if (noResults) {
            noResults.remove();
        }
    }, 300); // Debounce delay
});

// Add smooth scroll to top button (optional enhancement)
window.addEventListener('scroll', function () {
    const scrollBtn = document.getElementById('scroll-top');
    if (window.pageYOffset > 300) {
        if (!scrollBtn) {
            const btn = document.createElement('button');
            btn.id = 'scroll-top';
            btn.innerHTML = '↑';
            btn.style.cssText = `
                position: fixed;
                bottom: 30px;
                right: 30px;
                width: 50px;
                height: 50px;
                border-radius: 50%;
                background: var(--primary-gradient);
                color: white;
                border: none;
                font-size: 24px;
                cursor: pointer;
                box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
                transition: var(--transition);
                z-index: 999;
                animation: fadeInUp 0.3s ease-out;
            `;
            btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
            btn.onmouseenter = function () {
                this.style.transform = 'scale(1.1)';
                this.style.boxShadow = '0 6px 30px rgba(102, 126, 234, 0.6)';
            };
            btn.onmouseleave = function () {
                this.style.transform = 'scale(1)';
                this.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.4)';
            };
            document.body.appendChild(btn);
        }
    } else if (scrollBtn) {
        scrollBtn.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => scrollBtn.remove(), 300);
    }
});

// Add fade out animation
const fadeOutStyle = document.createElement('style');
fadeOutStyle.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateY(0); }
        to { opacity: 0; transform: translateY(10px); }
    }
`;
document.head.appendChild(fadeOutStyle);

// Initialize
loadGames();
