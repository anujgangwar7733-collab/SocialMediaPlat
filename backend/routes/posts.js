const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const formatPost = (post) => ({
  _id: post._id,
  author: post.author,
  text: post.text,
  imageUrl: post.imageUrl,
  likes: post.likes || [],
  comments: post.comments || [],
  likesCount: (post.likes || []).length,
  commentsCount: (post.comments || []).length,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

// GET /api/posts - Public feed of all posts
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).lean();
    return res.json({
      posts: posts.map(formatPost),
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return res.status(500).json({ message: 'Failed to load feed posts.' });
  }
});

// POST /api/posts - Create a post (text, image, or both)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const imageUrl = typeof req.body.imageUrl === 'string' ? req.body.imageUrl.trim() : '';

    if (!text && !imageUrl) {
      return res.status(400).json({
        message: 'Please provide post text, an image, or both.',
      });
    }

    const post = await Post.create({
      author: {
        userId: req.user.id,
        username: req.user.username,
      },
      text,
      imageUrl,
      likes: [],
      comments: [],
    });

    return res.status(201).json({
      message: 'Post created successfully.',
      post: formatPost(post.toObject()),
    });
  } catch (error) {
    console.error('Create post error:', error);
    return res.status(500).json({ message: 'Failed to create post.' });
  }
});

// POST /api/posts/:id/like - Toggle like on a post
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const existingIndex = post.likes.findIndex(
      (like) => like.userId.toString() === req.user.id
    );

    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({
        userId: req.user.id,
        username: req.user.username,
        likedAt: new Date(),
      });
    }

    await post.save();

    return res.json({
      post: formatPost(post.toObject()),
    });
  } catch (error) {
    console.error('Like post error:', error);
    return res.status(500).json({ message: 'Failed to update like.' });
  }
});

// POST /api/posts/:id/comment - Add a comment to a post
router.post('/:id/comment', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return res.status(400).json({ message: 'Comment text cannot be empty.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    post.comments.push({
      userId: req.user.id,
      username: req.user.username,
      text,
      createdAt: new Date(),
    });

    await post.save();

    return res.status(201).json({
      post: formatPost(post.toObject()),
    });
  } catch (error) {
    console.error('Comment post error:', error);
    return res.status(500).json({ message: 'Failed to add comment.' });
  }
});

// DELETE /api/posts/:id - Delete own post
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (post.author.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }

    await post.deleteOne();
    return res.json({ message: 'Post deleted successfully.', id });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({ message: 'Failed to delete post.' });
  }
});

module.exports = router;
