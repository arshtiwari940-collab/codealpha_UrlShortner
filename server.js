import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { getUrls, addUrl, getUrlByCode, recordClick, deleteUrl } from "./server/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function fixUrl(link) {
  let u = link.trim();
  if (!u.match(/^https?:\/\//i)) {
    u = 'https://' + u;
  }
  return u;
}

async function getPageTitle(link) {
  const target = fixUrl(link);
  try {
    const signal = AbortSignal.timeout(1500);
    const res = await fetch(target, {
      signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 short-crawler/1.0'
      }
    });
    
    if (res.ok) {
      const html = await res.text();
      const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (m && m[1]) {
        return m[1].trim()
          .replace(/\s+/g, ' ')
          .substring(0, 80);
      }
    }
  } catch (e) {}

  try {
    return new URL(target).hostname.replace('www.', '');
  } catch {
    return 'Short Link';
  }
}

function parseUA(agent) {
  if (!agent) {
    return { browser: "Other", device: "Desktop", os: "Other" };
  }
  const low = agent.toLowerCase();
  
  let device = "Desktop";
  if (low.includes("mobi") || low.includes("iphone") || low.includes("android")) {
    device = "Mobile";
  } else if (low.includes("ipad") || low.includes("tablet")) {
    device = "Tablet";
  }

  let os = "Other";
  if (low.includes("win")) os = "Windows";
  else if (low.includes("mac")) os = "MacOS";
  else if (low.includes("android")) os = "Android";
  else if (low.includes("linux")) os = "Linux";
  else if (low.includes("iphone") || low.includes("ipad")) os = "iOS";

  let browser = "Other";
  if (low.includes("firefox")) browser = "Firefox";
  else if (low.includes("chrome") || low.includes("chromium")) browser = "Chrome";
  else if (low.includes("safari")) browser = "Safari";
  else if (low.includes("edge")) browser = "Edge";

  return { browser, device, os };
}

function getReferrer(ref) {
  if (!ref) return "Direct";
  const str = ref.toLowerCase();
  if (str.includes("google.com")) return "Google";
  if (str.includes("github.com")) return "GitHub";
  if (str.includes("twitter.com") || str.includes("t.co") || str.includes("x.com")) return "Twitter";
  if (str.includes("linkedin.com")) return "LinkedIn";
  if (str.includes("facebook.com")) return "Facebook";
  
  try {
    return new URL(ref).hostname.replace('www.', '');
  } catch {
    return "Referral";
  }
}

function makeUniqueCode() {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let str = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * alphabet.length);
    str += alphabet.charAt(idx);
  }
  return str;
}

const app = express();
const port = 3000;

app.use(express.json());

app.get("/api/urls", async (req, res) => {
  try {
    const list = await getUrls();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: "DB Read Failed" });
  }
});

app.post("/api/shorten", async (req, res) => {
  const { originalUrl } = req.body;

  if (!originalUrl || typeof originalUrl !== "string") {
    return res.status(400).json({ error: "Original URL is required" });
  }

  try {
    const destination = fixUrl(originalUrl);
    new URL(destination); 

    let code = "";
    let tries = 5;
    let ok = false;
    
    while (!ok && tries > 0) {
      code = makeUniqueCode();
      const match = await getUrlByCode(code);
      if (!match) {
        ok = true;
      }
      tries--;
    }
    
    if (!ok) {
      return res.status(500).json({ error: "Code Generation failed" });
    }

    const titleStr = await getPageTitle(destination);

    const data = {
      code,
      originalUrl: destination,
      title: titleStr,
      createdAt: new Date().toISOString(),
      clicks: 0,
      clicksData: []
    };

    await addUrl(data);
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ error: "Incomplete or malformed URL input" });
  }
});

app.delete("/api/urls/:code", async (req, res) => {
  const { code } = req.params;
  try {
    const done = await deleteUrl(code);
    if (done) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: "Not found" });
    }
  } catch (err) {
    res.status(500).json({ error: "Deletion failed" });
  }
});

app.get("/:code", async (req, res, next) => {
  const { code } = req.params;
  
  if (code.includes(".") || code === "api") {
    return next();
  }

  try {
    const link = await getUrlByCode(code);
    if (!link) {
      return next();
    }

    const userAgent = req.headers["user-agent"];
    const referer = req.headers.referer;

    const parsedUA = parseUA(userAgent);
    const refSource = getReferrer(referer);

    const log = {
      timestamp: new Date().toISOString(),
      referrer: refSource,
      browser: parsedUA.browser,
      device: parsedUA.device,
      os: parsedUA.os
    };

    await recordClick(code, log);
    res.redirect(link.originalUrl);
  } catch (err) {
    next();
  }
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Webserver ready at host port: ${port}`);
});
