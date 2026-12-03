from django.contrib import admin

# Register your models here.

from django.contrib import admin
from .models import Supplier, SparePart, Customer, Order, StockTransaction


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "phone", "email")
    search_fields = ("name", "phone")


@admin.register(SparePart)
class SparePartAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "category",
        "compatible_vehicle",
        "price",
        "stock_quantity",
        "reorder_level",
    )
    list_filter = ("category",)
    search_fields = ("name", "category", "compatible_vehicle")


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "phone", "email")
    search_fields = ("name", "phone")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "customer",
        "spare_part",
        "quantity",
        "total_price",
        "status",
        "created_at",
    )
    list_filter = ("status",)
    search_fields = ("customer__name", "spare_part__name")


@admin.register(StockTransaction)
class StockTransactionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "spare_part",
        "transaction_type",
        "quantity",
        "created_at",
    )
    list_filter = ("transaction_type",)
