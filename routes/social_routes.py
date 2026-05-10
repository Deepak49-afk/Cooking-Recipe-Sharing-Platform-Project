from flask import Blueprint, request, jsonify
from models.db import db
from middleware.auth import token_required
from bson.objectid import ObjectId
import datetime

social_bp = Blueprint('social', __name__)

# Likes
@social_bp.route('/like', methods=['POST'])
@token_required
def like_recipe(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    if not recipe_id: return jsonify({'message': 'recipe_id required'}), 400
    
    like_doc = {
        'user_id': str(current_user['_id']),
        'recipe_id': recipe_id,
        'createdAt': datetime.datetime.utcnow()
    }
    
    try:
        db.likes.insert_one(like_doc)
        return jsonify({'message': 'Recipe liked'}), 201
    except Exception:
        return jsonify({'message': 'Already liked'}), 400

@social_bp.route('/unlike', methods=['POST'])
@token_required
def unlike_recipe(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    db.likes.delete_one({'user_id': str(current_user['_id']), 'recipe_id': recipe_id})
    return jsonify({'message': 'Recipe unliked'}), 200

# Favorites
@social_bp.route('/favorite', methods=['POST'])
@token_required
def favorite_recipe(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    fav_doc = {
        'user_id': str(current_user['_id']),
        'recipe_id': recipe_id,
        'createdAt': datetime.datetime.utcnow()
    }
    try:
        db.favorites.insert_one(fav_doc)
        return jsonify({'message': 'Recipe added to favorites'}), 201
    except Exception:
        return jsonify({'message': 'Already in favorites'}), 400

@social_bp.route('/unfavorite', methods=['POST'])
@token_required
def unfavorite_recipe(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    db.favorites.delete_one({'user_id': str(current_user['_id']), 'recipe_id': recipe_id})
    return jsonify({'message': 'Recipe removed from favorites'}), 200

@social_bp.route('/favorites', methods=['GET'])
@token_required
def get_favorites(current_user):
    favs = db.favorites.find({'user_id': str(current_user['_id'])})
    recipe_ids = []
    for f in favs:
        try:
            recipe_ids.append(ObjectId(f['recipe_id']))
        except:
            pass
            
    recipes = list(db.recipes.find({'_id': {'$in': recipe_ids}}))
    for r in recipes:
        r['_id'] = str(r['_id'])
        r['author_id'] = str(r['author_id'])
        
    return jsonify({'favorites': recipes}), 200

# Comments
@social_bp.route('/comments/<recipe_id>', methods=['GET'])
def get_comments(recipe_id):
    comments = list(db.comments.find({'recipe_id': recipe_id}).sort('createdAt', -1))
    for c in comments:
        c['_id'] = str(c['_id'])
    return jsonify({'comments': comments}), 200

@social_bp.route('/comments', methods=['POST'])
@token_required
def add_comment(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    text = data.get('text')
    if not recipe_id or not text: return jsonify({'message': 'Missing fields'}), 400
    
    comment = {
        'recipe_id': recipe_id,
        'user_id': str(current_user['_id']),
        'username': current_user['username'],
        'text': text.strip(),
        'createdAt': datetime.datetime.utcnow()
    }
    result = db.comments.insert_one(comment)
    comment['_id'] = str(result.inserted_id)
    
    return jsonify({'message': 'Comment added', 'comment': comment}), 201

# Follows
@social_bp.route('/follow', methods=['POST'])
@token_required
def follow_user(current_user):
    data = request.get_json()
    following_id = data.get('following_id')
    if following_id == str(current_user['_id']):
        return jsonify({'message': 'Cannot follow yourself'}), 400
        
    follow_doc = {
        'follower_id': str(current_user['_id']),
        'following_id': following_id,
        'createdAt': datetime.datetime.utcnow()
    }
    try:
        db.followers.insert_one(follow_doc)
        return jsonify({'message': 'Followed successfully'}), 201
    except Exception:
        return jsonify({'message': 'Already following'}), 400

@social_bp.route('/unfollow', methods=['POST'])
@token_required
def unfollow_user(current_user):
    data = request.get_json()
    following_id = data.get('following_id')
    db.followers.delete_one({'follower_id': str(current_user['_id']), 'following_id': following_id})
    return jsonify({'message': 'Unfollowed successfully'}), 200
