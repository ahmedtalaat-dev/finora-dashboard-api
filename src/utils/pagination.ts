import { PaginationMeta } from "./apiResponse";

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
  sortBy: string;
  sortOrder: 1 | -1;
}

export function parsePagination(
  query: Record<string, unknown>,
  allowedSortFields: readonly string[],
  defaultSortBy = "createdAt",
): ParsedPagination {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? 10);

  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), 100)
      : 10;
  const skip = (page - 1) * limit;

  const requestedSort =
    typeof query.sortBy === "string" ? query.sortBy : defaultSortBy;
  const sortBy = allowedSortFields.includes(requestedSort)
    ? requestedSort
    : defaultSortBy;
  const sortOrder: 1 | -1 = query.sortOrder === "asc" ? 1 : -1;

  return { page, limit, skip, sortBy, sortOrder };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
