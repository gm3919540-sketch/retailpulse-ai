from alembic import op

revision = "0008_bulk"
down_revision = "0007_jobs"
branch_labels = None
depends_on = None


def upgrade():
    op.execute(
        "CREATE TABLE imported_order_refs (organization_id VARCHAR(36) NOT NULL, external_ref VARCHAR(120) NOT NULL, order_id VARCHAR(36) NOT NULL, PRIMARY KEY (organization_id, external_ref), FOREIGN KEY (organization_id, order_id) REFERENCES orders (organization_id, id) ON DELETE CASCADE)"
    )


def downgrade():
    op.drop_table("imported_order_refs")
