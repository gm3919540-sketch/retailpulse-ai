from alembic import op
import sqlalchemy as sa

revision = "0003_campaign"
down_revision = "0002_retail"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "campaigns",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "organization_id", sa.String(36), sa.ForeignKey("organizations.id"), nullable=False
        ),
        sa.Column("goal", sa.Text(), nullable=False),
        sa.Column("channel", sa.String(16), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("plan", sa.JSON(), nullable=False),
        sa.Column("drafts", sa.JSON(), nullable=False),
        sa.CheckConstraint("status IN ('DRAFT','APPROVED','REJECTED')"),
    )
    op.create_index("ix_campaigns_organization_id", "campaigns", ["organization_id"])


def downgrade():
    op.drop_table("campaigns")
