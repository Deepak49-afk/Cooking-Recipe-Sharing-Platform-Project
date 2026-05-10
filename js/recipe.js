const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) window.location.href = 'login.html';
  return JSON.parse(user);
};
const user = checkAuth();

const urlParams = new URLSearchParams(window.location.search);
const recipeId = urlParams.get('id');

if (!recipeId) {
  window.location.href = 'index.html';
}

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) {} 
  finally {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
});

const loadRecipe = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}`);
    const data = await response.json();
    if (response.ok && data.recipe) {
      renderRecipe(data.recipe);
      loadComments();
    } else {
      document.getElementById('recipeContainer').innerHTML = '<h2>Recipe not found.</h2>';
    }
  } catch (error) {
    console.error('Error fetching recipe:', error);
  }
};

const renderRecipe = (recipe) => {
  const container = document.getElementById('recipeContainer');
  const imageUrl = recipe.images && recipe.images.length > 0 ? recipe.images[0] : 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=800';
  
  let ingredientsHtml = (recipe.ingredients || []).map(ing => `<li>${ing}</li>`).join('');
  let stepsHtml = (recipe.steps || []).map(step => `<li>${step}</li>`).join('');

  container.innerHTML = `
    <div class="recipe-detail-header">
      <h1 style="margin-bottom: 0.5rem; font-size: 2.5rem;">${recipe.title}</h1>
      <p style="color: var(--text-muted); font-size: 1.1rem;">By ${recipe.author_username}</p>
    </div>
    
    <img src="${imageUrl}" alt="${recipe.title}" class="recipe-detail-img">
    
    <div class="recipe-detail-meta">
      <div>Prep Time <span>${recipe.prepTime} mins</span></div>
      <div>Cook Time <span>${recipe.cookingTime} mins</span></div>
      <div>Difficulty <span>${recipe.difficulty}</span></div>
      <div>Cuisine <span>${recipe.cuisine || 'Global'}</span></div>
    </div>
    
    <div class="recipe-actions">
      <button id="likeBtn" class="btn btn-icon">❤️ Like</button>
      <button id="favBtn" class="btn btn-icon">⭐ Save</button>
      <button id="shareBtn" class="btn btn-icon">🔗 Share</button>
      ${user.role === 'customer' || !user.role ? `<button id="orderBtn" class="btn" style="background: #f59e0b; color: white; margin-left: auto;">🍳 Order Now</button>` : ''}
    </div>
    
    <p style="font-size: 1.1rem; line-height: 1.8; margin-bottom: 2rem;">${recipe.description || ''}</p>
    
    <h2 class="section-title">Ingredients</h2>
    <ul class="ingredients-list">
      ${ingredientsHtml}
    </ul>
    
    <h2 class="section-title">Instructions</h2>
    <ol class="steps-list">
      ${stepsHtml}
    </ol>
    
    <h2 class="section-title">Comments</h2>
    <div class="comment-box">
      <textarea id="commentText" class="form-control" rows="3" placeholder="Leave a comment..."></textarea>
      <button id="submitComment" class="btn" style="margin-top: 1rem;">Post Comment</button>
    </div>
    <div id="commentsList"></div>
  `;

  document.getElementById('likeBtn').addEventListener('click', toggleLike);
  document.getElementById('favBtn').addEventListener('click', toggleFavorite);
  document.getElementById('shareBtn').addEventListener('click', shareRecipe);
  document.getElementById('submitComment').addEventListener('click', postComment);
  
  if (document.getElementById('orderBtn')) {
    document.getElementById('orderBtn').addEventListener('click', placeOrder);
  }
};

// Social Actions
const toggleLike = async (e) => {
  const btn = e.target;
  const isLiked = btn.classList.contains('active');
  const endpoint = isLiked ? '/social/unlike' : '/social/like';
  
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ recipe_id: recipeId })
    });
    if (res.ok) {
      btn.classList.toggle('active');
      btn.innerHTML = btn.classList.contains('active') ? '❤️ Liked' : '❤️ Like';
    }
  } catch (err) { console.error(err); }
};

const toggleFavorite = async (e) => {
  const btn = e.target;
  const isFav = btn.classList.contains('active');
  const endpoint = isFav ? '/social/unfavorite' : '/social/favorite';
  
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ recipe_id: recipeId })
    });
    if (res.ok) {
      btn.classList.toggle('active');
      btn.innerHTML = btn.classList.contains('active') ? '⭐ Saved' : '⭐ Save';
    }
  } catch (err) { console.error(err); }
};

const shareRecipe = () => {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({
      title: 'Cooing Recipe',
      url: url
    }).catch(console.error);
  } else {
    navigator.clipboard.writeText(url);
    alert('Link copied to clipboard!');
  }
};

const placeOrder = async (e) => {
  const btn = e.target;
  btn.disabled = true;
  btn.textContent = 'Ordering...';
  
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/orders/`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ recipe_id: recipeId })
    });
    const data = await res.json();
    if (res.ok) {
      if (window.socket) {
        window.socket.emit('place_order', data.order);
      }
      alert('Order placed successfully! The chef has been notified.');
      btn.textContent = 'Order Placed ✓';
      btn.style.background = 'var(--success)';
    } else {
      alert(data.message || 'Failed to place order');
      btn.disabled = false;
      btn.textContent = '🍳 Order Now';
    }
  } catch (err) { 
    console.error(err); 
    btn.disabled = false;
    btn.textContent = '🍳 Order Now';
  }
};

// Comments
const loadComments = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/social/comments/${recipeId}`);
    const data = await response.json();
    if (response.ok) {
      const list = document.getElementById('commentsList');
      list.innerHTML = data.comments.map(c => `
        <div class="comment">
          <div class="comment-header">
            <span class="comment-author">${c.username}</span>
            <span style="color: var(--text-muted);">${new Date(c.createdAt).toLocaleDateString()}</span>
          </div>
          <div class="comment-text">${c.text}</div>
        </div>
      `).join('');
    }
  } catch (err) { console.error(err); }
};

const postComment = async () => {
  const textInput = document.getElementById('commentText');
  const text = textInput.value;
  if (!text.trim()) return;

  const btn = document.getElementById('submitComment');
  btn.disabled = true;

  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/social/comments`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ recipe_id: recipeId, text })
    });
    if (res.ok) {
      textInput.value = '';
      loadComments();
    }
  } catch (err) { console.error(err); }
  finally { btn.disabled = false; }
};

loadRecipe();

// WebSocket integration
window.socket = io();
window.socket.on('connect', () => {
  window.socket.emit('join', { user_id: user.id, role: user.role });
});
