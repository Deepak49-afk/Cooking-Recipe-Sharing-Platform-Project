# Cooking Recipe Sharing Platform

This repository contains a full-stack recipe sharing web app built with Flask, MongoDB, and vanilla HTML/CSS/JavaScript.

Users can register, log in, create and save recipes, follow chefs, like recipes, place orders, and receive real-time notifications.

## Tech Stack
- **Backend**: Python, Flask, Flask-SocketIO
- **Database**: MongoDB via PyMongo
- **Frontend**: HTML, CSS, JavaScript
- **Auth**: JWT, bcrypt
- **Real-time**: Socket.IO

## Features
- User registration and login
- Recipe creation, editing, and deletion
- Profile pages and image uploads
- Save favorites and follow chefs
- Order placement and admin/chef notifications
- Real-time updates via Socket.IO
- Static UI served from the Flask backend

## Prerequisites
- Python 3.11+ installed
- MongoDB running locally or accessible remotely
- Recommended virtual environment for Python dependencies

## Install
1. Open a terminal in the project root.
2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   .venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Configuration
The app reads configuration from environment variables and `config.py` defaults.

Create a `.env` file in the project root if you want to override defaults:

```env
SECRET_KEY=your_secret_key
MONGO_URI=mongodb://localhost:27017/cooing
```

The default upload directory is `uploads/` and Flask will create it automatically.

## Run the app
From the project root, start the server with:

```bash
python routes/app.py
```

Then open:

```text
http://localhost:5000/
```

The backend also serves the static HTML templates from the `template/` folder, so there is no separate frontend server required.

## Project structure
- `routes/` - Flask route blueprints and main app entrypoint
- `template/` - HTML pages served by Flask
- `css/` - stylesheets
- `js/` - frontend JavaScript
- `models/` - database initialization and helpers
- `middleware/` - authentication middleware
- `config.py` - application configuration values
- `requirements.txt` - Python dependencies

## Notes
- Ensure MongoDB is running before launching the app.
- If you see issues with uploads, check the `UPLOAD_FOLDER` path in `config.py`.
- The health check endpoint is available at `/api/health`.
