"""Persist project amount and indicative assessment details."""
from alembic import op
import sqlalchemy as sa

revision = "0002_project_amount"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("projects", sa.Column("amount", sa.Numeric(12, 2), nullable=False, server_default="0"))
    op.add_column("funding_requests", sa.Column("risk_level", sa.String(20), nullable=False, server_default="medium"))
    op.add_column("funding_requests", sa.Column("interest_rate", sa.String(30), nullable=False, server_default="—"))


def downgrade():
    op.drop_column("funding_requests", "interest_rate")
    op.drop_column("funding_requests", "risk_level")
    op.drop_column("projects", "amount")
