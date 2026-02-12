import { NextRequest, NextResponse } from "next/server";

const BSKY_BASE = "https://public.api.bsky.app/xrpc";
const SAMPLE_SIZE = 30;

const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

function getCached(key: string) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key: string, data: unknown) {
  cache.set(key, { data, timestamp: Date.now() });
}

async function bskyFetch(endpoint: string) {
  const res = await fetch(BSKY_BASE + "/" + endpoint);

  if (!res.ok) {
    const errorBody = await res.text();
    console.error("Bluesky API error " + res.status + ": " + errorBody);

    if (res.status === 429) {
      throw new Error("Rate limited. Please try again in a minute.");
    }
    if (res.status === 400) {
      throw new Error("User not found on Bluesky.");
    }
    throw new Error("Bluesky API returned status " + res.status);
  }

  return res.json();
}

function shuffleAndSample(arr: unknown[], n: number) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

async function fetchPostForUser(user: any) {
  try {
    const feed = await bskyFetch(
      "app.bsky.feed.getAuthorFeed?actor=" +
        encodeURIComponent(user.did) +
        "&limit=5&filter=posts_no_replies"
    );

    if (!feed.feed || feed.feed.length === 0) return null;

    const original = feed.feed.find(function (item: any) {
      return !item.reason;
    });
    if (!original) return null;

    const post = original.post;
    return {
      authorName: user.displayName || user.handle,
      authorUsername: user.handle,
      authorProfileImage: user.avatar || "",
      text: post.record?.text || "",
      createdAt: post.record?.createdAt || post.indexedAt,
      id: post.uri,
      likeCount: post.likeCount,
      repostCount: post.repostCount,
      replyCount: post.replyCount,
    };
  } catch {
    return null;
  }
}

async function fetchAllPosts(users: any[]) {
  const concurrency = 5;
  const results: any[] = [];
  const queue = [...users];

  async function worker() {
    while (queue.length > 0) {
      const user = queue.shift();
      if (!user) break;
      try {
        const result = await fetchPostForUser(user);
        if (result) results.push(result);
      } catch {
        // skip
      }
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(concurrency, queue.length); i++) {
    workers.push(worker());
  }
  await Promise.all(workers);

  return results;
}

export async function GET(request: NextRequest) {
  const handle = request.nextUrl.searchParams.get("handle");

  if (!handle) {
    return NextResponse.json(
      { error: "Missing 'handle' parameter." },
      { status: 400 }
    );
  }

  let cleanHandle = handle.replace(/^@/, "").trim().toLowerCase();
  if (!cleanHandle.includes(".")) {
    cleanHandle = cleanHandle + ".bsky.social";
  }

  const feedCacheKey = "feed:" + cleanHandle;
  const cachedFeed = getCached(feedCacheKey);
  if (cachedFeed) {
    return NextResponse.json(cachedFeed);
  }

  try {
    const profile = await bskyFetch(
      "app.bsky.actor.getProfile?actor=" + encodeURIComponent(cleanHandle)
    );

    if (!profile || !profile.did) {
      return NextResponse.json(
        { error: "User @" + cleanHandle + " not found on Bluesky." },
        { status: 404 }
      );
    }

    const did = profile.did;

    let allFollows: any[] = [];
    let cursor = "";

    for (let i = 0; i < 2; i++) {
      let url =
        "app.bsky.graph.getFollows?actor=" +
        encodeURIComponent(did) +
        "&limit=100";
      if (cursor) url = url + "&cursor=" + encodeURIComponent(cursor);

      const followsData = await bskyFetch(url);

      if (followsData.follows && followsData.follows.length > 0) {
        allFollows = allFollows.concat(followsData.follows);
      }

      cursor = followsData.cursor || "";
      if (!cursor) break;
    }

    if (allFollows.length === 0) {
      return NextResponse.json(
        {
          error:
            "@" + cleanHandle + " doesn't appear to follow anyone on Bluesky.",
        },
        { status: 404 }
      );
    }

    const sampled = shuffleAndSample(allFollows, SAMPLE_SIZE);

    const posts = await fetchAllPosts(sampled);

    posts.sort(function (a: any, b: any) {
      return (
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    const response = {
      tweets: posts,
      meta: {
        handle: cleanHandle,
        displayName: profile.displayName || cleanHandle,
        avatar: profile.avatar || "",
        followsCount: profile.followsCount || allFollows.length,
        sampleSize: sampled.length,
      },
    };
    setCache(feedCacheKey, response);

    return NextResponse.json(response);
  } catch (err: any) {
    console.error("Feed API error:", err);
    const message = err?.message || "Something went wrong.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}