export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  id: number;
  username: string;
}

export interface ImageItem {
  id: number;
  status: "pending" | "ready" | "failed";
  created_at: string;
  url: string;
}

export interface SignResponse {
  storage_key: string;
  upload_url: string;
}
