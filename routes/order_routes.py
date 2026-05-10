from flask import Blueprint, request, jsonify
from models.db import db
from middleware.auth import token_required
from bson.objectid import ObjectId
import datetime

order_bp = Blueprint('orders', __name__)

# Lazy import to avoid circular imports
def get_socketio():
    from app import socketio
    return socketio

@order_bp.route('/', methods=['POST'])
@token_required
def create_order(current_user):
    data = request.get_json()
    recipe_id = data.get('recipe_id')
    
    if not recipe_id:
        return jsonify({'message': 'Recipe ID required'}), 400
        
    recipe = db.recipes.find_one({'_id': ObjectId(recipe_id)})
    if not recipe:
        return jsonify({'message': 'Recipe not found'}), 404
        
    new_order = {
        'recipe_id': recipe_id,
        'recipe_title': recipe.get('title'),
        'customer_id': str(current_user['_id']),
        'customer_username': current_user.get('username'),
        'status': 'Pending',
        'createdAt': datetime.datetime.utcnow()
    }
    
    result = db.orders.insert_one(new_order)
    new_order['_id'] = str(result.inserted_id)
    new_order['createdAt'] = new_order['createdAt'].isoformat()

    # Emit real-time notification to chef and admin rooms
    try:
        sio = get_socketio()
        sio.emit('new_order', new_order, room='chef')
        sio.emit('new_order', new_order, room='admin')
    except Exception as e:
        print(f'Socket emit error: {e}')
    
    return jsonify({'message': 'Order placed successfully', 'order': new_order}), 201

@order_bp.route('/', methods=['GET'])
@token_required
def get_orders(current_user):
    role = current_user.get('role', 'customer')
    query = {}
    
    if role == 'customer':
        query = {'customer_id': str(current_user['_id'])}
    elif role == 'chef':
        query = {'status': {'$in': ['Pending', 'Cooking']}}
    elif role == 'admin':
        # Admin sees all orders
        query = {}
        
    orders = list(db.orders.find(query).sort('createdAt', -1))
    for o in orders:
        o['_id'] = str(o['_id'])
        o['recipe_id'] = str(o['recipe_id'])
        
    return jsonify({'orders': orders}), 200

@order_bp.route('/<order_id>/status', methods=['PUT'])
@token_required
def update_order_status(current_user, order_id):
    if current_user.get('role') not in ['chef', 'admin']:
        return jsonify({'message': 'Unauthorized'}), 403
        
    data = request.get_json()
    status = data.get('status')
    if status not in ['Pending', 'Cooking', 'Completed']:
        return jsonify({'message': 'Invalid status'}), 400
        
    db.orders.update_one({'_id': ObjectId(order_id)}, {'$set': {'status': status, 'updatedAt': datetime.datetime.utcnow()}})
    
    order = db.orders.find_one({'_id': ObjectId(order_id)})
    order['_id'] = str(order['_id'])
    if 'createdAt' in order:
        order['createdAt'] = order['createdAt'].isoformat()
    if 'updatedAt' in order:
        order['updatedAt'] = order['updatedAt'].isoformat()

    # Emit real-time status update to admin
    try:
        sio = get_socketio()
        sio.emit('order_status_update', order, room='admin')
        # Notify customer when order is completed
        if status == 'Completed':
            sio.emit('notification', {
                'message': f'Your order "{order["recipe_title"]}" is completed! It will be delivered in a few minutes.',
                'type': 'order_complete'
            }, room=order['customer_id'])
    except Exception as e:
        print(f'Socket emit error: {e}')
    
    return jsonify({'message': 'Order status updated', 'order': order}), 200
