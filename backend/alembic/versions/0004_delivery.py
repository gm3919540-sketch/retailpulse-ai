from alembic import op
import sqlalchemy as sa

revision = "0004_delivery"
down_revision = "0003_campaign"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "deliveries",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "organization_id", sa.String(36), sa.ForeignKey("organizations.id"), nullable=False
        ),
        sa.Column("campaign_id", sa.String(36), sa.ForeignKey("campaigns.id"), nullable=False),
        sa.Column("customer_id", sa.String(36), nullable=False),
        sa.Column("mode", sa.String(8), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("provider_id", sa.String(255)),
        sa.UniqueConstraint("campaign_id", "customer_id", "mode"),
        sa.ForeignKeyConstraint(
            ["organization_id", "customer_id"], ["customers.organization_id", "customers.id"]
        ),
    )
    op.create_index("ix_deliveries_organization_id", "deliveries", ["organization_id"])


def downgrade():
    op.drop_table("deliveries")
