export interface LinkClickLog {
  timestamp: string;
  referrer: string;
  userAgent: string;
  ip?: string;
}

export interface LinkStats {
  clicks: number;
  clickLogs: LinkClickLog[];
}

export interface Link {
  id: string;
  longUrl: string;
  shortCode: string;
  title?: string;
  createdAt: string;
  clicks: number;
  stats: LinkStats;
  expiresAt?: string | null;
}

export type UserRole = "admin" | "moderator";

export interface Moderator {
  id: string;
  username: string;
  passwordConf: string;
  createdAt: string;
}


