export interface ApiError {
  code: string;
  message: string;
  details?: Array<{ path: string; message: string }>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
}
