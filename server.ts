import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Link } from "./src/types";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Storage files
  const DATA_DIR = path.join(process.cwd(), "data");
  const DATA_FILE = path.join(DATA_DIR, "links.json");

  function ensureDataFile() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), "utf-8");
    }
  }

  function readLinks(): Link[] {
    ensureDataFile();
    try {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(content);
    } catch (err) {
      console.error("Error reading links file, returning fallback empty array:", err);
      return [];
    }
  }

  function writeLinks(links: Link[]) {
    ensureDataFile();
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(links, null, 2), "utf-8");
    } catch (err) {
      console.error("Error writing links file:", err);
    }
  }

  const MOD_FILE = path.join(DATA_DIR, "moderators.json");

  function ensureModFile() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(MOD_FILE)) {
      fs.writeFileSync(MOD_FILE, JSON.stringify([], null, 2), "utf-8");
    }
  }

  function readModerators(): any[] {
    ensureModFile();
    try {
      const content = fs.readFileSync(MOD_FILE, "utf-8");
      return JSON.parse(content);
    } catch (err) {
      console.error("Error reading moderators file, returning fallback empty array:", err);
      return [];
    }
  }

  function writeModerators(mods: any[]) {
    ensureModFile();
    try {
      fs.writeFileSync(MOD_FILE, JSON.stringify(mods, null, 2), "utf-8");
    } catch (err) {
      console.error("Error writing moderators file:", err);
    }
  }

  function isValidModerator(username?: any, password?: any): boolean {
    if (!username || !password) return false;
    const mods = readModerators();
    return mods.some(
      (u) =>
        u.username.toLowerCase() === username.toString().toLowerCase() &&
        u.passwordConf === password.toString()
    );
  }

  // Generate random code helper
  function generateCode(length = 6): string {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // API: Get all shortened links
  app.get("/api/links", (req, res) => {
    try {
      const links = readLinks();
      // Return sorted by creation date descending
      const sorted = [...links].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json(sorted);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch links" });
    }
  });

  // API: Create a link
  app.post("/api/links", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        const modUser = req.headers["x-moderator-username"];
        const modPass = req.headers["x-moderator-password"];
        if (!isValidModerator(modUser, modPass)) {
          return res.status(401).json({
            error: "Authentication Failed: Your Moderator credentials are either invalid or have been deleted/revoked by the Administrator."
          });
        }
      }

      const { longUrl, customAlias, title, expiresAt } = req.body;

      if (!longUrl) {
        return res.status(400).json({ error: "Long URL is required" });
      }

      // Prepend http:// if missing a protocol
      let formattedUrl = longUrl.trim();
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = "http://" + formattedUrl;
      }

      const links = readLinks();

      let shortCode = "";
      if (customAlias && customAlias.trim().length > 0) {
        const aliasClean = customAlias.trim().replace(/[^a-zA-Z0-9_-]/g, "");
        if (aliasClean.length === 0) {
          return res.status(400).json({ error: "Invalid characters in custom alias" });
        }

        // Check uniqueness of alias/shortCode
        const exists = links.some(
          (l) => l.shortCode.toLowerCase() === aliasClean.toLowerCase()
        );
        if (exists) {
          return res.status(400).json({ error: "This custom alias is already in use" });
        }
        shortCode = aliasClean;
      } else {
        // Generate unique code
        let attempts = 0;
        do {
          shortCode = generateCode(6);
          attempts++;
        } while (links.some((l) => l.shortCode === shortCode) && attempts < 100);
      }

      // Build safe fallback title
      let parsedTitle = title?.trim();
      if (!parsedTitle) {
        try {
          const urlObj = new URL(formattedUrl);
          parsedTitle = urlObj.hostname.replace("www.", "") + (urlObj.pathname.length > 1 ? urlObj.pathname : "");
        } catch (_) {
          parsedTitle = formattedUrl.substring(0, 30);
        }
      }

      const newLink: Link = {
        id: generateCode(10),
        longUrl: formattedUrl,
        shortCode: shortCode,
        title: parsedTitle,
        createdAt: new Date().toISOString(),
        clicks: 0,
        stats: {
          clicks: 0,
          clickLogs: []
        },
        expiresAt: expiresAt || null
      };

      links.push(newLink);
      writeLinks(links);

      res.status(201).json(newLink);
    } catch (error) {
      console.error("Error creating shortened link:", error);
      res.status(500).json({ error: "Failed to create shortened link" });
    }
  });

  // API: Update a link
  app.put("/api/links/:id", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        const modUser = req.headers["x-moderator-username"];
        const modPass = req.headers["x-moderator-password"];
        if (!isValidModerator(modUser, modPass)) {
          return res.status(401).json({
            error: "Authentication Failed: Your Moderator credentials are either invalid or have been deleted/revoked by the Administrator."
          });
        }
      }

      const { id } = req.params;
      const { longUrl, shortCode, title, expiresAt } = req.body;

      if (!longUrl) {
        return res.status(400).json({ error: "Long URL is required" });
      }

      let formattedUrl = longUrl.trim();
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = "http://" + formattedUrl;
      }

      const cleanCode = (shortCode || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
      if (cleanCode.length === 0) {
        return res.status(400).json({ error: "Invalid short link code / custom alias" });
      }

      const links = readLinks();
      const index = links.findIndex((l) => l.id === id);

      if (index === -1) {
        return res.status(404).json({ error: "Link not found" });
      }

      // Check if code was updated, and if it's unique
      const existingCodeLink = links.find(
        (l) => l.shortCode.toLowerCase() === cleanCode.toLowerCase() && l.id !== id
      );
      if (existingCodeLink) {
        return res.status(400).json({ error: "This alias/code is already in use by another link" });
      }

      links[index] = {
        ...links[index],
        longUrl: formattedUrl,
        shortCode: cleanCode,
        title: title?.trim() || links[index].title,
        expiresAt: expiresAt !== undefined ? expiresAt : links[index].expiresAt
      };

      writeLinks(links);
      res.json(links[index]);
    } catch (error) {
      console.error("Error updating link:", error);
      res.status(500).json({ error: "Failed to update link" });
    }
  });

  // API: Delete a link
  app.delete("/api/links/:id", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        return res.status(403).json({
          error: "Permission Denied: As a Moderator, you can edit and publish, but only Administrators can permanently delete links from the inventory."
        });
      }

      const { id } = req.params;
      const links = readLinks();
      const filtered = links.filter((l) => l.id !== id);

      if (links.length === filtered.length) {
        return res.status(404).json({ error: "Link not found" });
      }

      writeLinks(filtered);
      res.json({ success: true, message: "Link deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete link" });
    }
  });

  // === MODERATOR MANAGEMENT ENDPOINTS ===

  // API: Get all moderators list (Admin Only)
  app.get("/api/admin/moderators", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        return res.status(403).json({ error: "Access denied. Admin role required." });
      }
      const mods = readModerators();
      res.json(mods);
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch moderators list" });
    }
  });

  // API: Create a moderator (Admin Only)
  app.post("/api/admin/moderators", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        return res.status(403).json({ error: "Access denied. Admin role required." });
      }
      const { username, password } = req.body;
      if (!username || !username.trim()) {
        return res.status(400).json({ error: "Username is required" });
      }
      if (!password || !password.trim()) {
        return res.status(400).json({ error: "Password is required" });
      }
      
      const cleanUsername = username.trim();
      const mods = readModerators();
      if (mods.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
        return res.status(400).json({ error: "Username is already in use by another moderator" });
      }

      const newMod = {
        id: generateCode(8),
        username: cleanUsername,
        passwordConf: password.trim(),
        createdAt: new Date().toISOString()
      };

      mods.push(newMod);
      writeModerators(mods);
      res.status(201).json(newMod);
    } catch (err) {
      res.status(500).json({ error: "Failed to create moderator" });
    }
  });

  // API: Delete a moderator (Admin Only)
  app.delete("/api/admin/moderators/:id", (req, res) => {
    try {
      const userRole = req.headers["x-user-role"] || "admin";
      if (userRole === "moderator") {
        return res.status(403).json({ error: "Access denied. Admin role required." });
      }
      const { id } = req.params;
      const mods = readModerators();
      const filtered = mods.filter((m) => m.id !== id);
      if (mods.length === filtered.length) {
        return res.status(404).json({ error: "Moderator not found" });
      }
      writeModerators(filtered);
      res.json({ success: true, message: "Moderator removed successfully" });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete moderator" });
    }
  });

  // API: Moderator Verification login
  app.post("/api/moderators/login", (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }
      if (isValidModerator(username, password)) {
        res.json({ success: true, username: username.trim(), role: "moderator" });
      } else {
        res.status(401).json({ error: "Invalid username or password. Please verify and try again." });
      }
    } catch (err) {
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Active Redirect Redirection Endpoint (/r/:code and /s/:code)
  const redirectHandler = (req: express.Request, res: express.Response) => {
    try {
      const { code } = req.params;
      const links = readLinks();
      const linkIndex = links.findIndex(
        (l) => l.shortCode.toLowerCase() === code.toLowerCase()
      );

      if (linkIndex === -1) {
        return res.status(404).send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Link Not Found</title>
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body class="bg-slate-50 text-slate-800 flex flex-col items-center justify-center min-h-screen p-4 select-none">
              <div class="bg-white border border-slate-200 p-8 rounded-2xl max-w-md w-full text-center shadow-lg">
                <span class="text-5xl">⚠️</span>
                <h1 class="text-2xl font-bold mt-4 text-rose-600 font-sans">Link Not Found</h1>
                <p class="text-slate-500 text-sm mt-3.5 font-sans leading-relaxed">The shortened URL or alias you are trying to visit does not exist or has been permanently removed by its owner.</p>
                <a href="/" class="inline-block mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-600/10">
                  Return to Dashboard
                </a>
              </div>
            </body>
          </html>
        `);
      }

      const link = links[linkIndex];

      // Expiration check
      if (link.expiresAt && new Date() > new Date(link.expiresAt)) {
        return res.status(410).send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Link Expired</title>
              <meta name="viewport" content="width=device-width, initial-scale=1.0" />
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body class="bg-slate-50 text-slate-800 flex flex-col items-center justify-center min-h-screen p-4 select-none">
              <div class="bg-white border border-slate-200 p-8 rounded-2xl max-w-md w-full text-center shadow-lg">
                <span class="text-5xl">⏰</span>
                <h1 class="text-2xl font-bold mt-4 text-amber-600 font-sans">Short Link Expired</h1>
                <p class="text-slate-500 text-sm mt-3.5 font-sans leading-relaxed">This short link was highly time-sensitive and has expired as scheduled on ${new Date(link.expiresAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}.</p>
                <div class="mt-4 bg-slate-50 border border-slate-100 rounded-lg p-3 text-[11px] font-mono text-slate-400 break-all leading-normal">
                  Ref: ${link.shortCode}
                </div>
                <a href="/" class="inline-block mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-600/10">
                  Return to Dashboard
                </a>
              </div>
            </body>
          </html>
        `);
      }

      // Add request details log
      const referrer = req.get("referrer") || req.get("referer") || "Direct";
      const userAgent = req.get("user-agent") || "Unknown";
      const ip = req.ip || req.headers["x-forwarded-for"]?.toString() || "Unknown";

      const newLog = {
        timestamp: new Date().toISOString(),
        referrer,
        userAgent,
        ip
      };

      // Increment click count & add log
      link.clicks = (link.clicks || 0) + 1;
      if (!link.stats) {
        link.stats = { clicks: 0, clickLogs: [] };
      }
      link.stats.clicks = (link.stats.clicks || 0) + 1;
      if (!link.stats.clickLogs) {
        link.stats.clickLogs = [];
      }
      link.stats.clickLogs.push(newLog);

      // Keep only last 100 click logs per link to prevent JSON blowout
      if (link.stats.clickLogs.length > 100) {
        link.stats.clickLogs.shift();
      }

      links[linkIndex] = link;
      writeLinks(links);

      // Redirect browser HTTP 302 to destination URL
      res.redirect(302, link.longUrl);
    } catch (error) {
      console.error("Redirect handler error:", error);
      res.status(500).send("Internal Server Error");
    }
  };

  app.get("/r/:code", redirectHandler);
  app.get("/s/:code", redirectHandler);

  // Vite development / production static asset integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server loaded and ready! Active at http://0.0.0.0:${PORT}`);
  });
}

startServer();
