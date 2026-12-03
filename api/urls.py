
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import chatbot_message, create_chatbot_order


from .views import (
    SupplierViewSet,
    SparePartViewSet,
    CustomerViewSet,
    OrderViewSet,
    StockTransactionViewSet,
    dashboard_stats,
)

router = DefaultRouter()

router.register("parts", SparePartViewSet)
router.register("suppliers", SupplierViewSet)
router.register("customers", CustomerViewSet)
router.register("orders", OrderViewSet)
router.register("stock-transactions", StockTransactionViewSet)


urlpatterns = [
    path(
        "orders/chatbot/",
        create_chatbot_order,
        name="chatbot-order"
    ),
    path("dashboard/", dashboard_stats, name="dashboard-stats"),
    path("chatbot/", chatbot_message, name="chatbot"),
    path("", include(router.urls)),
]
