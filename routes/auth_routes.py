from flask import Blueprint, request, jsonify, make_response
from werkzeug.security import generate_password_hash, check_password_hash
import jwt
import datetime
from models.db import db
from config import Config
from middleware.auth import token_required
import re

auth_bp = Blueprint('auth', __name__)

def is_valid_password(password):
    """Ensure password has min 8 chars, 1 uppercase, 1 number."""
    if len(password) < 8:
        return False
    if not re.search(r"[A-Z]", password):
        return False
    if not re.search(r"\d", password):
        return False
    return True

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data or not data.get('username') or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing required fields'}), 400

    username = data['username'].strip()
    email = data['email'].strip().lower()
    password = data['password']

    if not is_valid_password(password):
        return jsonify({'message': 'Password must be at least 8 characters long, contain 1 uppercase letter and 1 number.'}), 400

    if db.users.find_one({'email': email}):
        return jsonify({'message': 'Email already exists.'}), 409
    
    if db.users.find_one({'username': username}):
        return jsonify({'message': 'Username already exists.'}), 409

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    
    role = data.get('role', 'customer')
    if role not in ['customer', 'chef', 'admin']:
        role = 'customer'

    new_user = {
        'username': username,
        'email': email,
        'password': hashed_password,
        'role': role,
        'isVerified': True,
        'createdAt': datetime.datetime.utcnow()
    }
    
    try:
        result = db.users.insert_one(new_user)
        user_id = str(result.inserted_id)
    except Exception as e:
        return jsonify({'message': f'Database error: {str(e)}'}), 500
    
    # Create token for immediate login after registration
    try:
        token = jwt.encode({
            'user_id': user_id,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=30)
        }, Config.SECRET_KEY, algorithm="HS256")
    except Exception as e:
        return jsonify({'message': f'Token error: {str(e)}'}), 500

    return jsonify({
        'message': 'Account created successfully! Welcome to Cloud Kitchen.',
        'token': token,
        'user': {
            'id': user_id,
            'username': username,
            'email': email,
            'role': role
        }
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('email_or_username') or not data.get('password'):
        return jsonify({'message': 'Missing required fields'}), 400

    email_or_username = data['email_or_username'].strip()
    password = data['password']
    remember_me = data.get('rememberMe', False)

    user = db.users.find_one({
        '$or': [
            {'email': email_or_username.lower()},
            {'username': email_or_username}
        ]
    })

    if not user or not check_password_hash(user['password'], password):
        return jsonify({'message': 'Invalid credentials.'}), 401

    # Expiry 30 days if remember_me, else 1 day
    expires_in = datetime.timedelta(days=30) if remember_me else datetime.timedelta(days=1)
    
    token = jwt.encode({
        'user_id': str(user['_id']),
        'exp': datetime.datetime.utcnow() + expires_in
    }, Config.SECRET_KEY, algorithm="HS256")

    response = make_response(jsonify({
        'message': 'Login successful.',
        'token': token,
        'user': {
            'id': str(user['_id']),
            'username': user['username'],
            'email': user['email'],
            'role': user.get('role', 'customer')
        }
    }))
    
    # Set HTTP-only cookie
    response.set_cookie(
        'token', 
        token, 
        httponly=True, 
        secure=False, # Set True for HTTPS in prod
        samesite='Lax',
        max_age=int(expires_in.total_seconds())
    )

    return response, 200

@auth_bp.route('/logout', methods=['POST'])
def logout():
    response = make_response(jsonify({'message': 'Logout successful.'}))
    response.set_cookie('token', '', expires=0)
    return response, 200

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_me(current_user):
    user_data = {
        'id': str(current_user['_id']),
        'username': current_user.get('username'),
        'email': current_user.get('email'),
        'role': current_user.get('role', 'customer'),
        'bio': current_user.get('bio', ''),
        'location': current_user.get('location', ''),
        'profile_picture': current_user.get('profile_picture', ''),
        'isVerified': current_user.get('isVerified', False)
    }
    return jsonify({'user': user_data}), 200
