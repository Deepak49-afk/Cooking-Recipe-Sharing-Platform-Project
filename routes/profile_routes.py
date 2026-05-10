import os
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from models.db import db
from middleware.auth import token_required
from config import Config
from bson.objectid import ObjectId

profile_bp = Blueprint('profile', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@profile_bp.route('/', methods=['PUT'])
@token_required
def update_profile(current_user):
    # Support both multipart form data and JSON
    data = request.form.to_dict() if request.form else request.get_json()
    if not data and 'profile_picture' not in request.files:
        return jsonify({'message': 'No data provided'}), 400

    updates = {}
    
    if data:
        if 'bio' in data:
            updates['bio'] = data['bio'].strip()
        if 'location' in data:
            updates['location'] = data['location'].strip()
        if 'dietaryPreferences' in data:
            prefs = data['dietaryPreferences']
            if isinstance(prefs, str):
                prefs = [p.strip() for p in prefs.split(',')]
            updates['dietaryPreferences'] = prefs
        if 'favoriteCuisines' in data:
            cuisines = data['favoriteCuisines']
            if isinstance(cuisines, str):
                cuisines = [c.strip() for c in cuisines.split(',')]
            updates['favoriteCuisines'] = cuisines

    # Handle profile picture upload
    if 'profile_picture' in request.files:
        file = request.files['profile_picture']
        if file and allowed_file(file.filename):
            filename = secure_filename(f"{current_user['_id']}_{file.filename}")
            filepath = os.path.join(Config.UPLOAD_FOLDER, filename)
            file.save(filepath)
            updates['profile_picture'] = f"/uploads/{filename}"
        else:
            return jsonify({'message': 'Invalid file format. Allowed: png, jpg, jpeg, webp'}), 400

    if updates:
        db.users.update_one({'_id': current_user['_id']}, {'$set': updates})

    return jsonify({'message': 'Profile updated successfully', 'updates': updates}), 200

@profile_bp.route('/<username>', methods=['GET'])
def get_user_profile(username):
    user = db.users.find_one({'username': username}, {'password': 0})
    if not user:
        return jsonify({'message': 'User not found'}), 404
        
    user['_id'] = str(user['_id'])
    return jsonify({'user': user}), 200
