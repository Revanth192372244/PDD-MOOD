"""Safe MongoDB ObjectId parsing and document serialization helpers."""

from datetime import datetime
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId

from app.core.exceptions import BadRequestError
from app.utils.datetime_utils import ensure_utc


def parse_object_id(value: str, field_name: str = "id") -> ObjectId:
    """Parse a hex string into a bson.ObjectId, raising 400 if invalid."""
    if not isinstance(value, str) or not ObjectId.is_valid(value):
        raise BadRequestError(f"Invalid {field_name} format.", code="INVALID_ID")
    try:
        return ObjectId(value)
    except InvalidId as exc:
        raise BadRequestError(f"Invalid {field_name} format.", code="INVALID_ID") from exc


def serialize_value(value: Any) -> Any:
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return ensure_utc(value)
    if isinstance(value, list):
        return [serialize_value(item) for item in value]
    if isinstance(value, dict):
        return {k: serialize_value(v) for k, v in value.items()}
    return value


def serialize_document(doc: dict[str, Any]) -> dict[str, Any]:
    """Convert a MongoDB document into an API-ready dictionary (`_id` -> `id`)."""
    result: dict[str, Any] = {}
    for key, value in doc.items():
        if key == "_id":
            result["id"] = str(value)
        else:
            result[key] = serialize_value(value)
    return result
