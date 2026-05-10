const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) window.location.href = 'login.html';
  return JSON.parse(user);
};
checkAuth();

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) { console.error(err); } 
  finally {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
});

const formatTime = (minutes) => {
  if (minutes < 60) return `${minutes} mins`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

const fetchFavorites = async () => {
  const loading = document.getElementById('loadingIndicator');
  const grid = document.getElementById('favoritesGrid');
  
  if(loading) loading.style.display = 'block';
  
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/social/favorites`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    
    if (response.ok && data.favorites) {
      if (data.favorites.length === 0) {
        grid.innerHTML = '<p style="color: var(--text-muted);">You have no favorite recipes yet.</p>';
      } else {
        renderRecipes(data.favorites, grid);
      }
    }
  } catch (error) {
    console.error('Error fetching favorites:', error);
  } finally {
    if(loading) loading.style.display = 'none';
  }
};

const renderRecipes = (recipes, grid) => {
  grid.innerHTML = '';
  recipes.forEach(recipe => {
    const card = document.createElement('a');
    card.href = `recipe.html?id=${recipe._id}`;
    card.className = 'recipe-card glass';
    card.style.textDecoration = 'none';
    card.style.color = 'inherit';
    card.style.display = 'block';
    
    const imageUrl = recipe.images && recipe.images.length > 0 ? recipe.images[0] : 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=400';
    const tagsHtml = (recipe.dietary || []).slice(0,2).map(tag => `<span class="tag">${tag}</span>`).join('');

    card.innerHTML = `
      <img src="${imageUrl}" alt="${recipe.title}" class="recipe-img">
      <div class="recipe-body">
        <h3 class="recipe-title">${recipe.title}</h3>
        <div class="recipe-meta">
          <span>⏱ ${formatTime(recipe.cookingTime + recipe.prepTime)}</span>
          <span>⭐ ${recipe.averageRating > 0 ? recipe.averageRating.toFixed(1) : 'New'}</span>
        </div>
        <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1rem;">By ${recipe.author_username}</p>
        <div class="recipe-tags">
          ${tagsHtml}
        </div>
      </div>
    `;
    
    grid.appendChild(card);
  });
};

fetchFavorites();
