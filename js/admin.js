const API_BASE_URL = '/api';

const checkAuth = () => {
  const user = localStorage.getItem('user');
  if (!user) window.location.href = 'login.html';
  const parsed = JSON.parse(user);
  if (parsed.role !== 'admin') window.location.href = 'index.html';
  return parsed;
};
checkAuth();

document.getElementById('logoutBtn')?.addEventListener('click', async () => {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, { method: 'POST' });
  } catch (err) {} 
  finally {
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
});

// Dynamic Fields Logic
const createIngredientRow = () => {
  const div = document.createElement('div');
  div.className = 'dynamic-row';
  div.innerHTML = `
    <input type="text" class="form-control ingredient-input" placeholder="e.g., 1 tsp salt" required>
    <button type="button" class="remove-btn">✕</button>
  `;
  div.querySelector('.remove-btn').addEventListener('click', () => div.remove());
  return div;
};

const createStepRow = () => {
  const div = document.createElement('div');
  div.className = 'dynamic-row';
  div.innerHTML = `
    <textarea class="form-control step-input" rows="2" placeholder="Next step..." required></textarea>
    <button type="button" class="remove-btn">✕</button>
  `;
  div.querySelector('.remove-btn').addEventListener('click', () => div.remove());
  return div;
};

document.getElementById('addIngredientBtn').addEventListener('click', () => {
  document.getElementById('ingredientsList').appendChild(createIngredientRow());
});

document.getElementById('addStepBtn').addEventListener('click', () => {
  document.getElementById('stepsList').appendChild(createStepRow());
});

// Initial remove buttons setup
document.querySelectorAll('.remove-btn').forEach(btn => {
  btn.addEventListener('click', (e) => e.target.parentElement.remove());
});

// Form Submission
document.getElementById('recipeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const title = document.getElementById('title').value;
  const cuisine = document.getElementById('cuisine').value;
  const description = document.getElementById('description').value;
  const prepTime = document.getElementById('prepTime').value;
  const cookingTime = document.getElementById('cookingTime').value;
  const difficulty = document.getElementById('difficulty').value;
  const imageUrl = document.getElementById('imageUrl').value;
  
  const ingredients = Array.from(document.querySelectorAll('.ingredient-input')).map(inp => inp.value.trim()).filter(v => v);
  const steps = Array.from(document.querySelectorAll('.step-input')).map(inp => inp.value.trim()).filter(v => v);
  const dietary = Array.from(document.querySelectorAll('.diet-tag:checked')).map(inp => inp.value);
  
  const payload = {
    title,
    cuisine,
    description,
    prepTime: parseInt(prepTime) || 0,
    cookingTime: parseInt(cookingTime) || 0,
    difficulty,
    ingredients,
    steps,
    dietary,
    images: imageUrl ? [imageUrl] : []
  };

  const btn = document.getElementById('submitRecipeBtn');
  btn.disabled = true;
  btn.textContent = 'Publishing...';

  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/recipes/`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (res.ok) {
      alert('Recipe published successfully!');
      window.location.href = `recipe.html?id=${data.id}`;
    } else {
      alert(data.message || 'Failed to publish recipe');
    }
  } catch (err) {
    console.error(err);
    alert('An error occurred');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publish Recipe';
  }
});
