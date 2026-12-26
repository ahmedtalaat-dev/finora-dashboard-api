import { NextFunction, Request, Response } from "express";
import { ZodTypeAny } from "zod";
import { badRequest } from "../utils/apiError";

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as typeof req.params;
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as typeof req.query;
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requireValidObjectId(
  rawId: string | string[] | undefined,
  label = "ID",
): string {
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!id || !/^[a-fA-F0-9]{24}$/.test(id)) {
    throw badRequest(`Invalid ${label}`);
  }
  return id;
}
