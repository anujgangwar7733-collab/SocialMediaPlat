import React, { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  TextField,
  Button,
  Stack,
  Box,
  Avatar,
  IconButton,
  Typography,
  Alert,
  Collapse,
} from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';
import LinkIcon from '@mui/icons-material/Link';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import api from '../api';

// Compress uploaded images client-side so they load fast and work reliably across deployments
const compressImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1080;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed);
      };
      img.onerror = () => reject(new Error('Failed to load selected image.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

export default function CreatePostCard({ user, onPostCreated, onRequireAuth }) {
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const canSubmit = (text.trim().length > 0 || imageUrl.trim().length > 0) && !submitting;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError('Image size must be under 8 MB.');
      return;
    }

    try {
      setError('');
      const compressedDataUrl = await compressImageFile(file);
      setImageUrl(compressedDataUrl);
      setShowUrlInput(false);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    if (!text.trim() && !imageUrl.trim()) {
      setError('Write something or add an image to post.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const { data } = await api.post('/posts', {
        text: text.trim(),
        imageUrl: imageUrl.trim(),
      });
      onPostCreated(data.post);
      setText('');
      setImageUrl('');
      setShowUrlInput(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card sx={{ mb: 2.5 }}>
      <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2 } }}>
        <form onSubmit={handleSubmit}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <Avatar
              sx={{
                bgcolor: 'primary.main',
                width: 40,
                height: 40,
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              {user ? user.username.charAt(0).toUpperCase() : '?'}
            </Avatar>

            <Box sx={{ flex: 1 }}>
              <TextField
                placeholder={
                  user
                    ? `What's on your mind, @${user.username}?`
                    : 'Log in to share a post or photo with the community...'
                }
                multiline
                minRows={2}
                maxRows={6}
                fullWidth
                variant="standard"
                InputProps={{ disableUnderline: true }}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (error) setError('');
                }}
                onFocus={() => {
                  if (!user) onRequireAuth();
                }}
                sx={{
                  bgcolor: '#F8FAFC',
                  borderRadius: 2.5,
                  px: 1.75,
                  py: 1.25,
                  border: '1px solid #E2E8F0',
                }}
              />

              <Collapse in={showUrlInput}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Paste an image URL (https://...)"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  sx={{ mt: 1.25 }}
                />
              </Collapse>

              {imageUrl && (
                <Box sx={{ position: 'relative', mt: 1.5 }}>
                  <img src={imageUrl} alt="Post preview" className="preview-image" />
                  <IconButton
                    size="small"
                    onClick={() => setImageUrl('')}
                    aria-label="remove image"
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      bgcolor: 'rgba(15, 23, 42, 0.72)',
                      color: '#fff',
                      '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.9)' },
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              )}

              {error && (
                <Alert severity="error" sx={{ mt: 1.25, py: 0.25 }}>
                  {error}
                </Alert>
              )}

              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mt: 1.5, pt: 1, borderTop: '1px solid #F1F5F9' }}
              >
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleFileSelect}
                  />
                  <Button
                    size="small"
                    startIcon={<ImageIcon />}
                    onClick={() => {
                      if (!user) return onRequireAuth();
                      fileInputRef.current?.click();
                    }}
                    sx={{ color: 'text.secondary', fontWeight: 600 }}
                  >
                    Photo
                  </Button>
                  <Button
                    size="small"
                    startIcon={<LinkIcon />}
                    onClick={() => {
                      if (!user) return onRequireAuth();
                      setShowUrlInput((prev) => !prev);
                    }}
                    sx={{ color: 'text.secondary', fontWeight: 600 }}
                  >
                    Image URL
                  </Button>
                </Stack>

                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  endIcon={<SendIcon />}
                  disabled={!canSubmit}
                  sx={{ px: 2.25 }}
                >
                  {submitting ? 'Posting...' : 'Post'}
                </Button>
              </Stack>

              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                You can post text, an image, or both.
              </Typography>
            </Box>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
