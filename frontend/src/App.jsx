
import { useEffect, useState } from "react";
import Inventory from "./pages/Inventory.jsx";
import Orders from "./pages/Orders.jsx";
import Customers from "./pages/Customers.jsx";
import Suppliers from "./pages/Suppliers.jsx";
import AIAssistant from "./pages/AIAssistant.jsx";
import axios from "axios";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Spinner,
} from "react-bootstrap";
import {
  BsCarFrontFill,
  BsBoxSeam,
  BsPeople,
  BsCartCheck,
  BsTruck,
  BsRobot,
  BsSearch,
  BsBell,
  BsArrowUpRight,
} from "react-icons/bs";
import "./App.css";

const API = "http://127.0.0.1:8000/api";

function App() {
  const [stats, setStats] = useState({
    total_parts: 0,
    total_suppliers: 0,
    total_customers: 0,
    total_orders: 0,
    low_stock: 0,
  });

  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [activePage, setActivePage] = useState("Overview");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsResponse, partsResponse] = await Promise.all([
          axios.get(`${API}/dashboard/`),
          axios.get(`${API}/parts/`),
        ]);

        setStats(statsResponse.data);
        setParts(
          Array.isArray(partsResponse.data)
            ? partsResponse.data
            : partsResponse.data.results || []
        );
        setConnected(true);
      } catch (error) {
        console.error("API connection failed:", error);
        setConnected(false);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const navigation = [
    { name: "Overview", icon: <BsCarFrontFill /> },
    { name: "Inventory", icon: <BsBoxSeam /> },
    { name: "Orders", icon: <BsCartCheck /> },
    { name: "Suppliers", icon: <BsTruck /> },
    { name: "Customers", icon: <BsPeople /> },
    { name: "AI Assistant", icon: <BsRobot /> },
  ];

  const cards = [
    { title: "Total Spare Parts", value: stats.total_parts, icon: <BsBoxSeam />, color: "blue" },
    { title: "Total Suppliers", value: stats.total_suppliers, icon: <BsTruck />, color: "purple" },
    { title: "Total Customers", value: stats.total_customers, icon: <BsPeople />, color: "orange" },
    { title: "Total Orders", value: stats.total_orders, icon: <BsCartCheck />, color: "green" },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><BsCarFrontFill /></div>
          <div>
            <h5>MAHESH</h5>
            <span>AUTOMOTIVE</span>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <div className="navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activePage === item.name ? "active" : ""}`}
              onClick={() => setActivePage(item.name)}
            >
              {item.icon}
              <span>{item.name}</span>
              {item.name === "AI Assistant" && <span className="ai-dot" />}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="help-card">
            <BsRobot size={22} />
            <h6>Need assistance?</h6>
            <p>Your automotive AI assistant is ready.</p>
            <Button onClick={() => setActivePage("AI Assistant")}>
              Ask AI <BsArrowUpRight />
            </Button>
          </div>

          <div className="profile">
            <div className="profile-avatar">MJ</div>
            <div>
              <strong>Mahesh Automotive</strong>
              <small>Administrator</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{activePage}</strong>
          </div>

          <div className="top-actions">
            <div className={`connection ${connected ? "online" : "offline"}`}>
              <span />
              {connected ? "System connected" : "Backend offline"}
            </div>
            <button className="icon-button"><BsBell /></button>
            <div className="profile-avatar small-avatar">MJ</div>
          </div>
        </header>

        <Container fluid className="dashboard-area">
          {activePage === "Overview" ? (
            <>
              <section className="welcome-section">
                <div>
                  <span className="eyebrow">BUSINESS OVERVIEW</span>
                  <h1>Good day, Mahesh <span>✦</span></h1>
                  <p>Here's what's happening with your automotive business today.</p>
                </div>
                <div className="welcome-art">
                  <BsCarFrontFill />
                  <div className="art-circle" />
                </div>
              </section>

              <div className="section-title">
                <div>
                  <h4>Business at a glance</h4>
                  <p>Your key business numbers in one place.</p>
                </div>
              </div>

              <Row className="g-3">
                {cards.map((card) => (
                  <Col xs={12} sm={6} xl={3} key={card.title}>
                    <Card className="stat-card">
                      <Card.Body>
                        <div className={`stat-icon ${card.color}`}>{card.icon}</div>
                        <p>{card.title}</p>
                        <h2>{loading ? <Spinner size="sm" /> : card.value}</h2>
                        <span className="stat-note">Current records</span>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>

              <Row className="g-3 mt-2">
                <Col lg={8}>
                  <Card className="content-card h-100">
                    <Card.Body>
                      <div className="card-heading">
                        <div>
                          <h5>Recently added parts</h5>
                          <p>Your latest inventory records</p>
                        </div>
                        <Button variant="light" onClick={() => setActivePage("Inventory")}>
                          View inventory <BsArrowUpRight />
                        </Button>
                      </div>

                      {loading ? (
                        <div className="loading-state"><Spinner /> Loading parts...</div>
                      ) : parts.length === 0 ? (
                        <div className="empty-state">
                          <BsBoxSeam />
                          <p>No spare parts found. Add inventory through the backend admin.</p>
                        </div>
                      ) : (
                        <div className="parts-list">
                          {parts.slice(0, 5).map((part) => (
                            <div className="part-row" key={part.id}>
                              <div className="part-icon"><BsBoxSeam /></div>
                              <div className="part-details">
                                <strong>{part.name}</strong>
                                <small>{part.category} · {part.compatible_vehicle}</small>
                              </div>
                              <div className="part-stock">
                                <strong>₹{part.price}</strong>
                                <small>{part.stock_quantity} in stock</small>
                              </div>
                              <Badge bg={part.stock_quantity <= 5 ? "warning" : "success"}>
                                {part.stock_quantity <= 5 ? "Low stock" : "Available"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>

                <Col lg={4}>
                  <Card className="ai-card h-100">
                    <Card.Body>
                      <div className="ai-symbol"><BsRobot /></div>
                      <span className="eyebrow">YOUR AI PARTNER</span>
                      <h4>Meet your automotive assistant.</h4>
                      <p>Ask about spare parts, inventory, stock availability and business information.</p>
                      <Button onClick={() => setActivePage("AI Assistant")}>
                        Explore AI assistant <BsArrowUpRight />
                      </Button>
                      <div className="ai-decoration">AI</div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              <Row className="g-3 mt-2">
                <Col md={6}>
                  <Card className="quick-card">
                    <Card.Body>
                      <div className="quick-icon"><BsSearch /></div>
                      <div>
                        <h6>Inventory management</h6>
                        <p>Review and manage your spare parts.</p>
                      </div>
                      <Button variant="light" onClick={() => setActivePage("Inventory")}>Open</Button>
                    </Card.Body>
                  </Card>
                </Col>

                <Col md={6}>
                  <Card className="quick-card">
                    <Card.Body>
                      <div className="quick-icon purple"><BsCartCheck /></div>
                      <div>
                        <h6>Order management</h6>
                        <p>Keep track of customer orders.</p>
                      </div>
                      <Button variant="light" onClick={() => setActivePage("Orders")}>Open</Button>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </>

          ) : activePage === "Inventory" ? (
  <Inventory />
) : activePage === "Orders" ? (
  <Orders />
) : activePage === "Customers" ? (
  <Customers />
) : activePage === "Suppliers" ? (
  <Suppliers />
) : activePage === "AI Assistant" ? (
  <AIAssistant />
) : (
            <section className="placeholder-page">
              <span className="eyebrow">MAHESH AUTOMOTIVE</span>
              <h2>{activePage}</h2>
              <p>
                This section is the next part of our application. We'll build
                it step by step.
              </p>

              {activePage === "AI Assistant" && (
                <div className="coming-ai">
                  <BsRobot />
                  <h4>Automotive AI Assistant</h4>
                  <p>LangGraph + Groq integration will be connected here.</p>
                </div>
              )}

              <Button onClick={() => setActivePage("Overview")}>
                Back to overview
              </Button>
            </section>
          )}

        </Container>
      </main>
    </div>
  );
}

export default App;
