import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route for Facebook Conversions API
  app.post("/api/track-purchase", async (req, res) => {
    const { value, currency, event_time } = req.body;
    const pixelId = process.env.FB_PIXEL_ID;
    const accessToken = process.env.FB_ACCESS_TOKEN;

    if (!pixelId || !accessToken) {
      console.error("Missing Facebook Pixel ID or Access Token");
      return res.status(500).json({ error: "Tracking configuration missing" });
    }

    const fbPayload = {
      data: [
        {
          event_name: "Purchase",
          event_time: event_time || Math.floor(Date.now() / 1000),
          action_source: "website",
          user_data: {
            em: [null], // We don't have user email here yet
            ph: [null]
          },
          custom_data: {
            currency: currency || "BRL",
            value: value
          }
        }
      ]
    };

    try {
      const response = await fetch(
        `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${accessToken}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fbPayload),
        }
      );

      const result = await response.json();
      console.log("Facebook CAPI Result:", result);
      res.json(result);
    } catch (error) {
      console.error("Error sending to Facebook CAPI:", error);
      res.status(500).json({ error: "Failed to track event" });
    }
  });

  // Vite middleware for development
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
