import express from "express";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

// Load environment configurations
dotenv.config();

import authRoutes from "./server/routes/authRoutes";
import postRoutes from "./server/routes/postRoutes";
import storyRoutes from "./server/routes/storyRoutes";
import messageRoutes from "./server/routes/messageRoutes";
import notificationRoutes from "./server/routes/notificationRoutes";
import aiRoutes from "./server/routes/aiRoutes";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Basic CORS support
  app.use(cors());

  // Body parses (large bounds for video uploads support)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Static serving for locally saved uploads
  const uploadPath = path.join(process.cwd(), "public", "uploads");
  app.use("/uploads", express.static(uploadPath));

  // Mount API routers
  app.use("/api/auth", authRoutes);
  app.use("/api/posts", postRoutes);
  app.use("/api/stories", storyRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/ai", aiRoutes);

  // Healthcheck endpoint
  app.get("/api/health", (req, res) => {
    res.json({ ok: true, status: "healthy", service: "Arrivox Master Server" });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting master server in DEVELOPMENT mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Mount Vite Dev tools middleware
    app.use(vite.middlewares);
  } else {
    console.log("Starting master server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve production static assets
    app.use(express.static(distPath));
    
    // Fallback all other client requests to index.html for SPA router routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arrivox Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical: Failed to boot Arrivox master server:", error);
});
