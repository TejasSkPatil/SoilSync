export interface ApiHealthResponse {
  status: string;
  service: string;
  environment?: string;
  uptimeSeconds?: number;
  timestamp: string;
}

export interface DatabaseHealthResponse {
  service: string;
  status: string;
  connected: boolean;
  ping: boolean;
  message: string;
  timestamp: string;
}

export interface MlHealthResponse {
  service: string;
  status: string;
  reachable: boolean;
  modelAvailable: boolean;
  modelStatus?: string;
  message?: string;
  timestamp: string;
}
