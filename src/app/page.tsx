"use client";

import { useState } from "react";

interface Post {
  authorName: string;
  authorUsername: string;
  authorProfileImage: string;
  text: string;
  createdAt: string;
  id: string;
  likeCount?: number;
  repostCount?: number;
  replyCount?: number;
}

interface FeedMeta {
  handle: string;
  displayName: string;
  avatar: string;
  followsCount: number;
  sampleSize: number;
}

export default function Home() {
  const [handle, setHandle] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [meta, setMeta] = useState<FeedMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchedHandle, setSearchedHandle] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = handle.trim().replace(/^@/, "");
    if (!cleaned) return;

    setLoading(true);
    setError("");
    setPosts([]);
    setMeta(null);
    setSearchedHandle(cleaned);

    try {
      const res = await fetch(
        `/api/feed?handle=${encodeURIComponent(cleaned)}`
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }

      setPosts(data.tweets);
      setMeta(data.meta || null);
    } catch {
      setError("Failed to fetch feed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const timeAgo = (dateString: string) => {
    const now = new Date();
    const then = new Date(dateString);
    const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    return `${days}d`;
  };

  const formatCount = (n?: number) => {
    if (n === undefined || n === null) return "";
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background: "linear-gradient(135deg, #e0f2fe 0%, #dbeafe 30%, #ede9fe 60%, #fce7f3 100%)",
        fontFamily: "'Fredoka', 'Nunito', 'Baloo 2', system-ui, sans-serif",
      }}
    >
      {/* Header */}
      <div
        className="sticky top-0 z-10 backdrop-blur-md border-b-4 border-blue-300"
        style={{ background: "rgba(224, 242, 254, 0.85)" }}
      >
        <div className="max-w-xl mx-auto px-4 py-4 text-center">
          <h1
            className="text-3xl font-extrabold"
            style={{
              background: "linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            🦋 Bluesky POV 🦋
          </h1>
          <p className="text-sm text-blue-400 font-medium mt-1">
            peek at the world through some lib&apos;s eyeballs 👀
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-xl mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-400 font-bold text-lg">
              @
            </span>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="type a handle (e.g. jay.bsky.team)"
              className="w-full bg-white border-3 border-blue-300 rounded-full py-3 pl-9 pr-4 text-gray-800 placeholder-blue-300 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-300 shadow-md text-base"
              style={{ borderWidth: "3px" }}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !handle.trim()}
            className="bg-gradient-to-r from-blue-400 to-purple-500 hover:from-blue-500 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold py-3 px-7 rounded-full transition-all shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 text-base"
          >
            {loading ? "🔍..." : "👁️ View"}
          </button>
        </form>

        {/* Profile card */}
        {meta && (
          <div
            className="mt-5 p-4 bg-white rounded-2xl flex items-center gap-4 shadow-lg"
            style={{ borderWidth: "3px", borderColor: "#93c5fd", borderStyle: "solid" }}
          >
            {meta.avatar ? (
              <img
                src={meta.avatar}
                alt={meta.displayName}
                className="w-14 h-14 rounded-full shadow-md"
                style={{ borderWidth: "3px", borderColor: "#c4b5fd", borderStyle: "solid" }}
              />
            ) : (
              <div
                className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-300 to-purple-300 flex items-center justify-center text-white text-xl font-extrabold shadow-md"
              >
                {meta.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-extrabold text-gray-800 text-lg">{meta.displayName}</p>
              <p className="text-sm text-blue-400 font-medium">@{meta.handle}</p>
              <p className="text-xs text-gray-400 mt-1">
                👥 Follows {meta.followsCount.toLocaleString()} accounts · Peeking at {meta.sampleSize} of them
              </p>
            </div>
          </div>
        )}

        {/* Disclaimer */}
        {posts.length > 0 && (
          <div className="mt-3 p-3 bg-yellow-50 border-2 border-yellow-300 rounded-xl text-xs text-yellow-700">
            ⚠️ This is a <strong>rough approximation</strong> of what{" "}
            <span className="font-bold text-yellow-900">@{meta?.handle || searchedHandle}</span>&apos;s
            feed might look like based on a random sample of who they follow.
            Not perfect! Not official! Just vibes! 🤷
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 bg-red-50 border-2 border-red-300 rounded-xl text-sm text-red-500 font-medium">
            😵 {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mt-8 text-center">
            <div className="text-5xl animate-bounce">🦋</div>
            <p className="mt-3 text-blue-500 font-bold text-sm">
              Fluttering through @{searchedHandle}&apos;s follows...
            </p>
            <p className="mt-1 text-blue-300 text-xs">
              Sampling accounts and grabbing recent posts ✨
            </p>
          </div>
        )}

        {/* Feed */}
        {posts.length > 0 && (
          <div className="mt-4 space-y-3">
            {posts.map((post) => (
              <div
                key={post.id}
                className="p-4 bg-white rounded-2xl shadow-md hover:shadow-lg transition-all hover:scale-[1.01]"
                style={{ borderWidth: "2px", borderColor: "#bfdbfe", borderStyle: "solid" }}
              >
                <div className="flex gap-3">
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {post.authorProfileImage ? (
                      <img
                        src={post.authorProfileImage}
                        alt={post.authorName}
                        className="w-10 h-10 rounded-full shadow-sm"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-300 to-pink-300 flex items-center justify-center text-white text-sm font-extrabold shadow-sm">
                        {post.authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 text-sm">
                      <span className="font-extrabold text-gray-800 truncate">
                        {post.authorName}
                      </span>
                      <span className="text-blue-400 truncate text-xs">
                        @{post.authorUsername}
                      </span>
                      <span className="text-gray-300">·</span>
                      <span className="text-gray-400 flex-shrink-0 text-xs">
                        {timeAgo(post.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                      {post.text}
                    </p>

                    {/* Engagement */}
                    <div className="mt-2.5 flex gap-5 text-xs text-gray-400 font-medium">
                      {post.replyCount !== undefined && (
                        <span className="hover:text-blue-500 transition-colors cursor-default">
                          💬 {formatCount(post.replyCount)}
                        </span>
                      )}
                      {post.repostCount !== undefined && (
                        <span className="hover:text-green-500 transition-colors cursor-default">
                          🔁 {formatCount(post.repostCount)}
                        </span>
                      )}
                      {post.likeCount !== undefined && (
                        <span className="hover:text-pink-500 transition-colors cursor-default">
                          💖 {formatCount(post.likeCount)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && posts.length === 0 && !searchedHandle && (
          <div className="mt-16 text-center">
            <p className="text-6xl mb-4">🦋✨</p>
            <p className="text-xl text-purple-500 font-extrabold">
              whose lib-brain do you wanna peek into?
            </p>
            <p className="text-sm mt-2 text-blue-400">
              Try: georgetakei.bsky.social, maddow.bsky.social, or any public Bluesky handle
            </p>
          </div>
        )}

        {!loading && !error && posts.length === 0 && searchedHandle && (
          <div className="mt-8 text-center text-gray-400">
            <p className="text-3xl mb-2">🤔</p>
            <p>No posts found for @{searchedHandle}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 mb-6 text-center text-xs text-gray-400">
          made with 🦋 and questionable taste
        </div>
      </div>
    </div>
  );
}