export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown;
}

export interface ApiValidationError {
  type?: string;
  value?: unknown;
  msg: string;
  path?: string;
  location?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ApiValidationError[] | Record<string, unknown> | null;
}
