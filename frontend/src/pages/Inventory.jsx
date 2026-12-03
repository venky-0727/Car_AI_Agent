
import { useEffect, useState } from "react";
import axios from "axios";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Table,
  Modal,
  Badge,
} from "react-bootstrap";
import {
  BsPlusLg,
  BsSearch,
  BsPencilSquare,
  BsTrash,
  BsBoxSeam,
} from "react-icons/bs";

const API = "http://127.0.0.1:8000/api/parts/";

function Inventory() {
  const [parts, setParts] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const emptyForm = {
    name: "",
    category: "",
    compatible_vehicle: "",
    price: "",
    stock_quantity: "",
    reorder_level: "",
    description: "",
    supplier: "",
  };

  const [form, setForm] = useState(emptyForm);
  const [suppliers, setSuppliers] = useState([]);

  const fetchParts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(API);
      setParts(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (error) {
      console.error("Unable to fetch inventory:", error);
      alert("Unable to load inventory. Check your Django server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(
        "http://127.0.0.1:8000/api/suppliers/"
      );
      setSuppliers(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (error) {
      console.error("Unable to load suppliers:", error);
    }
  };

  useEffect(() => {
    fetchParts();
    fetchSuppliers();
  }, []);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (part) => {
    setEditingId(part.id);
    setForm({
      name: part.name || "",
      category: part.category || "",
      compatible_vehicle: part.compatible_vehicle || "",
      price: part.price ?? "",
      stock_quantity: part.stock_quantity ?? "",
      reorder_level: part.reorder_level ?? "",
      description: part.description || "",
      supplier: part.supplier ?? "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      ...form,
      price: Number(form.price),
      stock_quantity: Number(form.stock_quantity),
      reorder_level: Number(form.reorder_level),
      supplier: form.supplier ? Number(form.supplier) : null,
    };

    try {
      if (editingId) {
        await axios.put(`${API}${editingId}/`, payload);
        alert("Spare part updated successfully!");
      } else {
        await axios.post(API, payload);
        alert("Spare part added successfully!");
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      fetchParts();
    } catch (error) {
      console.error("Save failed:", error.response?.data || error);
      alert(
        "Unable to save spare part. Please check the required fields."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this spare part?")) {
      return;
    }

    try {
      await axios.delete(`${API}${id}/`);
      alert("Spare part deleted successfully!");
      fetchParts();
    } catch (error) {
      console.error("Delete failed:", error.response?.data || error);
      alert("Unable to delete this spare part.");
    }
  };

  const filteredParts = parts.filter((part) =>
    `${part.name} ${part.category} ${part.compatible_vehicle}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <Container fluid className="inventory-page">
      <div className="inventory-heading">
        <div>
          <span className="eyebrow">BUSINESS MANAGEMENT</span>
          <h2>Inventory</h2>
          <p>Manage your automotive spare parts and stock.</p>
        </div>

        <Button className="add-part-btn" onClick={openAddModal}>
          <BsPlusLg /> Add Spare Part
        </Button>
      </div>

      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="inventory-summary">
            <Card.Body>
              <div className="summary-icon"><BsBoxSeam /></div>
              <span>Total spare parts</span>
              <h3>{parts.length}</h3>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="inventory-summary">
            <Card.Body>
              <div className="summary-icon low"><BsBoxSeam /></div>
              <span>Low stock items</span>
              <h3>
                {parts.filter(
                  (part) =>
                    Number(part.stock_quantity) <=
                    Number(part.reorder_level)
                ).length}
              </h3>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="inventory-summary">
            <Card.Body>
              <div className="summary-icon value"><BsBoxSeam /></div>
              <span>Total units in stock</span>
              <h3>
                {parts.reduce(
                  (total, part) =>
                    total + Number(part.stock_quantity || 0),
                  0
                )}
              </h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="inventory-table-card">
        <Card.Body>
          <div className="inventory-toolbar">
            <div>
              <h5>Spare parts list</h5>
              <p>All available inventory records</p>
            </div>

            <div className="inventory-search">
              <BsSearch />
              <Form.Control
                placeholder="Search spare parts..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="table-responsive">
            <Table hover className="inventory-table align-middle">
              <thead>
                <tr>
                  <th>PART NAME</th>
                  <th>CATEGORY</th>
                  <th>VEHICLE</th>
                  <th>PRICE</th>
                  <th>STOCK</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5">
                      Loading inventory...
                    </td>
                  </tr>
                ) : filteredParts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5">
                      No spare parts found.
                    </td>
                  </tr>
                ) : (
                  filteredParts.map((part) => {
                    const lowStock =
                      Number(part.stock_quantity) <=
                      Number(part.reorder_level);

                    return (
                      <tr key={part.id}>
                        <td>
                          <div className="inventory-part-name">
                            <div className="part-icon"><BsBoxSeam /></div>
                            <strong>{part.name}</strong>
                          </div>
                        </td>
                        <td>{part.category}</td>
                        <td>{part.compatible_vehicle}</td>
                        <td>₹{part.price}</td>
                        <td>{part.stock_quantity}</td>
                        <td>
                          <Badge bg={lowStock ? "warning" : "success"}>
                            {lowStock ? "Low stock" : "Available"}
                          </Badge>
                        </td>
                        <td>
                          <div className="inventory-actions">
                            <Button
                              variant="light"
                              onClick={() => openEditModal(part)}
                              title="Edit"
                            >
                              <BsPencilSquare />
                            </Button>
                            <Button
                              variant="light"
                              onClick={() => handleDelete(part.id)}
                              title="Delete"
                            >
                              <BsTrash />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        size="lg"
      >
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingId ? "Edit Spare Part" : "Add New Spare Part"}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label>Part name *</Form.Label>
                <Form.Control
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </Col>

              <Col md={6}>
                <Form.Label>Category *</Form.Label>
                <Form.Control
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                />
              </Col>

              <Col md={6}>
                <Form.Label>Compatible vehicle</Form.Label>
                <Form.Control
                  name="compatible_vehicle"
                  value={form.compatible_vehicle}
                  onChange={handleChange}
                />
              </Col>

              <Col md={6}>
                <Form.Label>Supplier</Form.Label>
                <Form.Select
                  name="supplier"
                  value={form.supplier}
                  onChange={handleChange}
                >
                  <option value="">Select supplier</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
                <Form.Label>Price (₹) *</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="0.01"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  required
                />
              </Col>

              <Col md={4}>
                <Form.Label>Stock quantity *</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  name="stock_quantity"
                  value={form.stock_quantity}
                  onChange={handleChange}
                  required
                />
              </Col>

              <Col md={4}>
                <Form.Label>Reorder level *</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  name="reorder_level"
                  value={form.reorder_level}
                  onChange={handleChange}
                  required
                />
              </Col>

              <Col md={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                />
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="light" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" className="add-part-btn">
              {editingId ? "Save Changes" : "Add Spare Part"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}

export default Inventory;
