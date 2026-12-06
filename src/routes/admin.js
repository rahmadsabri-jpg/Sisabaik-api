import { Router } from "express";
import * as c from "../controllers/admin.js";
import {
  wajibLogin,
  wajibPeran,
} from "../middleware/auth.js";

const router = Router();

router.use(wajibLogin, wajibPeran("admin"));

router.get("/penyedia", c.daftarPenyedia);
router.get("/penyedia/:id", c.detailPenyedia);
router.patch("/penyedia/:id/verifikasi", c.verifikasiPenyedia);
router.patch("/penyedia/:id/tolak", c.tolakPenyedia);

export default router;
