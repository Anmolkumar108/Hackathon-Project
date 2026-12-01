import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { authRateLimiter } from "../../common/middleware/rateLimiter";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from "./auth.schema";
import * as authService from "./auth.service";

const router = Router();

router.post(
  "/register",
  authRateLimiter,
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body);
    sendSuccess(res, result, "Registration successful", 201);
  })
);

router.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.loginUser(req.body);
    sendSuccess(res, result, "Login successful");
  })
);

router.post(
  "/refresh",
  authRateLimiter,
  validate({ body: refreshSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.rotateRefreshToken(req.body.refreshToken);
    sendSuccess(res, result, "Token refreshed");
  })
);

router.post(
  "/logout",
  validate({ body: logoutSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.logoutUser(req.body.refreshToken);
    sendSuccess(res, result, "Logged out");
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await authService.getCurrentUser(req.user!.id);
    sendSuccess(res, result);
  })
);

export default router;