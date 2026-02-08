import { sleep } from "./common";

interface RetryConfig {
  maxAttempts?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
}

const defaultRetryConfig: RetryConfig = {
  maxAttempts: 5,
  initialDelay: 1000, // 1 second
  maxDelay: 32000, // 32 seconds
  backoffFactor: 2,
};

export class RateLimitError extends Error {
  retryAfter?: number;
  constructor(message: string, retryAfter?: number) {
    super(message);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const mergedConfig = {
    ...defaultRetryConfig,
    ...config,
  };

  // Ensure these have number values from defaults if not provided or if explicitly undefined in config
  const maxAttempts = mergedConfig.maxAttempts!;
  const initialDelay = mergedConfig.initialDelay!;
  const maxDelay = mergedConfig.maxDelay!;
  const backoffFactor = mergedConfig.backoffFactor!;

  let lastError: Error | null = null;
  let attempt = 0;
  let currentDelay = initialDelay; // Renamed from 'delay' to avoid confusion

  while (attempt < maxAttempts) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if error is an instance of Error before accessing .message
      const isNetworkError = error instanceof Error && error.message.includes("network");

      if (
        !(error instanceof RateLimitError) &&
        !(error instanceof TypeError) && // TypeError can be a form of network error
        !isNetworkError
      ) {
        throw error;
      }

      attempt++;

      if (attempt === maxAttempts) {
        throw lastError;
      }

      if (error instanceof RateLimitError && error.retryAfter) {
        currentDelay = error.retryAfter * 1000;
      } else {
        currentDelay = Math.min(currentDelay * backoffFactor, maxDelay);
      }

      const jitter = Math.random() * 1000;
      await sleep(currentDelay + jitter);
    }
  }

  throw lastError; // lastError will not be null here due to the loop logic
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  retryConfig?: RetryConfig
): Promise<Response> {
  return withRetry(async () => {
    const response = await fetch(url, options);

    if (response.status === 429) {
      const retryAfter = parseInt(
        response.headers.get("retry-after") || "0",
        10
      );
      throw new RateLimitError("Rate limit exceeded", retryAfter);
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response;
  }, retryConfig);
}

export function handleStripeBlockedError(): void {
  const message = `
    It appears that Stripe resources are being blocked by your browser.
    This is likely due to an ad blocker or security extension.
    To use payment features, please:
    1. Disable your ad blocker for this site
    2. Allow resources from r.stripe.com
    3. Refresh the page
  `;

  console.warn(message);
  // You might want to show this message to the user in your UI
}
