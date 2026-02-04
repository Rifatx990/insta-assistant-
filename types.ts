
export enum TaskStatus {
  PENDING = 'PENDING',
  AUTHENTICATING = 'AUTHENTICATING',
  PROXY_READY = 'PROXY_READY',
  QUEUED = 'QUEUED',
  SENDING = 'SENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface ProxyConfig {
  host: string;
  port: string;
  username?: string;
  password?: string;
  type: 'SOCKS5' | 'HTTP';
}

export interface IGCredentials {
  username: string;
  password?: string;
  isLoggedIn: boolean;
}

export interface AutomationTask {
  id: string;
  recipient: string;
  message: string;
  imageName?: string;
  imagePreview?: string; // Base64 encoded image
  scheduledTime: string; // ISO string
  timezone: string;
  status: TaskStatus;
  createdAt: string;
  logs: string[];
}

export interface SystemLogs {
  timestamp: string;
  message: string;
  level: 'info' | 'warn' | 'error' | 'success';
}
