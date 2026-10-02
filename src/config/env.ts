const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!rawApiBaseUrl) {
  throw new Error(
    "Missing required environment variable NEXT_PUBLIC_API_BASE_URL. Set it in .env.local, e.g. NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1"
  );
}

export const env = {
  apiBaseUrl: rawApiBaseUrl,
} as const;
