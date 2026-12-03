
import React, { useEffect, useState } from "react";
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
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiUsers,
  FiPhone,
  FiMail,
} from "react-icons/fi";

const API = "http://127.0.0.1:8000/api/suppliers/";

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    name: "",
    phone: "",
    email: "",
    address: "",
  };

  const [form, setForm] = useState(emptyForm);

  const fetchSuppliers = async () => {
    try {
      const response = await axios.get(API);
      setSuppliers(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (error) {
      console.error("Could not load suppliers:", error);
      alert("Could not load suppliers. Please check the backend.");
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const filteredSuppliers = suppliers.filter((supplier) =>
    `${supplier.name} ${supplier.phone} ${supplier.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (supplier) => {
    setEditingId(supplier.id);
    setForm({
      name: supplier.name || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
    });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      if (editingId) {
        await axios.put(`${API}${editingId}/`, form);
        alert("Supplier updated successfully!");
      } else {
        await axios.post(API, form);
        alert("Supplier added successfully!");
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      fetchSuppliers();
    } catch (error) {
      console.error("Supplier save failed:", error.response?.data || error);
      alert("Could not save supplier. Please check the details.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this supplier?"
    );

    if (!confirmed) return;

    try {
      await axios.delete(`${API}${id}/`);
      alert("Supplier deleted successfully!");
      fetchSuppliers();
    } catch (error) {
      console.error("Supplier delete failed:", error.response?.data || error);
      alert("Could not delete supplier. It may be linked to spare parts.");
    }
  };

  return (
    <div className="inventory-page">
      <div className="inventory-heading">
        <div>
          <h2>Suppliers</h2>
          <p>Manage your spare parts suppliers and contact information.</p>
        </div>

        <Button className="add-part-btn" onClick={openAddModal}>
          <FiPlus /> Add Supplier
        </Button>
      </div>

      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="inventory-stat">
            <Card.Body>
              <div className="d-flex align-items-center gap-3">
                <div className="stat-icon">
                  <FiUsers />
                </div>
                <div>
                  <p>Total Suppliers</p>
                  <h3>{suppliers.length}</h3>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="inventory-table-card">
        <Card.Body>
          <div className="inventory-toolbar">
            <div>
              <h5>Supplier Directory</h5>
              <p>All registered suppliers</p>
            </div>

            <div className="inventory-search">
              <FiSearch />
              <Form.Control
                placeholder="Search suppliers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-responsive">
            <Table hover className="inventory-table align-middle">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Address</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredSuppliers.length > 0 ? (
                  filteredSuppliers.map((supplier) => (
                    <tr key={supplier.id}>
                      <td className="fw-semibold">{supplier.name}</td>
                      <td>
                        <FiPhone className="me-2" />
                        {supplier.phone || "-"}
                      </td>
                      <td>
                        <FiMail className="me-2" />
                        {supplier.email || "-"}
                      </td>
                      <td>{supplier.address || "-"}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <Button
                            size="sm"
                            variant="light"
                            onClick={() => openEditModal(supplier)}
                            title="Edit supplier"
                          >
                            <FiEdit2 />
                          </Button>

                          <Button
                            size="sm"
                            variant="light"
                            className="text-danger"
                            onClick={() => handleDelete(supplier.id)}
                            title="Delete supplier"
                          >
                            <FiTrash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-4">
                      No suppliers found.
                    </td>
                  </tr>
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
      >
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>
              {editingId ? "Edit Supplier" : "Add New Supplier"}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Supplier Name *</Form.Label>
              <Form.Control
                required
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Enter supplier name"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Phone Number</Form.Label>
              <Form.Control
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                placeholder="Enter phone number"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Email Address</Form.Label>
              <Form.Control
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="Enter email address"
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>Address</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
                placeholder="Enter supplier address"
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
              {editingId ? "Update Supplier" : "Save Supplier"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default Suppliers;
