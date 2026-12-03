
from rest_framework import serializers
from .models import Supplier, SparePart, Customer, Order, StockTransaction


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = "__all__"


class SparePartSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(
        source="supplier.name",
        read_only=True
    )

    class Meta:
        model = SparePart
        fields = "__all__"


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = "__all__"



class OrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True
    )

    spare_part_name = serializers.CharField(
        source="spare_part.name",
        read_only=True
    )

    total_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Order
        fields = "__all__"

    def validate(self, attrs):
        spare_part = attrs.get(
            "spare_part",
            self.instance.spare_part if self.instance else None
        )

        quantity = attrs.get(
            "quantity",
            self.instance.quantity if self.instance else None
        )

        if spare_part and quantity:
            if quantity <= 0:
                raise serializers.ValidationError({
                    "quantity": "Quantity must be greater than zero."
                })

            if quantity > spare_part.stock_quantity:
                raise serializers.ValidationError({
                    "quantity": (
                        f"Only {spare_part.stock_quantity} units "
                        "are available."
                    )
                })

        return attrs

    def create(self, validated_data):
        spare_part = validated_data["spare_part"]
        quantity = validated_data["quantity"]

        validated_data["total_price"] = (
            spare_part.price * quantity
        )

        validated_data["status"] = "Pending Approval"

        return Order.objects.create(**validated_data)

    def update(self, instance, validated_data):
        spare_part = validated_data.get(
            "spare_part",
            instance.spare_part
        )

        quantity = validated_data.get(
            "quantity",
            instance.quantity
        )

        instance.total_price = spare_part.price * quantity

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()
        return instance



class StockTransactionSerializer(serializers.ModelSerializer):
    spare_part_name = serializers.CharField(
        source="spare_part.name",
        read_only=True
    )

    class Meta:
        model = StockTransaction
        fields = "__all__"
