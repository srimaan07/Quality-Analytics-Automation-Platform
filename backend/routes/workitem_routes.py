from flask import Blueprint, request, jsonify

from services.workitem_service import (
    create_workitem,
    get_all_workitems,
    get_workitem_by_id,
    update_workitem,
    delete_workitem,
    get_workitems_analytics
)

# Blueprint
workitem_bp = Blueprint("workitem_bp", __name__)


# CREATE Work Item
@workitem_bp.route("/workitems", methods=["POST"])
def create_work_item():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "message": "Request body is required"
            }), 400

        result = create_workitem(data)

        return jsonify({
            "success": True,
            "message": "Work item created successfully",
            "data": result
        }), 201

    except ValueError as val_err:
        return jsonify({
            "success": False,
            "message": str(val_err)
        }), 400
    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# GET ALL Work Items
@workitem_bp.route("/workitems", methods=["GET"])
def get_work_items():
    try:
        result = get_all_workitems()

        return jsonify({
            "success": True,
            "count": len(result),
            "data": result
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# GET Work Items Analytics
# Note: Registered before /workitems/<workitem_id> to prevent conflict
@workitem_bp.route("/workitems/analytics", methods=["GET"])
def get_analytics():
    try:
        result = get_workitems_analytics()

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# GET SINGLE Work Item
@workitem_bp.route("/workitems/<workitem_id>", methods=["GET"])
def get_work_item(workitem_id):
    try:
        result = get_workitem_by_id(workitem_id)

        if not result:
            return jsonify({
                "success": False,
                "message": "Work item not found"
            }), 404

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# UPDATE Work Item
@workitem_bp.route("/workitems/<workitem_id>", methods=["PUT"])
def update_work_item(workitem_id):
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "message": "Request body is required"
            }), 400

        result = update_workitem(workitem_id, data)

        if not result:
            return jsonify({
                "success": False,
                "message": "Work item not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Work item updated successfully"
        }), 200

    except ValueError as val_err:
        return jsonify({
            "success": False,
            "message": str(val_err)
        }), 400
    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


# DELETE Work Item
@workitem_bp.route("/workitems/<workitem_id>", methods=["DELETE"])
def delete_work_item(workitem_id):
    try:
        result = delete_workitem(workitem_id)

        if not result:
            return jsonify({
                "success": False,
                "message": "Work item not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Work item deleted successfully"
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500