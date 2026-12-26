import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../modules/users/userModel.js";
import { unauthorized } from "../utils/apiError.js";

interface AccessTokenPayload {
  sub: string;
  type: "access";
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw unauthorized("Missing or invalid authorization header");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw unauthorized("Missing access token");
    }

    const decoded = jwt.verify(
      token,
      env.JWT_ACCESS_SECRET,
    ) as AccessTokenPayload;
    if (decoded.type !== "access" || !decoded.sub) {
      throw unauthorized("Invalid access token");
    }

    const user = await User.findById(decoded.sub).select("email");
    if (!user) {
      throw unauthorized("Account no longer exists");
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
    };

    next();
  } catch (err) {
    if (
      err instanceof jwt.JsonWebTokenError ||
      err instanceof jwt.TokenExpiredError
    ) {
      next(unauthorized("Invalid or expired access token", "TOKEN_EXPIRED"));
      return;
    }
    next(err);
  }
}
