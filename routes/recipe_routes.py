from flask import Blueprint, request, jsonify
from models.db import db
from middleware.auth import token_required
from bson.objectid import ObjectId
import datetime
import math

recipe_bp = Blueprint('recipes', __name__)

@recipe_bp.route('/', methods=['POST'])
@token_required
def create_recipe(current_user):
    data = request.get_json()
    if not data or not data.get('title') or not data.get('ingredients') or not data.get('steps'):
        return jsonify({'message': 'Title, ingredients, and steps are required.'}), 400

    new_recipe = {
        'title': data['title'].strip(),
        'description': data.get('description', '').strip(),
        'ingredients': data['ingredients'], # list
        'steps': data['steps'], # list
        'cuisine': data.get('cuisine', '').strip(),
        'difficulty': data.get('difficulty', 'Medium'),
        'cookingTime': int(data.get('cookingTime', 0)),
        'prepTime': int(data.get('prepTime', 0)),
        'dietary': data.get('dietary', []), 
        'author_id': current_user['_id'],
        'author_username': current_user['username'],
        'ratings': [],
        'averageRating': 0,
        'createdAt': datetime.datetime.utcnow(),
        'images': data.get('images', []) # list of URLs or paths
    }

    result = db.recipes.insert_one(new_recipe)
    return jsonify({'message': 'Recipe created successfully', 'id': str(result.inserted_id)}), 201

@recipe_bp.route('/', methods=['GET'])
def get_recipes():
    query = {}
    
    # 1. Search Logic (Using Regex instead of $text for mongomock)
    search_term = request.args.get('q')
    if search_term:
        query['$or'] = [
            {'title': {'$regex': search_term, '$options': 'i'}},
            {'ingredients': {'$regex': search_term, '$options': 'i'}},
            {'cuisine': {'$regex': search_term, '$options': 'i'}}
        ]
        
    # 2. Filter Logic
    difficulty = request.args.get('difficulty')
    if difficulty:
        query['difficulty'] = difficulty

    dietary = request.args.get('dietary')
    if dietary:
        # e.g., ?dietary=Vegan,Gluten-Free
        diet_list = [d.strip() for d in dietary.split(',')]
        query['dietary'] = {'$all': diet_list}

    max_time = request.args.get('maxTime')
    if max_time:
        query['cookingTime'] = {'$lte': int(max_time)}

    cuisine = request.args.get('cuisine')
    if cuisine:
        query['cuisine'] = cuisine

    # 3. Sorting Logic
    sort_by = request.args.get('sortBy', 'newest')
    sort_criteria = [('createdAt', -1)]
    
    if search_term and sort_by == 'relevance':
        sort_criteria = [('createdAt', -1)] # Fallback
    elif sort_by == 'rating':
        sort_criteria = [('averageRating', -1)]
    elif sort_by == 'time_low':
        sort_criteria = [('cookingTime', 1)]
    elif sort_by == 'time_high':
        sort_criteria = [('cookingTime', -1)]

    # 4. Pagination
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 12))
    skip = (page - 1) * limit

    # Execute
    cursor = db.recipes.find(query)
    cursor = cursor.sort(sort_criteria).skip(skip).limit(limit)
    
    recipes = []
    for r in cursor:
        r['_id'] = str(r['_id'])
        r['author_id'] = str(r['author_id'])
        recipes.append(r)

    total = db.recipes.count_documents(query)

    return jsonify({
        'recipes': recipes,
        'page': page,
        'pages': math.ceil(total / limit),
        'total': total
    }), 200

@recipe_bp.route('/<recipe_id>', methods=['GET'])
def get_recipe(recipe_id):
    try:
        recipe = db.recipes.find_one({'_id': ObjectId(recipe_id)})
        if not recipe:
            return jsonify({'message': 'Recipe not found'}), 404
            
        recipe['_id'] = str(recipe['_id'])
        recipe['author_id'] = str(recipe['author_id'])
        return jsonify({'recipe': recipe}), 200
    except Exception:
        return jsonify({'message': 'Invalid recipe ID'}), 400
