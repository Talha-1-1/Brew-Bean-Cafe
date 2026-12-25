const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Reply = require('../models/Reply');
const { protect, requireRole } = require('../middleware/auth');
const replyRoutes = require('./replyRoutes');

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Nest reply routes under /api/posts/:postId/replies
router.use('/:postId/replies', replyRoutes);

// GET /api/posts — list all non-hidden posts with pagination
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filter = { isHidden: { $ne: true } };

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate('author', 'name role')
        .sort({ isPinned: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Post.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return res.status(200).json({
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/posts — create a new post (authenticated)
router.post('/', protect, async (req, res, next) => {
  try {
    const { title, body, category } = req.body || {};

    if (!title || !String(title).trim() || !body || !String(body).trim()) {
      return res.status(400).json({ message: 'Post title and body are required' });
    }

    const post = await Post.create({
      author: req.user._id,
      title: String(title).trim(),
      body: String(body).trim(),
      ...(category ? { category } : {}),
    });

    await post.populate('author', 'name role');
    return res.status(201).json({ post });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
});

// GET /api/posts/:id — post detail with its replies
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findOne({ _id: id, isHidden: { $ne: true } }).populate(
      'author',
      'name role'
    );
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const replies = await Reply.find({ post: post._id })
      .populate('author', 'name role')
      .sort({ createdAt: 1 });

    return res.status(200).json({ post, replies });
  } catch (err) {
    return next(err);
  }
});

// Shared handler for PATCH / PUT /api/posts/:id — author only
async function updatePostHandler(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findById(id);
    if (!post || post.isHidden) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you can only edit your own posts' });
    }

    const { title, body, category } = req.body || {};
    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: 'Post title cannot be empty' });
      }
      post.title = String(title).trim();
    }
    if (body !== undefined) {
      if (!String(body).trim()) {
        return res.status(400).json({ message: 'Post body cannot be empty' });
      }
      post.body = String(body).trim();
    }
    if (category !== undefined) {
      post.category = category;
    }

    if (title === undefined && body === undefined && category === undefined) {
      return res.status(400).json({ message: 'Provide title, body, or category to update' });
    }

    await post.save();
    await post.populate('author', 'name role');
    return res.status(200).json({ post });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
}

router.patch('/:id', protect, updatePostHandler);
router.put('/:id', protect, updatePostHandler);

// DELETE /api/posts/:id — author only
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you can only delete your own posts' });
    }

    await Reply.deleteMany({ post: post._id });
    await post.deleteOne();

    return res.status(200).json({ message: 'Post deleted' });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/posts/:id/hide — staff-only moderation route
router.patch('/:id/hide', protect, requireRole('staff'), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const shouldHide = req.body?.isHidden !== undefined ? Boolean(req.body.isHidden) : true;
    post.isHidden = shouldHide;
    await post.save();
    await post.populate('author', 'name role');

    return res.status(200).json({ post });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
