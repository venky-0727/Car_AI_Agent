from django.db import models

# Create your models here.

from django.db import models


class Supplier(models.Model):
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=15)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)

    def __str__(self):
        return self.name


class SparePart(models.Model):
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=100)
    compatible_vehicle = models.CharField(max_length=150)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock_quantity = models.PositiveIntegerField(default=0)
    reorder_level = models.PositiveIntegerField(default=5)
    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="spare_parts"
    )
    description = models.TextField(blank=True)
    image_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Customer(models.Model):
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=15)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)

    def __str__(self):
        return self.name


class Order(models.Model):
    STATUS_CHOICES = [
    ("Pending Approval", "Pending Approval"),
    ("Confirmed", "Confirmed"),
    ("Processing", "Processing"),
    ("Completed", "Completed"),
    ("Cancelled", "Cancelled"),
]

    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="orders"
    )
    spare_part = models.ForeignKey(
        SparePart,
        on_delete=models.PROTECT
    )
    quantity = models.PositiveIntegerField()
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending Approval"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order #{self.id} - {self.customer.name}"


class StockTransaction(models.Model):
    TRANSACTION_TYPES = [
        ("IN", "Stock Added"),
        ("OUT", "Stock Removed"),
    ]

    spare_part = models.ForeignKey(
        SparePart,
        on_delete=models.CASCADE,
        related_name="stock_transactions"
    )
    transaction_type = models.CharField(
        max_length=3,
        choices=TRANSACTION_TYPES
    )
    quantity = models.PositiveIntegerField()
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.spare_part.name} - {self.transaction_type}"
