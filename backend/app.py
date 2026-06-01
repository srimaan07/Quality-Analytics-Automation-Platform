from flask import Flask, jsonify
from flask_cors import CORS
from routes.workitem_routes import workitem_bp

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing

# Register Blueprints
app.register_blueprint(workitem_bp)

@app.route("/")
def home():
    return {
        "success": True,
        "message": "Quality & Analytics Automation Platform API Running"
    }

# Global Error Handlers
@app.errorhandler(400)
def bad_request(error):
    return jsonify({
        "success": False,
        "message": "Bad Request: " + str(error.description if hasattr(error, 'description') else error)
    }), 400

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "message": "Resource not found"
    }), 404

@app.errorhandler(500)
def internal_server_error(error):
    return jsonify({
        "success": False,
        "message": "Internal Server Error: " + str(error)
    }), 500

if __name__ == "__main__":
    # Runs on port 5000, accessible externally
    app.run(debug=True, host="0.0.0.0", port=5000)