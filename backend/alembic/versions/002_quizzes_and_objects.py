"""quizzes and quiz_objects

Revision ID: 002_quizzes
Revises: 001_users
Create Date: 2026-04-12

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002_quizzes"
down_revision: Union[str, None] = "001_users"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "quizzes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("teacher_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("class_name", sa.String(length=255), nullable=False, server_default=""),
        sa.Column("error_radius_km", sa.Float(), nullable=False, server_default="50"),
        sa.Column("time_limit_sec", sa.Integer(), nullable=False, server_default="60"),
        sa.Column(
            "status",
            sa.String(length=32),
            nullable=False,
            server_default="draft",
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["teacher_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_quizzes_teacher_id", "quizzes", ["teacher_id"], unique=False)

    op.create_table(
        "quiz_objects",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("quiz_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["quiz_id"], ["quizzes.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_quiz_objects_quiz_id", "quiz_objects", ["quiz_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_quiz_objects_quiz_id", table_name="quiz_objects")
    op.drop_table("quiz_objects")
    op.drop_index("ix_quizzes_teacher_id", table_name="quizzes")
    op.drop_table("quizzes")
