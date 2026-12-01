import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const DEV_ACCESS_SECRET = "shopforge-dev-access-secret-change-in-production-32chars";
const DEV_REFRESH_SECRET = "shopforge-dev-refresh-secret-change-in-production-32chars";
const DEV_WEBHOOK_SECRET = "shopforge-dev-webhook-secret";

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(4000),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1).default("file:./dev.db"),
    JWT_ACCESS_SECRET: z.string().min(16).default(DEV_ACCESS_SECRET),
    JWT_REFRESH_SECRET: z.string().min(16).default(DEV_REFRESH_SECRET),
    JWT_ACCESS_EXPIRES_IN: z.string().min(1).default("15m"),
    JWT_REFRESH_EXPIRES_IN: z.string().min(1).default("7d"),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    WEBHOOK_SECRET: z.string().min(8).default(DEV_WEBHOOK_SECRET),
    FREE_SHIPPING_THRESHOLD_CENTS: z.coerce.number().int().nonnegative().default(99900),
    FLAT_SHIPPING_CENTS: z.coerce.number().int().nonnegative().default(9900),
    TAX_RATE_BPS: z.coerce.number().int().min(0).max(5000).default(1800),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === "production") {
      if (val.JWT_ACCESS_SECRET === DEV_ACCESS_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_ACCESS_SECRET"],
          message: "JWT_ACCESS_SECRET must be changed in production",
        });
      }
      if (val.JWT_REFRESH_SECRET === DEV_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_REFRESH_SECRET"],
          message: "JWT_REFRESH_SECRET must be changed in production",
        });
      }
      if (val.WEBHOOK_SECRET === DEV_WEBHOOK_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["WEBHOOK_SECRET"],
          message: "WEBHOOK_SECRET must be changed in production",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

export const env = parsed.data;