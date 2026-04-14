"""add error_radius_km to quiz_objects

Revision ID: 003_quiz_object_error_radius
Revises: ee842b64ad41
Create Date: 2026-04-14
"""

import sqlalchemy as sa

from alembic import op

revision = "003_quiz_object_error_radius"
down_revision = "ee842b64ad41"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "quiz_objects",
        sa.Column("error_radius_km", sa.Float(), server_default="50", nullable=False),
    )


def downgrade() -> None:
    op.drop_column("quiz_objects", "error_radius_km")
