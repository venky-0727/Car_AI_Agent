import sys
from pathlib import Path
PROJECT_ROOT = Path(__file__).resolve().parents[2]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_agent.day6 import main as automotive_agent
from rest_framework import viewsets, status
from django.db import transaction
from rest_framework.decorators import api_view, action
from rest_framework.response import Response
from django.db.models import F

from .models import (
    Supplier,
    SparePart,
    Customer,
    Order,
    StockTransaction,
)

from .serializers import (
    SupplierSerializer,
    SparePartSerializer,
    CustomerSerializer,
    OrderSerializer,
    StockTransactionSerializer,
)


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all().order_by("-id")
    serializer_class = SupplierSerializer


class SparePartViewSet(viewsets.ModelViewSet):
    queryset = SparePart.objects.all().order_by("-id")
    serializer_class = SparePartSerializer


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by("-id")
    serializer_class = CustomerSerializer


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all().order_by("-id")
    serializer_class = OrderSerializer

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def approve(self, request, pk=None):
        order = Order.objects.select_for_update().filter(pk=pk).first()

        if not order:
            return Response(
                {"error": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if order.status != "Pending Approval":
            return Response(
                {"error": "This order has already been processed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        part = SparePart.objects.select_for_update().get(pk=order.spare_part_id)

        if part.stock_quantity < order.quantity:
            return Response(
                {"error": f"Insufficient stock. Available: {part.stock_quantity}"},
                status=status.HTTP_400_BAD_REQUEST
            )

        part.stock_quantity = F("stock_quantity") - order.quantity
        part.save(update_fields=["stock_quantity"])
        part.refresh_from_db()

        StockTransaction.objects.create(
            spare_part=part,
            transaction_type="OUT",
            quantity=order.quantity,
            note=f"Approved Order #{order.id}"
        )

        order.status = "Confirmed"
        order.save(update_fields=["status"])

        return Response({
            "message": "Order approved successfully.",
            "order": OrderSerializer(order).data,
            "remaining_stock": part.stock_quantity
        })

class StockTransactionViewSet(viewsets.ModelViewSet):
    queryset = StockTransaction.objects.all().order_by("-id")
    serializer_class = StockTransactionSerializer


@api_view(["GET"])
def dashboard_stats(request):
    return Response({
        "total_parts": SparePart.objects.count(),
        "total_suppliers": Supplier.objects.count(),
        "total_customers": Customer.objects.count(),
        "total_orders": Order.objects.count(),
        "low_stock": SparePart.objects.filter(
            stock_quantity__lte=F("reorder_level")
        ).count(),
    })


# Create your views here.



from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status



@api_view(["POST"])
def chatbot_message(request):
    message = request.data.get("message", "").strip()

    if not message:
        return Response(
            {"error": "Please enter a message."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # Get the latest inventory from Django database
        parts = SparePart.objects.all()

        # Convert Django records into the format used by LangGraph
        automotive_agent.inventory = [
            {
                "id": part.id,
                "name": part.name,
                "category": part.category,
                "compatible_vehicle": part.compatible_vehicle,
                "price": float(part.price),
                "stock": part.stock_quantity,
                "reorder_level": part.reorder_level,
            }
            for part in parts
        ]

        # Get AI response from the existing Day 6 agent
        history = request.data.get("history", [])
        reply = automotive_agent.run_agent(message, history)
        return Response({"reply": reply})

    except Exception as error:
        print("Chatbot error:", error)

        return Response(
            {"error": "AI assistant encountered an error. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(["POST"])
def create_chatbot_order(request):
    customer_name = request.data.get("customer_name", "").strip()
    phone = request.data.get("phone", "").strip()
    email = request.data.get("email", "").strip()
    address = request.data.get("address", "").strip()
    part_id = request.data.get("spare_part_id")
    quantity = request.data.get("quantity")

    # Validate customer details
    if not all([customer_name, phone, email, address]):
        return Response(
            {"error": "Please provide name, phone, email and address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        quantity = int(quantity)
        if quantity <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return Response(
            {"error": "Please provide a valid quantity."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():
            part = SparePart.objects.filter(id=part_id).first()

            if not part:
                return Response(
                    {"error": "Spare part not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if quantity > part.stock_quantity:
                return Response(
                    {"error": f"Only {part.stock_quantity} units are available."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Find an existing customer or create one
            customer = Customer.objects.filter(phone=phone).first()

            customer_data = {
                "name": customer_name,
                "phone": phone,
                "email": email,
                "address": address,
            }

            customer_serializer = CustomerSerializer(
                instance=customer,
                data=customer_data
            )

            customer_serializer.is_valid(raise_exception=True)
            customer = customer_serializer.save()

            # Create a pending approval order
            order = Order.objects.create(
                customer=customer,
                spare_part=part,
                quantity=quantity,
                total_price=part.price * quantity,
                status="Pending Approval"
            )

            return Response(
                {
                    "message": "Order submitted for owner approval.",
                    "order": OrderSerializer(order).data,
                    "customer": CustomerSerializer(customer).data,
                },
                status=status.HTTP_201_CREATED
            )

    except Exception as error:
        print("Chatbot order error:", error)

        return Response(
            {"error": "Unable to create order. Please try again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
