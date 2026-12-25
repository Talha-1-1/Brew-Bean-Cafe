const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const Reply = require('../models/Reply');
const { protect } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// GET /api/posts/:postId/replies — list replies for a visible post
router.get('/', async (req, res, next) => {
  try {
    const { postId } = req.params;
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findOne({ _id: postId, isHidden: { $ne: true } });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const replies = await Reply.find({ post: post._id })
      .populate('author', 'name role')
      .sort({ createdAt: 1 });

    return res.status(200).json({ replies });
  } catch (err) {
    return next(err);
  }
});

// POST /api/posts/:postId/replies — create a reply on a post (authenticated)
router.post('/', protect, async (req, res, next) => {
  try {
    const { postId } = req.params;
    if (!isValidObjectId(postId)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const post = await Post.findOne({ _id: postId, isHidden: { $ne: true } });
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const { body } = req.body || {};
    if (!body || !String(body).trim()) {
      return res.status(400).json({ message: 'Reply body is required' });
    }

    const reply = await Reply.create({
      post: post._id,
      author: req.user._id,
      body: String(body).trim(),
    });

    await reply.populate('author', 'name role');
    return res.status(201).json({ reply });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
});

// PATCH /api/posts/:postId/replies/:replyId — edit own reply
router.patch('/:replyId', protect, async (req, res, next) => {
  try {
    const { postId, replyId } = req.params;
    if (!isValidObjectId(postId) || !isValidObjectId(replyId)) {
      return res.status(400).json({ message: 'Invalid post or reply ID' });
    }

    const reply = await Reply.findOne({ _id: replyId, post: postId });
    if (!reply) {
      return res.status(404).json({ message: 'Reply not found' });
    }

    if (reply.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you can only edit your own replies' });
    }

    const { body } = req.body || {};
    if (!body || !String(body).trim()) {
      return res.status(400).json({ message: 'Reply body is required' });
    }

    reply.body = String(body).trim();
    await reply.save();
    await reply.populate('author', 'name role');

    return res.status(200).json({ reply });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    return next(err);
  }
});

// DELETE /api/posts/:postId/replies/:replyId — delete own reply
router.delete('/:replyId', protect, async (req, res, next) => {
  try {
    const { postId, replyId } = req.params;
    if (!isValidObjectId(postId) || !isValidObjectId(replyId)) {
      return res.status(400).json({ message: 'Invalid post or reply ID' });
    }

    const reply = await Reply.findOne({ _id: replyId, post: postId });
    if (!reply) {
      return res.status(404).json({ message: 'Reply not found' });
    }

    if (reply.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you can only delete your own replies' });
    }

    await reply.deleteOne();
    return res.status(200).json({ message: 'Reply deleted' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
