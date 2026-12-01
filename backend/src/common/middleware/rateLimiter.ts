import rateLimit from "express-rate-limit";
import { env } from "../../config/env";

const skipInTest = () => env.NODE_ENV === "test";

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    message: "Too many requests, please try again later",
    errorCode: "RATE_LIMIT_EXCEEDED",
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later",
    errorCode: "AUTH_RATE_LIMIT_EXCEEDED",
  },
});