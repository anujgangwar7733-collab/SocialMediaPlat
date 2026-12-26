import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Avatar,
  Typography,
  Stack,
  Box,
  IconButton,
  Button,
  Divider,
  Collapse,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SendIcon from '@mui/icons-material/Send';
import api from '../api';

const AVATAR_COLORS = ['#1E60D5', '#0EA5E9', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B'];

function getAvatarColor(username = '') {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatTimeAgo(dateString) {
  if (!dateString) return '';
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function PostCard({ post, currentUser, onPostUpdated, onPostDeleted, onRequireAuth }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [likesModalOpen, setLikesModalOpen] = useState(false);

  const likes = post.likes || [];
  const comments = post.comments || [];
  const likesCount = post.likesCount ?? likes.length;
  const commentsCount = post.commentsCount ?? comments.length;

  const isLikedByMe = Boolean(
    currentUser && likes.some((like) => like.userId === currentUser.id || like.username === currentUser.username)
  );
  const isMyPost = Boolean(
    currentUser && (post.author?.userId === currentUser.id || post.author?.username === currentUser.username)
  );

  const handleToggleLike = async () => {
    if (!currentUser) {
      onRequireAuth();
      return;
    }

    // Optimistic update for instant UI feedback
    const optimisticLikes = isLikedByMe
      ? likes.filter((l) => l.userId !== currentUser.id && l.username !== currentUser.username)
      : [...likes, { userId: currentUser.id, username: currentUser.username, likedAt: new Date().toISOString() }];

    onPostUpdated({
      ...post,
      likes: optimisticLikes,
      likesCount: optimisticLikes.length,
    });

    try {
      const { data } = await api.post(`/posts/${post._id}/like`);
      onPostUpdated(data.post);
    } catch (err) {
      // Revert on failure
      onPostUpdated(post);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setCommentSubmitting(true);
    try {
      const { data } = await api.post(`/posts/${post._id}/comment`, { text: trimmed });
      onPostUpdated(data.post);
      setCommentText('');
      setShowComments(true);
    } catch (err) {
      console.error('Failed to comment:', err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/posts/${post._id}`);
      onPostDeleted(post._id);
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  return (
    <>
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ p: 2.25, '&:last-child': { pb: 1.5 } }}>
          {/* Post Header */}
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar
                sx={{
                  bgcolor: getAvatarColor(post.author?.username),
                  width: 40,
                  height: 40,
                  fontWeight: 700,
                }}
              >
                {(post.author?.username || 'U').charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography variant="subtitle2" fontWeight={700} lineHeight={1.2}>
                  @{post.author?.username || 'unknown'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatTimeAgo(post.createdAt)}
                </Typography>
              </Box>
            </Stack>

            {isMyPost && (
              <IconButton size="small" color="error" onClick={handleDelete} aria-label="delete post">
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>

          {/* Post Content */}
          {post.text && (
            <Typography
              variant="body1"
              sx={{
                mb: post.imageUrl ? 1.5 : 1,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                lineHeight: 1.55,
              }}
            >
              {post.text}
            </Typography>
          )}

          {post.imageUrl && (
            <Box sx={{ mb: 1.5 }}>
              <img src={post.imageUrl} alt="Post attachment" className="post-image" loading="lazy" />
            </Box>
          )}

          {/* Likes & Comments Summary */}
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 0.5, py: 0.5 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              onClick={() => likesCount > 0 && setLikesModalOpen(true)}
              sx={{
                cursor: likesCount > 0 ? 'pointer' : 'default',
                '&:hover': likesCount > 0 ? { textDecoration: 'underline' } : {},
              }}
            >
              {likesCount === 0
                ? '0 likes'
                : likesCount === 1
                ? `Liked by @${likes[0]?.username}`
                : `Liked by @${likes[0]?.username} and ${likesCount - 1} other${likesCount - 1 > 1 ? 's' : ''}`}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              onClick={() => setShowComments((prev) => !prev)}
              sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
            >
              {commentsCount} {commentsCount === 1 ? 'comment' : 'comments'}
            </Typography>
          </Stack>

          <Divider sx={{ my: 0.75 }} />

          {/* Action Buttons */}
          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              size="small"
              onClick={handleToggleLike}
              startIcon={isLikedByMe ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}
              sx={{
                color: isLikedByMe ? 'error.main' : 'text.secondary',
                py: 0.75,
              }}
            >
              {isLikedByMe ? 'Liked' : 'Like'} ({likesCount})
            </Button>

            <Button
              fullWidth
              size="small"
              onClick={() => setShowComments((prev) => !prev)}
              startIcon={<ChatBubbleOutlineIcon />}
              sx={{ color: 'text.secondary', py: 0.75 }}
            >
              Comment ({commentsCount})
            </Button>
          </Stack>

          {/* Comments Section */}
          <Collapse in={showComments}>
            <Box sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid #F1F5F9' }}>
              {comments.length > 0 ? (
                <Stack spacing={1.25} sx={{ mb: 1.5, maxHeight: 260, overflowY: 'auto' }}>
                  {comments.map((comment, index) => (
                    <Stack key={comment._id || index} direction="row" spacing={1.25} alignItems="flex-start">
                      <Avatar
                        sx={{
                          width: 28,
                          height: 28,
                          fontSize: 12,
                          fontWeight: 700,
                          bgcolor: getAvatarColor(comment.username),
                          mt: 0.25,
                        }}
                      >
                        {(comment.username || 'U').charAt(0).toUpperCase()}
                      </Avatar>
                      <Box
                        sx={{
                          bgcolor: '#F8FAFC',
                          borderRadius: 2.5,
                          px: 1.5,
                          py: 0.85,
                          flex: 1,
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" fontWeight={700}>
                            @{comment.username}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
                            {formatTimeAgo(comment.createdAt)}
                          </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ mt: 0.25, wordBreak: 'break-word' }}>
                          {comment.text}
                        </Typography>
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>
                  No comments yet. Be the first to comment!
                </Typography>
              )}

              <form onSubmit={handleAddComment}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TextField
                    size="small"
                    fullWidth
                    placeholder={currentUser ? 'Write a comment...' : 'Log in to write a comment'}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onFocus={() => {
                      if (!currentUser) onRequireAuth();
                    }}
                  />
                  <IconButton
                    type="submit"
                    color="primary"
                    disabled={!commentText.trim() || commentSubmitting}
                    aria-label="send comment"
                  >
                    <SendIcon />
                  </IconButton>
                </Stack>
              </form>
            </Box>
          </Collapse>
        </CardContent>
      </Card>

      {/* Liked By Modal */}
      <Dialog
        open={likesModalOpen}
        onClose={() => setLikesModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: 17 }}>
          Liked by ({likesCount})
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          <List dense>
            {likes.map((like, idx) => (
              <ListItem key={`${like.username}-${idx}`}>
                <ListItemAvatar>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: getAvatarColor(like.username), fontSize: 14 }}>
                    {(like.username || 'U').charAt(0).toUpperCase()}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={`@${like.username}`} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
      </Dialog>
    </>
  );
}
