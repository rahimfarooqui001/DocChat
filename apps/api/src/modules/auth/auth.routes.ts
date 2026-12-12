
import { Router } from "express";

import { requireAuth } from "../../middleware/requireAuth.js";
import {
  loginLimiter,
  signupLimiter,
} from "../../middleware/rateLimit.js";

import * as authController from "./auth.controller.js";
import { validateBody } from "./auth.validation.js";

export const authRouter = Router();

authRouter.post(
  "/signup",
  signupLimiter,
  validateBody,
  authController.signup
);

authRouter.post(
  "/login",
  loginLimiter,
  validateBody,
  authController.login
);

authRouter.post(
  "/logout",
  authController.logout
);

authRouter.get(
  "/me",
  requireAuth,
  authController.me
);
