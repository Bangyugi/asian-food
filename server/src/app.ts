import express from "express";
import cors from "cors";
import { authRoutes } from "./features/auth";
import { usersRoutes } from "./features/users";
import { menuRoutes, adminMenuRoutes } from "./features/menu";
import { ordersRoutes, adminOrdersRoutes } from "./features/orders";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
// Đăng ký route cho menu
// Đăng ký route Menu
if (menuRoutes) {
  app.use("/api/dishes", menuRoutes);
  console.log("✅ Route /api/dishes đã được đăng ký thành công");
} else {
  console.error("❌ LỖI: menuRoutes bị undefined, không thể đăng ký!");
}

// Register orders routes
app.use("/api/orders", ordersRoutes);

// Register admin routes
app.use("/api/admin", adminOrdersRoutes);
app.use("/api/admin", adminMenuRoutes);

export default app;
