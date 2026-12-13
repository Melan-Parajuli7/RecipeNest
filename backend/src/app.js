const express = require("express");
const cors = require("cors");
const path = require("path");

const { PORT, NODE_ENV, CLIENT_URL } = require("./config/config");
const connectDB = require("./config/db");
const userRoutes = require("./routes/user.routes");
const recipeRoutes = require("./routes/recipe.routes");
const commentRoutes = require("./routes/comment.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();

// ====================== CORS ======================
// CLIENT_URL can hold one URL or several separated by commas
const allowedOrigins = [
  ...(CLIENT_URL || "").split(","),
  "https://recipe-nest-theta.vercel.app",
  "http://localhost:5173",
]
  .map((url) => url.trim().replace(/\/$/, "")) // remove spaces and trailing slash
  .filter(Boolean);

// Allows Vercel preview URLs like https://recipe-nest-xxxx-melan6.vercel.app
const vercelPreviewRegex = /^https:\/\/recipe-nest-[a-z0-9-]+-melan6\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Postman, server-to-server)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin) || vercelPreviewRegex.test(origin)) {
        return callback(null, true);
      }

      console.log("Blocked by CORS:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// ====================== MIDDLEWARE ======================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (NODE_ENV === "development") {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
}

// ====================== STATIC FILE SERVING ======================
const uploadsRoot = path.join(__dirname, "../uploads");
const profilePicsPath = path.join(uploadsRoot, "profile_pics");
const recipeImagesPath = path.join(uploadsRoot, "recipe_images");

console.log(" Serving uploads from:", uploadsRoot);
console.log(" Profile pics folder:", profilePicsPath);
console.log(" Recipe images folder:", recipeImagesPath);

// Serve static files
app.use("/uploads", express.static(uploadsRoot));

// Extra safety routes (supports both correct and incorrect folder names in DB)
app.use("/uploads/profile_pics", express.static(profilePicsPath));
app.use("/uploads/profilePics", express.static(profilePicsPath)); // for old records with capital P

console.log(" Static middleware for /uploads registered successfully");

// ====================== DATABASE & ROUTES ======================
connectDB();

// Silence browser favicon requests
app.get("/favicon.ico", (req, res) => res.status(204).end());

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Recipe-Nest API",
    version: "1.0.0",
    status: "running",
  });
});

// Routes
app.use("/api/users", userRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/admin", adminRoutes);

// ====================== ERROR HANDLING ======================
// 404 handler - MUST be after static middleware and routes
app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    statusCode,
  });
});

// Start server
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
  console.log(` Uploads folder served from: ${uploadsRoot}`);
});

module.exports = app;