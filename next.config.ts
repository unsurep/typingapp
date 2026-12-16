import fs from "fs";
import path from "path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

/** 31 days. Hobby image transformations are billed again on every stale revalidation. */
const IMAGE_CACHE_SECONDS = 60 * 60 * 24 * 31;

function blogCoverRedirects() {
    const dir = path.join(process.cwd(), "public", "blog");
    const redirects = fs
        .readdirSync(dir)
        .filter((file) => file.endsWith(".webp"))
        .map((file) => ({
            source: `/blog/${file.slice(0, -".webp".length)}.png`,
            destination: `/blog/${file}`,
            permanent: true,
        }));

    // Locale posts used to reference a cover file that was never added.
    redirects.push({
        source: "/blog/typing-certificate-helped-land-remote-job.png",
        destination: "/blog/t7.webp",
        permanent: true,
    });

    return redirects;
}

function blogCoverCacheHeaders() {
    const dir = path.join(process.cwd(), "public", "blog");
    return fs
        .readdirSync(dir)
        .filter((file) => file.endsWith(".webp"))
        .map((file) => ({
            source: `/blog/${file}`,
            headers: [
                {
                    key: "Cache-Control",
                    value: `public, max-age=${IMAGE_CACHE_SECONDS}`,
                },
            ],
        }));
}

const nextConfig: NextConfig = {
    images: {
        // One negotiated format. AVIF plus WebP would cache a second variant per width.
        // Accept: */* does not match image/webp, so those requests are encoded as JPEG
        // of the WebP source instead of a multi-megabyte PNG.
        formats: ["image/webp"],
        // Defaults go up to 3840. The widest cover layout is a 768px article hero
        // (1536px at 2x), and cards are ~256px. Drop the unused widths.
        deviceSizes: [640, 828, 1200, 1920],
        imageSizes: [256, 384],
        minimumCacheTTL: IMAGE_CACHE_SECONDS,
    },
    async redirects() {
        return blogCoverRedirects();
    },
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
                ],
            },
            // File paths only. A /blog/:path* pattern would also cache article HTML.
            ...blogCoverCacheHeaders(),
        ]
    },
};

export default withNextIntl(nextConfig);
