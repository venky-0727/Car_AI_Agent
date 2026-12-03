
import { useEffect, useState } from "react";
import axios from "axios";
import {
  Button,
  Card,
  Col,
  Form,
  Modal,
  Row,
  Table,
  Badge,
} from "react-bootstrap";
import {
  BsCartCheck,
  BsPlusLg,
  BsSearch,
  BsTrash,
  BsPencilSquare,
  BsCheckCircle,
  BsXCircle,
} from "react-icons/bs";
const API = "http://127.0.0.1:8000/api";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [parts, setParts] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);

  const emptyForm = {
    customer: "",
    spare_part: "",
    quantity: 1,
   status: "Pending Approval"
  };

  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    try {
      const [orderRes, customerRes, partRes] = await Promise.all([
        axios.get(`${API}/orders/`),
        axios.get(`${API}/customers/`),
        axios.get(`${API}/parts/`),
      ]);

      setOrders(
        Array.isArray(orderRes.data)
          ? orderRes.data
          : orderRes.data.results || []
      );

      setCustomers(
        Array.isArray(customerRes.data)
          ? customerRes.data
          : customerRes.data.results || []
      );

      setParts(
        Array.isArray(partRes.data)
          ? partRes.data
          : partRes.data.results || []
      );
    } catch (error) {
      console.error("Failed to load orders:", error);
      alert("Unable to load order data. Check your backend server.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedPart = parts.find(
    (part) => String(part.id) === String(form.spare_part)
  );

  const totalPrice = selectedPart
    ? Number(selectedPart.price) * Number(form.quantity || 0)
    : 0;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openAddModal = () => {
    setEditingOrder(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (order) => {
    setEditingOrder(order);
    setForm({
      customer: order.customer,
      spare_part: order.spare_part,
      quantity: order.quantity,
      status: order.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.customer || !form.spare_part || Number(form.quantity) < 1) {
      alert("Please enter valid order details.");
      return;
    }

    const payload = {
  customer: Number(form.customer),
  spare_part: Number(form.spare_part),
  quantity: Number(form.quantity),
  total_price: totalPrice,
  status: form.status,
};
    try {
      if (editingOrder) {
        await axios.put(
          `${API}/orders/${editingOrder.id}/`,
          payload
        );
        alert("Order updated successfully!");
      } else {
        await axios.post(`${API}/orders/`, payload);
        alert("Order created successfully!");
      }

      setShowModal(false);
      setForm(emptyForm);
      loadData();
    } catch (error) {
      console.error("Order save failed:", error.response?.data || error);
      alert(
        "Could not save order. Check customer, spare part and quantity."
      );
    }
  };
const handleApprove = async (id) => {
  if (!window.confirm("Are you sure you want to approve this order?")) {
    return;
  }

  try {
    const response = await axios.post(
      `${API}/orders/${id}/approve/`
    );

    alert(response.data.message || "Order approved successfully!");
    await loadData();
  } catch (error) {
    console.error("Approval failed:", error.response?.data || error);
    alert(
      error.response?.data?.error || "Unable to approve this order."
    );
  }
};

const handleReject = async (id) => {
  if (!window.confirm("Are you sure you want to reject this order?")) {
    return;
  }

  try {
    await axios.patch(`${API}/orders/${id}/`, {
      status: "Cancelled",
    });

    alert("Order rejected successfully.");
    await loadData();
  } catch (error) {
    console.error("Rejection failed:", error.response?.data || error);
    alert("Unable to reject this order.");
  }
};
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this order?")) {
      return;
    }

    try {
      await axios.delete(`${API}/orders/${id}/`);
      loadData();
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Unable to delete this order.");
    }
  };

  const filteredOrders = orders.filter((order) => {
    const customerName = order.customer_name || "";
    const partName = order.spare_part_name || "";

    return (
      customerName.toLowerCase().includes(search.toLowerCase()) ||
      partName.toLowerCase().includes(search.toLowerCase()) ||
      order.status.toLowerCase().includes(search.toLowerCase())
    );
  });

  const getStatusVariant = (status) => {
    const variants = {
      "Pending Approval": "warning",
      "Confirmed": "info",
      "Processing": "primary",
      "Completed": "success",
      "Cancelled": "danger",
    };

    return variants[status] || "secondary";
  };

  return (
    <div className="orders-page">
      <div className="inventory-heading">
        <div>
          <span className="eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Orders</h1>
          <p>Manage customer orders and track their progress.</p>
        </div>

        <Button className="add-part-btn" onClick={openAddModal}>
          <BsPlusLg /> Create New Order
        </Button>
      </div>

      <Row className="g-3 mb-4">
        <Col sm={6} xl={3}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Total Orders</span>
              <h3>{orders.length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} xl={3}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Pending Orders</span>
              <h3>{orders.filter((o) => o.status === "Pending Approval").length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} xl={3}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Processing</span>
              <h3>{orders.filter((o) => o.status === "Processing").length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} xl={3}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Completed</span>
              <h3>{orders.filter((o) => o.status === "Completed").length}</h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="inventory-table-card">
        <Card.Body>
          <div className="inventory-toolbar">
            <div>
              <h5>All Orders</h5>
              <p>View and manage customer orders.</p>
            </div>

            <div className="inventory-search">
              <BsSearch />
              <Form.Control
                placeholder="Search orders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <Table responsive hover className="inventory-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>CUSTOMER</th>
                <th>SPARE PART</th>
                <th>QUANTITY</th>
                <th>TOTAL PRICE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <BsCartCheck size={28} />
                    <p className="mt-2 mb-0">No orders found.</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.customer_name || `Customer ${order.customer}`}</td>
                    <td>{order.spare_part_name || `Part ${order.spare_part}`}</td>
                    <td>{order.quantity}</td>
                    <td>₹{Number(order.total_price).toLocaleString("en-IN")}</td>
                    <td>
                      <Badge bg={getStatusVariant(order.status)}>
                        {order.status}
                      </Badge>
                    </td>
             <td>
  {order.status === "Pending Approval" && (
    <>
      <Button
        size="sm"
        variant="success"
        className="me-2"
        onClick={() => handleApprove(order.id)}
        title="Approve order"
      >
        <BsCheckCircle />
      </Button>

      <Button
        size="sm"
        variant="danger"
        className="me-2"
        onClick={() => handleReject(order.id)}
        title="Reject order"
      >
        <BsXCircle />
      </Button>
    </>
  )}

  <Button
    size="sm"
    variant="light"
    className="me-2"
    onClick={() => openEditModal(order)}
  >
    <BsPencilSquare />
  </Button>

  <Button
    size="sm"
    variant="light"
    className="text-danger"
    onClick={() => handleDelete(order.id)}
  >
    <BsTrash />
  </Button>
</td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
      >
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingOrder ? "Edit Order" : "Create New Order"}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Select Customer</Form.Label>
              <Form.Select
                name="customer"
                value={form.customer}
                onChange={handleChange}
                required
              >
                <option value="">Choose customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Select Spare Part</Form.Label>
              <Form.Select
                name="spare_part"
                value={form.spare_part}
                onChange={handleChange}
                required
              >
                <option value="">Choose spare part</option>
                {parts.map((part) => (
                  <option key={part.id} value={part.id}>
                    {part.name} — ₹{part.price} ({part.stock_quantity} in stock)
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Quantity</Form.Label>
              <Form.Control
                type="number"
                name="quantity"
                min="1"
                max={editingOrder
                  ? undefined
                  : selectedPart?.stock_quantity}
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Order Status</Form.Label>
              <Form.Select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option>Pending Approval</option>
                <option>Confirmed</option>
                <option>Processing</option>
                <option>Completed</option>
                <option>Cancelled</option>
              </Form.Select>
            </Form.Group>

            <div className="order-total">
              <span>Estimated Total</span>
              <strong>₹{totalPrice.toLocaleString("en-IN")}</strong>
            </div>
          </Modal.Body>

          <Modal.Footer>
            <Button
              variant="light"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" className="add-part-btn">
              {editingOrder ? "Update Order" : "Save Order"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default Orders;
