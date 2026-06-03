export interface ClickRecord {
  timestamp: string; // ISO string
  referrer: string;  // e.g. "Direct", "Google", "GitHub", "Twitter", etc.
  browser: string;   // e.g. "Chrome", "Firefox", "Safari", "Edge"
  device: string;    // e.g. "Desktop", "Mobile", "Tablet"
  os: string;        // e.g. "Windows", "MacOS", "Linux", "iOS", "Android"
}

export interface UrlMapping {
  code: string;
  originalUrl: string;
  title: string;
  createdAt: string; // ISO string
  clicks: number;
  clicksData: ClickRecord[];
}

export type TimeFilter = '24h' | '7d' | '30d' | 'all';
