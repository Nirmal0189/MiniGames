const express = require("express");
const fs = require("fs");
const path = require("path");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.static("Public")); // Fixed: Changed from "public" to "Public" to match actual folder name

// Authentication routes
app.use("/api/auth", authRoutes);

const GAMES_FILE = path.join(__dirname, "games", "games.json");

// Helper function to read games
function readGames() {
    try {
        const data = fs.readFileSync(GAMES_FILE, "utf8");
        return JSON.parse(data);
    } catch (error) {
        console.error("Error reading games:", error);
        return [];
    }
}

// Helper function to write games
function writeGames(games) {
    try {
        fs.writeFileSync(GAMES_FILE, JSON.stringify(games, null, 4));
        return true;
    } catch (error) {
        console.error("Error writing games:", error);
        return false;
    }
}

// Get all games
app.get("/games", (req, res) => {
    res.sendFile(GAMES_FILE);
});

// Get statistics
app.get("/stats", (req, res) => {
    const games = readGames();

    // Calculate statistics
    const stats = {
        totalGames: games.length,
        categories: {},
        recentGames: games.slice(-5).reverse() // Last 5 games added
    };

    // Count games by category
    games.forEach(game => {
        const category = game.category || "Uncategorized";
        stats.categories[category] = (stats.categories[category] || 0) + 1;
    });

    res.json(stats);
});

// Add new game
app.post("/add", (req, res) => {
    try {
        const { title, url, category } = req.body;

        // Validation
        if (!title || !url) {
            return res.status(400).json({
                success: false,
                message: "Title and URL are required"
            });
        }

        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            return res.status(400).json({
                success: false,
                message: "URL must start with http:// or https://"
            });
        }

        const games = readGames();

        // Check for duplicate titles
        if (games.some(g => g.title.toLowerCase() === title.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: "A game with this title already exists"
            });
        }

        const newGame = {
            title,
            url,
            category: category || "Uncategorized",
            dateAdded: new Date().toISOString()
        };

        games.push(newGame);

        if (writeGames(games)) {
            res.json({
                success: true,
                message: "Game added successfully",
                game: newGame
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Failed to save game"
            });
        }
    } catch (error) {
        console.error("Error adding game:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// Edit game
app.put("/edit/:index", (req, res) => {
    try {
        const index = parseInt(req.params.index);
        const { title, url, category } = req.body;

        // Validation
        if (!title || !url) {
            return res.status(400).json({
                success: false,
                message: "Title and URL are required"
            });
        }

        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            return res.status(400).json({
                success: false,
                message: "URL must start with http:// or https://"
            });
        }

        const games = readGames();

        if (index < 0 || index >= games.length) {
            return res.status(404).json({
                success: false,
                message: "Game not found"
            });
        }

        // Check for duplicate titles (excluding current game)
        if (games.some((g, i) => i !== index && g.title.toLowerCase() === title.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: "A game with this title already exists"
            });
        }

        // Update game
        games[index] = {
            ...games[index],
            title,
            url,
            category: category || "Uncategorized",
            lastModified: new Date().toISOString()
        };

        if (writeGames(games)) {
            res.json({
                success: true,
                message: "Game updated successfully",
                game: games[index]
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Failed to update game"
            });
        }
    } catch (error) {
        console.error("Error editing game:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

// Delete game
app.delete("/delete/:index", (req, res) => {
    try {
        const index = parseInt(req.params.index);
        const games = readGames();

        if (index < 0 || index >= games.length) {
            return res.status(404).json({
                success: false,
                message: "Game not found"
            });
        }

        const deletedGame = games[index];
        games.splice(index, 1);

        if (writeGames(games)) {
            res.json({
                success: true,
                message: "Game deleted successfully",
                game: deletedGame
            });
        } else {
            res.status(500).json({
                success: false,
                message: "Failed to delete game"
            });
        }
    } catch (error) {
        console.error("Error deleting game:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});

const PORT = process.env.PORT || 3000;

// Only start server if not in Vercel serverless environment
if (process.env.VERCEL !== '1') {
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
}

// Export for Vercel serverless functions
module.exports = app;
