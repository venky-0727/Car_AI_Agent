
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
} from "react-bootstrap";
import {
  BsPeople,
  BsPlusLg,
  BsSearch,
  BsTrash,
  BsPencilSquare,
  BsTelephone,
} from "react-icons/bs";

const API = "http://127.0.0.1:8000/api/customers/";

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const emptyForm = {
    name: "",
    phone: "",
    email: "",
    address: "",
  };

  const [form, setForm] = useState(emptyForm);

  const loadCustomers = async () => {
    try {
      const response = await axios.get(API);
      setCustomers(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (error) {
      console.error("Customer loading failed:", error);
      alert("Unable to load customers. Check the backend.");
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingCustomer) {
        await axios.put(`${API}${editingCustomer.id}/`, form);
        alert("Customer updated successfully!");
      } else {
        await axios.post(API, form);
        alert("Customer added successfully!");
      }

      setShowModal(false);
      setForm(emptyForm);
      loadCustomers();
    } catch (error) {
      console.error("Customer save failed:", error.response?.data || error);
      alert("Unable to save customer. Please check the details.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) {
      return;
    }

    try {
      await axios.delete(`${API}${id}/`);
      loadCustomers();
    } catch (error) {
      console.error("Customer delete failed:", error.response?.data || error);
      alert("Unable to delete customer. They may have existing orders.");
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const query = search.toLowerCase();

    return (
      customer.name?.toLowerCase().includes(query) ||
      customer.phone?.toLowerCase().includes(query) ||
      customer.email?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="customers-page">
      <div className="inventory-heading">
        <div>
          <span className="eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Customers</h1>
          <p>Manage your customer information and contact details.</p>
        </div>

        <Button className="add-part-btn" onClick={openAddModal}>
          <BsPlusLg /> Add Customer
        </Button>
      </div>

      <Row className="g-3 mb-4">
        <Col sm={6} xl={4}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Total Customers</span>
              <h3>{customers.length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} xl={4}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Filtered Results</span>
              <h3>{filteredCustomers.length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col sm={6} xl={4}>
          <Card className="inventory-stat">
            <Card.Body>
              <span>Customer Records</span>
              <h3><BsPeople /></h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="inventory-table-card">
        <Card.Body>
          <div className="inventory-toolbar">
            <div>
              <h5>All Customers</h5>
              <p>View and manage registered customers.</p>
            </div>

            <div className="inventory-search">
              <BsSearch />
              <Form.Control
                placeholder="Search by name, phone or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <Table responsive hover className="inventory-table">
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>PHONE</th>
                <th>EMAIL</th>
                <th>ADDRESS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-5">
                    <BsPeople size={28} />
                    <p className="mt-2 mb-0">No customers found.</p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td><strong>{customer.name}</strong></td>
                    <td>
                      <BsTelephone className="me-2" />
                      {customer.phone}
                    </td>
                    <td>{customer.email || "—"}</td>
                    <td>{customer.address || "—"}</td>
                    <td>
                      <Button
                        size="sm"
                        variant="light"
                        className="me-2"
                        onClick={() => openEditModal(customer)}
                      >
                        <BsPencilSquare />
                      </Button>

                      <Button
                        size="sm"
                        variant="light"
                        className="text-danger"
                        onClick={() => handleDelete(customer.id)}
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
              {editingCustomer ? "Edit Customer" : "Add New Customer"}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Customer Name</Form.Label>
              <Form.Control
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter customer name"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Phone Number</Form.Label>
              <Form.Control
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Email Address</Form.Label>
              <Form.Control
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email address"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Address</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter customer address"
              />
            </Form.Group>
          </Modal.Body>

          <Modal.Footer>
            <Button
              variant="light"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>

            <Button type="submit" className="add-part-btn">
              {editingCustomer ? "Update Customer" : "Save Customer"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default Customers;
