import { Router } from "express";
import { 
  register, 
  login, 
  getMe, 
  editProfile, 
  getProfile, 
  followUser, 
  searchUsers,
  getSuggestedUsers
} from "../controllers/authController";
import { authMiddleware } from "../middleware/authMiddleware";
import { upload } from "../middleware/uploadMiddleware";

const router = Router();

// Public auth endpoints
router.post("/register", upload.single("profilePic"), register);
router.post("/login", login);

// Private auth endpoints
router.get("/me", authMiddleware, getMe);
router.put("/profile", authMiddleware, upload.single("profilePic"), editProfile);
router.get("/suggested", authMiddleware, getSuggestedUsers);
router.get("/search", authMiddleware, searchUsers);
router.post("/follow/:id", authMiddleware, followUser);
router.get("/profile/:idOrUsername", authMiddleware, getProfile);

export default router;
