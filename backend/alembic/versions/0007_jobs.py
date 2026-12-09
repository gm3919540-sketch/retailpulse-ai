from alembic import op
import sqlalchemy as sa

revision = "0007_jobs"
down_revision = "0006_conversations"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "dispatch_jobs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "organization_id", sa.String(36), sa.ForeignKey("organizations.id"), nullable=False
        ),
        sa.Column("campaign_id", sa.String(36), sa.ForeignKey("campaigns.id"), nullable=False),
        sa.Column("mode", sa.String(8), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("run_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("campaign_id", "mode"),
    )
    op.create_index("ix_dispatch_jobs_org", "dispatch_jobs", ["organization_id"])


def downgrade():
    op.drop_table("dispatch_jobs")
