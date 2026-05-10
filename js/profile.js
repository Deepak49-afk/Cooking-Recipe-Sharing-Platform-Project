const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) {
    window.location.href = 'login.html';
  }
  return JSON.parse(user);
};

const user = checkAuth();

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) {
    console.error(err);
  } finally {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
});

const loadProfile = async () => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    
    if (response.ok && data.user) {
      document.getElementById('profileUsername').textContent = data.user.username;
      document.getElementById('profileBio').textContent = data.user.bio || 'No bio yet.';
      document.getElementById('profileLocation').textContent = data.user.location || '';
      
      const defaultAvatar = 'https://ui-avatars.com/api/?name=' + data.user.username + '&background=f43f5e&color=fff';
      document.getElementById('profileImage').src = data.user.profile_picture ? `${data.user.profile_picture}` : defaultAvatar;

      // Populate form
      document.getElementById('bio').value = data.user.bio || '';
      document.getElementById('location').value = data.user.location || '';
    }
  } catch (error) {
    console.error('Error loading profile:', error);
  }
};

document.getElementById('profileForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const bio = document.getElementById('bio').value;
  const location = document.getElementById('location').value;
  const profilePic = document.getElementById('profilePic').files[0];
  const btn = document.getElementById('saveProfileBtn');

  const formData = new FormData();
  formData.append('bio', bio);
  formData.append('location', location);
  if (profilePic) {
    formData.append('profile_picture', profilePic);
  }

  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/profile`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });

    const data = await response.json();
    if (response.ok) {
      alert('Profile updated successfully!');
      loadProfile();
    } else {
      alert(data.message || 'Error updating profile');
    }
  } catch (error) {
    console.error('Update error:', error);
    alert('Failed to update profile');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Changes';
  }
});

// Init
loadProfile();
