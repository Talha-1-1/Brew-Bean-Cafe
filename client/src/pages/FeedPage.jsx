import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PAGE_LIMIT = 4;

export default function FeedPage() {
  const { isAuthenticated, token, user } = useAuth();

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, hasMore: false, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Create-post form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('general');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const fetchPosts = useCallback(async (targetPage, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const data = await apiRequest(`/api/posts?page=${targetPage}&limit=${PAGE_LIMIT}`);
      setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
      if (data.pagination) {
        setPagination(data.pagination);
        setPage(data.pagination.page);
      }
    } catch (err) {
      setError(err.message || 'Failed to load community posts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts(1, false);
  }, [fetchPosts]);

  async function handleCreatePost(e) {
    e.preventDefault();
    setCreateError('');
    setCreating(true);

    try {
      await apiRequest('/api/posts', {
        method: 'POST',
        token,
        body: { title, body, category },
      });
      setTitle('');
      setBody('');
      setCategory('general');
      await fetchPosts(1, false);
    } catch (err) {
      setCreateError(err.message || 'Could not publish post');
    } finally {
      setCreating(false);
    }
  }

  async function handleHidePost(postId) {
    setError('');
    try {
      await apiRequest(`/api/posts/${postId}/hide`, {
        method: 'PATCH',
        token,
        body: { isHidden: true },
      });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (err) {
      setError(err.message || 'Failed to hide post');
    }
  }

  return (
    <div>
      <section className="card" style={{ background: 'linear-gradient(135deg, #fffdf9 0%, #f5ead8 100%)' }}>
        <h1 style={{ margin: '0 0 0.35rem' }}>Coffeehouse Community Board</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Pull up a chair—share tasting notes, upcoming cafe events, and neighborhood updates.
        </p>
      </section>

      {isAuthenticated ? (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Start a Conversation</h2>
          {createError && <div className="alert-error">{createError}</div>}

          <form onSubmit={handleCreatePost}>
            <div className="form-group">
              <label className="form-label" htmlFor="post-title">
                Title
              </label>
              <input
                id="post-title"
                type="text"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What's brewing today?"
                maxLength={140}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-category">
                Category
              </label>
              <select
                id="post-category"
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="general">General</option>
                <option value="drinks">Drinks</option>
                <option value="events">Events</option>
                <option value="feedback">Feedback</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-body">
                Message
              </label>
              <textarea
                id="post-body"
                className="form-textarea"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share your thoughts with the Brew & Bean community..."
                maxLength={5000}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Posting...' : 'Publish Post'}
            </button>
          </form>
        </section>
      ) : (
        <div className="alert-info">
          Want to start a thread or reply? <Link to="/login">Log in</Link> or{' '}
          <Link to="/signup">sign up</Link> to join in.
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card loading-box">Brewing fresh posts...</div>
      ) : posts.length === 0 ? (
        <div className="card loading-box">No posts yet. Be the first to start a conversation!</div>
      ) : (
        <>
          {posts.map((post) => (
            <article key={post._id} className="card">
              <div className="card-header">
                <h2 className="post-title">
                  <Link to={`/posts/${post._id}`}>{post.title}</Link>
                </h2>
                <div className="actions-row">
                  {post.isPinned && <span className="badge badge-pinned">Pinned</span>}
                  <span className="badge">{post.category}</span>
                </div>
              </div>

              <div className="post-meta">
                <span>By {post.author?.name || 'Guest'}</span>
                {post.author?.role === 'staff' && (
                  <span className="badge badge-staff">Staff</span>
                )}
                <span>•</span>
                <span>{new Date(post.createdAt).toLocaleDateString()}</span>
              </div>

              <p style={{ margin: '0 0 0.85rem', whiteSpace: 'pre-line' }}>
                {post.body.length > 220 ? `${post.body.slice(0, 220)}...` : post.body}
              </p>

              <div className="actions-row">
                <Link to={`/posts/${post._id}`} className="btn btn-secondary btn-sm">
                  Read &amp; Reply
                </Link>
                {user?.role === 'staff' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleHidePost(post._id)}
                  >
                    Hide Post
                  </button>
                )}
              </div>
            </article>
          ))}

          <div className="pagination-bar">
            <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>
              Showing {posts.length} of {pagination.total} posts (Page {page} of {pagination.totalPages})
            </span>

            {pagination.hasMore && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={loadingMore}
                onClick={() => fetchPosts(page + 1, true)}
              >
                {loadingMore ? 'Loading more...' : 'Load More Posts'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
