import multer from "multer";
import path from "path";
import fs from "fs";
import { v2 as cloudinary } from "cloudinary";

// Configure Cloudinary if credentials are provided
const hasCloudinary = 
  process.env.CLOUDINARY_CLOUD_NAME && 
  process.env.CLOUDINARY_API_KEY && 
  process.env.CLOUDINARY_API_SECRET;

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log("Cloudinary API initialized successfully.");
} else {
  console.log("Using local filesystem storage for media uploads (No Cloudinary detected).");
}

// Multer Local Disk Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique name
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

// File validation
const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|webm/;
  const mimetype = allowedTypes.test(file.mimetype);
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error("Error: File upload only supports images/videos of types (jpeg, jpg, png, gif, mp4, mov, webm)."));
};

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
  fileFilter,
});

/**
 * Uploads a file (already on disk via multer) to Cloudinary or falls back to public serving path.
 * Returns the URL to save in the database.
 */
export async function uploadToCloud(file: Express.Multer.File): Promise<string> {
  if (hasCloudinary) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: "arrivox_assets",
        resource_type: "auto",
      });
      // Try to clean up local file
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        // Safe to ignore if file not found
      }
      return result.secure_url;
    } catch (error) {
      console.error("Cloudinary upload failed, falling back to local file path.", error);
    }
  }

  // Fallback to serving locally
  // Returns path relative to public directory (e.g., /uploads/image-xxx.jpg)
  return `/uploads/${file.filename}`;
}
