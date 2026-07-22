import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { protect } from "../middlewares/auth.middleware";
import { avatarUpload } from "../middlewares/upload.middleware";

const router = Router();
const ctrl = new UserController();

router.use(protect);

router.post("/me/avatar", avatarUpload.single("file"), ctrl.uploadAvatar);
router.delete("/me/avatar", ctrl.removeAvatar);

export default router;