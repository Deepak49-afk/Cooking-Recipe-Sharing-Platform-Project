const API_BASE_URL = '/api';

// Utility for formatting time
const formatTime = (minutes) => {
  if (minutes < 60) return `${minutes} mins`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
};

// Check Auth
const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) {
    window.location.href = 'login.html';
  }
  return JSON.parse(user);
};

const user = checkAuth();

// Logout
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

// Fetch Recipes
const fetchRecipes = async () => {
  const searchInput = document.getElementById('searchInput')?.value || '';
  const sortSelect = document.getElementById('sortSelect')?.value || 'newest';
  
  // Collect filters
  const diffFilters = Array.from(document.querySelectorAll('.filter-diff:checked')).map(cb => cb.value);
  const dietFilters = Array.from(document.querySelectorAll('.filter-diet:checked')).map(cb => cb.value);

  let queryParams = new URLSearchParams();
  if (searchInput) queryParams.append('q', searchInput);
  if (sortSelect) queryParams.append('sortBy', sortSelect);
  if (diffFilters.length) queryParams.append('difficulty', diffFilters[0]); // simple handling for first
  if (dietFilters.length) queryParams.append('dietary', dietFilters.join(','));

  const loading = document.getElementById('loadingIndicator');
  const grid = document.getElementById('recipeGrid');
  
  if(loading) loading.style.display = 'block';
  if(grid) grid.innerHTML = '';

  try {
    const response = await fetch(`${API_BASE_URL}/recipes?${queryParams.toString()}`);
    const data = await response.json();
    
    if (response.ok && data.recipes) {
      renderRecipes(data.recipes);
    }
  } catch (error) {
    console.error('Error fetching recipes:', error);
  } finally {
    if(loading) loading.style.display = 'none';
  }
};

const renderRecipes = (recipes) => {
  const grid = document.getElementById('recipeGrid');
  if (!grid) return;

  if (recipes.length === 0) {
    grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No recipes found.</p>';
    return;
  }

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

// Event Listeners
document.getElementById('searchBtn')?.addEventListener('click', fetchRecipes);
document.getElementById('applyFiltersBtn')?.addEventListener('click', fetchRecipes);
document.getElementById('sortSelect')?.addEventListener('change', fetchRecipes);
document.getElementById('searchInput')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') fetchRecipes();
});

// Init
if (document.getElementById('recipeGrid')) {
  fetchRecipes();
}
