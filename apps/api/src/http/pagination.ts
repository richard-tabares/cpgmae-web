export type PaginationInput = {
  page: number
  pageSize: number
}

export function paginationOffset({ page, pageSize }: PaginationInput): number {
  return (page - 1) * pageSize
}

export function paginationMeta(input: PaginationInput, total: number) {
  return {
    page: input.page,
    pageSize: input.pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / input.pageSize),
  }
}
