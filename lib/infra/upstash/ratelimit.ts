import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"
import {
  AUTH_RATE_LIMIT_REQUESTS,
  AUTH_RATE_LIMIT_WINDOW,
  BOOKING_RATE_LIMIT_REQUESTS,
  BOOKING_RATE_LIMIT_WINDOW,
} from "../../config/constants"
import { logger } from "../../utils/logger"

const redis = process.env.UPSTASH_REDIS_REST_URL
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null

export const authRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(AUTH_RATE_LIMIT_REQUESTS, AUTH_RATE_LIMIT_WINDOW),
      analytics: true,
      prefix: "ratelimit:auth",
    })
  : null

export const bookingRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(BOOKING_RATE_LIMIT_REQUESTS, BOOKING_RATE_LIMIT_WINDOW),
      analytics: true,
      prefix: "ratelimit:booking",
    })
  : null

export async function checkRateLimit(
  identifier: string,
  limiter: Ratelimit | null,
): Promise<{ blocked: boolean; headers: Record<string, string> }> {
  if (!limiter) {
    return { blocked: false, headers: {} }
  }
  try {
    const { success, limit, remaining, reset } =
      await limiter.limit(identifier)
    return {
      blocked: !success,
      headers: {
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": String(remaining),
        "X-RateLimit-Reset": String(reset),
      },
    }
  } catch (error) {
    logger.warn("Rate limiter unavailable — allowing request", { identifier, error })
    return { blocked: false, headers: {} }
  }
}