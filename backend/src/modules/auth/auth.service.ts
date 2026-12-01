import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { ConflictError, UnauthorizedError } from "../../common/errors/AppError";
import { comparePassword, hashPassword } from "../../common/utils/password";
import {
  hashToken,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  UserRole,
  verifyRefreshToken,
} from "../../common/utils/jwt";
import { serializeUser } from "../../common/utils/serializers";

async function issueTokenPair(user: { id: string; email: string; role: string }) {
  const jti = crypto.randomUUID();
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role as UserRole,
  });
  const refreshToken = signRefreshToken({ sub: user.id, jti });
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new ConflictError("Email is already registered", "EMAIL_EXISTS");
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: "CUSTOMER",
    },
  });

  const tokens = await issueTokenPair(user);
  return {
    user: serializeUser(user),
    ...tokens,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  const valid = await comparePassword(input.password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS");
  }

  const tokens = await issueTokenPair(user);
  return {
    user: serializeUser(user),
    ...tokens,
  };
}

export async function rotateRefreshToken(rawRefreshToken: string) {
  const decoded = verifyRefreshToken(rawRefreshToken);
  const tokenHash = hashToken(rawRefreshToken);

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored) {
    throw new UnauthorizedError("Refresh token not recognized", "INVALID_REFRESH_TOKEN");
  }

  if (stored.revokedAt) {
    // Token reuse detected — revoke all active refresh tokens for this user
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new UnauthorizedError("Refresh token has been revoked", "TOKEN_REUSE_DETECTED");
  }

  if (stored.expiresAt <= new Date() || stored.userId !== decoded.sub) {
    throw new UnauthorizedError("Refresh token expired", "INVALID_REFRESH_TOKEN");
  }

  const newJti = crypto.randomUUID();
  const accessToken = signAccessToken({
    sub: stored.user.id,
    email: stored.user.email,
    role: stored.user.role as UserRole,
  });
  const refreshToken = signRefreshToken({ sub: stored.user.id, jti: newJti });
  const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        tokenHash: hashToken(refreshToken),
        userId: stored.user.id,
        expiresAt,
      },
    }),
  ]);

  return { accessToken, refreshToken };
}

export async function logoutUser(rawRefreshToken: string) {
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return { loggedOut: true };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new UnauthorizedError("User not found", "UNAUTHORIZED");
  }
  return { user: serializeUser(user) };
}