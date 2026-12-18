import { strict } from "./strict";

/**
 * Review build (PUBLIC_REVIEW_BUILD=true): the development copy the foundation looks at
 * before launch. Every page says it is a test version and asks people not to send money,
 * search engines are told not to index it, and an unverified M-Pesa number is masked.
 * A production build (STRICT_CONTENT=true) can never be a review build.
 */
export const review =
  String(import.meta.env.PUBLIC_REVIEW_BUILD ?? process.env.PUBLIC_REVIEW_BUILD) === "true";

if (review && strict)
  throw new Error("[review build] PUBLIC_REVIEW_BUILD and STRICT_CONTENT cannot both be true.");

/** "0723654885" -> "07•• ••• •••": keeps the shape on the page without a usable number. */
export const maskNumber = (n: string) => n.replace(/\d/g, (d, i: number) => (i < 2 ? d : "•"));
