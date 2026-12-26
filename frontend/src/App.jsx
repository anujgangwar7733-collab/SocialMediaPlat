import React, { useState, useEffect, useCallback } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Stack,
  Chip,
  Paper,
  BottomNavigation,
  BottomNavigationAction,
  CircularProgress,
  Alert,
  Snackbar,
  Avatar,
  Card,
  CardContent,
  Divider,
} from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import LogoutIcon from '@mui/icons-material/Logout';
import RefreshIcon from '@mui/icons-material/Refresh';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import api from './api';
import AuthDialog from './components/AuthDialog';
import CreatePostCard from './components/CreatePostCard';
import PostCard from './components/PostCard';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('social_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [feedError, setFeedError] = useState('');
  const [navTab, setNavTab] = useState(0); // 0 = Feed, 1 = Create, 2 = Profile
  const [feedFilter, setFeedFilter] = useState('all'); // 'all' | 'mine'
  const [authDialog, setAuthDialog] = useState({ open: false, tab: 0 });
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });

  const showNotice = (message) => setSnackbar({ open: true, message });

  const fetchPosts = useCallback(async () => {
    setLoadingPosts(true);
    setFeedError('');
    try {
      const { data } = await api.get('/posts');
      setPosts(data.posts || []);
    } catch (err) {
      setFeedError(err.response?.data?.message || 'Unable to load posts. Check backend connection.');
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Verify token on mount if user exists in localStorage
  useEffect(() => {
    const token = localStorage.getItem('social_token');
    if (!token) return;
    api
      .get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem('social_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('social_token');
        localStorage.removeItem('social_user');
        setUser(null);
      });
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('social_token');
    localStorage.removeItem('social_user');
    setUser(null);
    setFeedFilter('all');
    setNavTab(0);
    showNotice('Logged out successfully.');
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
    setNavTab(0);
    showNotice('Post published!');
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) => prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
  };

  const handlePostDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((p) => p._id !== deletedId));
    showNotice('Post deleted.');
  };

  const openLogin = () => setAuthDialog({ open: true, tab: 0 });
  const openSignup = () => setAuthDialog({ open: true, tab: 1 });

  const myPosts = user
    ? posts.filter((p) => p.author?.userId === user.id || p.author?.username === user.username)
    : [];

  const visiblePosts = feedFilter === 'mine' && user ? myPosts : posts;

  const totalLikesReceived = myPosts.reduce((sum, p) => sum + (p.likesCount ?? p.likes?.length ?? 0), 0);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Top App Bar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: '#FFFFFF',
          color: 'text.primary',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <Toolbar sx={{ maxWidth: 680, width: '100%', mx: 'auto', justifyContent: 'space-between' }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            onClick={() => setNavTab(0)}
            sx={{ cursor: 'pointer' }}
          >
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2.5,
                bgcolor: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <ForumRoundedIcon fontSize="small" />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
                TaskPlanet Social
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
                Community Feed
              </Typography>
            </Box>
          </Stack>

          {user ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip
                avatar={<Avatar sx={{ bgcolor: 'primary.main', color: '#fff' }}>{user.username[0].toUpperCase()}</Avatar>}
                label={`@${user.username}`}
                variant="outlined"
                onClick={() => setNavTab(2)}
                sx={{ fontWeight: 600 }}
              />
              <Button
                size="small"
                color="inherit"
                onClick={handleLogout}
                startIcon={<LogoutIcon fontSize="small" />}
                sx={{ color: 'text.secondary' }}
              >
                Logout
              </Button>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="outlined" onClick={openLogin}>
                Login
              </Button>
              <Button size="small" variant="contained" onClick={openSignup}>
                Sign Up
              </Button>
            </Stack>
          )}
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <main className="app-main">
        <Container maxWidth="sm">
          {navTab === 0 && (
            <>
              <CreatePostCard
                user={user}
                onPostCreated={handlePostCreated}
                onRequireAuth={openLogin}
              />

              {/* Feed Filter Bar */}
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Stack direction="row" spacing={1}>
                  <Chip
                    label={`All Posts (${posts.length})`}
                    color={feedFilter === 'all' ? 'primary' : 'default'}
                    variant={feedFilter === 'all' ? 'filled' : 'outlined'}
                    onClick={() => setFeedFilter('all')}
                    sx={{ fontWeight: 600 }}
                  />
                  {user && (
                    <Chip
                      label={`My Posts (${myPosts.length})`}
                      color={feedFilter === 'mine' ? 'primary' : 'default'}
                      variant={feedFilter === 'mine' ? 'filled' : 'outlined'}
                      onClick={() => setFeedFilter('mine')}
                      sx={{ fontWeight: 600 }}
                    />
                  )}
                </Stack>

                <Button
                  size="small"
                  startIcon={<RefreshIcon />}
                  onClick={fetchPosts}
                  disabled={loadingPosts}
                  sx={{ color: 'text.secondary' }}
                >
                  Refresh
                </Button>
              </Stack>

              {feedError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {feedError}
                </Alert>
              )}

              {loadingPosts ? (
                <Stack alignItems="center" sx={{ py: 6 }}>
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                    Loading community feed...
                  </Typography>
                </Stack>
              ) : visiblePosts.length === 0 ? (
                <Card>
                  <CardContent sx={{ textAlign: 'center', py: 5 }}>
                    <Typography variant="subtitle1" fontWeight={600}>
                      No posts yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {feedFilter === 'mine'
                        ? 'You have not created any posts yet.'
                        : 'Be the first one to share something with the community!'}
                    </Typography>
                  </CardContent>
                </Card>
              ) : (
                visiblePosts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    currentUser={user}
                    onPostUpdated={handlePostUpdated}
                    onPostDeleted={handlePostDeleted}
                    onRequireAuth={openLogin}
                  />
                ))
              )}
            </>
          )}

          {navTab === 1 && (
            <Box>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
                Create a New Post
              </Typography>
              <CreatePostCard
                user={user}
                onPostCreated={handlePostCreated}
                onRequireAuth={openLogin}
              />
            </Box>
          )}

          {navTab === 2 && (
            <Box>
              {user ? (
                <>
                  <Card sx={{ mb: 2.5 }}>
                    <CardContent sx={{ p: 3 }}>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Avatar
                          sx={{
                            width: 60,
                            height: 60,
                            bgcolor: 'primary.main',
                            fontSize: 24,
                            fontWeight: 700,
                          }}
                        >
                          {user.username[0].toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight={700}>
                            @{user.username}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {user.email}
                          </Typography>
                        </Box>
                      </Stack>

                      <Divider sx={{ my: 2 }} />

                      <Stack direction="row" spacing={4}>
                        <Box>
                          <Typography variant="h6" fontWeight={700}>
                            {myPosts.length}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Posts
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="h6" fontWeight={700}>
                            {totalLikesReceived}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Likes Received
                          </Typography>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>

                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                    Your Posts
                  </Typography>
                  {myPosts.length === 0 ? (
                    <Card>
                      <CardContent sx={{ textAlign: 'center', py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          You haven&apos;t posted anything yet.
                        </Typography>
                        <Button variant="contained" sx={{ mt: 2 }} onClick={() => setNavTab(1)}>
                          Create First Post
                        </Button>
                      </CardContent>
                    </Card>
                  ) : (
                    myPosts.map((post) => (
                      <PostCard
                        key={post._id}
                        post={post}
                        currentUser={user}
                        onPostUpdated={handlePostUpdated}
                        onPostDeleted={handlePostDeleted}
                        onRequireAuth={openLogin}
                      />
                    ))
                  )}
                </>
              ) : (
                <Card>
                  <CardContent sx={{ textAlign: 'center', py: 5 }}>
                    <Typography variant="h6" fontWeight={700}>
                      Join TaskPlanet Social
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2.5 }}>
                      Sign up or log in to create posts, like, and comment on the community feed.
                    </Typography>
                    <Stack direction="row" spacing={1.5} justifyContent="center">
                      <Button variant="outlined" onClick={openLogin}>
                        Login
                      </Button>
                      <Button variant="contained" onClick={openSignup}>
                        Sign Up
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              )}
            </Box>
          )}
        </Container>
      </main>

      {/* Bottom Navigation (TaskPlanet-inspired) */}
      <Paper
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          borderTop: '1px solid #E2E8F0',
          zIndex: 1100,
        }}
        elevation={3}
      >
        <BottomNavigation
          showLabels
          value={navTab}
          onChange={(_, newValue) => setNavTab(newValue)}
          sx={{ maxWidth: 680, mx: 'auto' }}
        >
          <BottomNavigationAction label="Social" icon={<HomeRoundedIcon />} />
          <BottomNavigationAction label="Create" icon={<AddCircleOutlineRoundedIcon />} />
          <BottomNavigationAction label="Profile" icon={<PersonOutlineRoundedIcon />} />
        </BottomNavigation>
      </Paper>

      {/* Login / Signup Dialog */}
      <AuthDialog
        open={authDialog.open}
        initialTab={authDialog.tab}
        onClose={() => setAuthDialog((prev) => ({ ...prev, open: false }))}
        onAuthSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          showNotice(`Welcome, @${loggedInUser.username}!`);
        }}
      />

      {/* Feedback Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        message={snackbar.message}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      />
    </Box>
  );
}
