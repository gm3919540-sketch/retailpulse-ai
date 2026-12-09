from alembic import op
from app.models.retail import Customer, Product, Order, OrderItem

revision = "0002_retail"
down_revision = "0001_identity"
branch_labels = None
depends_on = None


def upgrade():
    for model in (Customer, Product, Order, OrderItem):
        model.__table__.create(op.get_bind())


def downgrade():
    for model in (OrderItem, Order, Product, Customer):
        model.__table__.drop(op.get_bind())
