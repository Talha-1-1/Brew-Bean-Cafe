import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, token, user } = useAuth();

  const [post, setPost] = useState(null);
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Reply form state
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState('');

  // Edit post state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/posts/${id}`);
      setPost(data.post);
      setReplies(data.replies || []);
      setEditTitle(data.post.title);
      setEditBody(data.post.body);
    } catch (err) {
      setError(err.message || 'Failed to load post');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleReplySubmit(e) {
    e.preventDefault();
    setReplyError('');
    setReplying(true);

    try {
      const data = await apiRequest(`/api/posts/${id}/replies`, {
        method: 'POST',
        token,
        body: { body: replyBody },
      });
      setReplies((prev) => [...prev, data.reply]);
      setReplyBody('');
    } catch (err) {
      setReplyError(err.message || 'Failed to post reply');
    } finally {
      setReplying(false);
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setError('');
    setSavingEdit(true);

    try {
      const data = await apiRequest(`/api/posts/${id}`, {
        method: 'PATCH',
        token,
        body: { title: editTitle, body: editBody },
      });
      setPost(data.post);
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Failed to update post');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeletePost() {
    setError('');
    try {
      await apiRequest(`/api/posts/${id}`, {
        method: 'DELETE',
        token,
      });
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to delete post');
    }
  }

  async function handleDeleteReply(replyId) {
    setReplyError('');
    try {
      await apiRequest(`/api/posts/${id}/replies/${replyId}`, {
        method: 'DELETE',
        token,
      });
      setReplies((prev) => prev.filter((r) => r._id !== replyId));
    } catch (err) {
      setReplyError(err.message || 'Failed to delete reply');
    }
  }

  if (loading) {
    return <div className="card loading-box">Loading post and replies...</div>;
  }

  if (error && !post) {
    return (
      <div>
        <div className="alert-error">{error}</div>
        <Link to="/" className="btn btn-secondary">
          Back to Feed
        </Link>
      </div>
    );
  }

  const isAuthor = Boolean(user && post?.author?._id === user.id);

  return (
    <div>
      <p style={{ marginTop: 0 }}>
        <Link to="/">&larr; Back to Community Feed</Link>
      </p>

      {error && <div className="alert-error">{error}</div>}

      <article className="card">
        {editing ? (
          <form onSubmit={handleSaveEdit}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-title">
                Title
              </label>
              <input
                id="edit-title"
                type="text"
                className="form-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-body">
                Message
              </label>
              <textarea
                id="edit-body"
                className="form-textarea"
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                required
              />
            </div>
            <div className="actions-row">
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="card-header">
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{post.title}</h1>
              <span className="badge">{post.category}</span>
            </div>

            <div className="post-meta">
              <span>By {post.author?.name || 'Guest'}</span>
              {post.author?.role === 'staff' && (
                <span className="badge badge-staff">Staff</span>
              )}
              <span>•</span>
              <span>{new Date(post.createdAt).toLocaleString()}</span>
            </div>

            <p style={{ whiteSpace: 'pre-line', marginBottom: '1rem' }}>{post.body}</p>

            {isAuthor && (
              <div className="actions-row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditing(true)}
                >
                  Edit Post
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={handleDeletePost}
                >
                  Delete Post
                </button>
              </div>
            )}
          </>
        )}
      </article>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
          Replies ({replies.length})
        </h2>

        {replyError && <div className="alert-error">{replyError}</div>}

        {replies.length === 0 ? (
          <p style={{ color: 'var(--muted)' }}>No replies yet. Start the discussion below!</p>
        ) : (
          <div>
            {replies.map((reply) => {
              const isReplyAuthor = Boolean(user && reply.author?._id === user.id);
              return (
                <div key={reply._id} className="reply-item">
                  <div className="post-meta" style={{ marginBottom: '0.35rem' }}>
                    <strong>{reply.author?.name || 'Guest'}</strong>
                    {reply.author?.role === 'staff' && (
                      <span className="badge badge-staff">Staff</span>
                    )}
                    <span>•</span>
                    <span>{new Date(reply.createdAt).toLocaleString()}</span>
                  </div>
                  <p style={{ margin: '0 0 0.4rem', whiteSpace: 'pre-line' }}>{reply.body}</p>
                  {isReplyAuthor && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteReply(reply._id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.1rem 0' }} />

        {isAuthenticated ? (
          <form onSubmit={handleReplySubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reply-body">
                Add a Reply
              </label>
              <textarea
                id="reply-body"
                className="form-textarea"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write your reply..."
                maxLength={2000}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={replying}>
              {replying ? 'Posting reply...' : 'Post Reply'}
            </button>
          </form>
        ) : (
          <div className="alert-info" style={{ marginBottom: 0 }}>
            <Link to="/login">Log in</Link> or <Link to="/signup">sign up</Link> to post a reply.
          </div>
        )}
      </section>
    </div>
  );
}
