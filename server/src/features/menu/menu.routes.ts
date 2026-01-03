import { Router } from "express";
import { menuController } from "./menu.controller";
import { menuAdminController } from "./menu.admin.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { adminAuthMiddleware } from "../../middleware/adminAuth.middleware";

const router = Router();

// GET /api/dishes - Get all dishes (optionally filtered by category)
router.get("/", (req, res) => menuController.getDishes(req, res));

// GET /api/dishes/:id - Get a specific dish by ID
router.get("/:id", (req, res) => menuController.getDishById(req, res));

// Admin routes for dish management
const adminRouter = Router();

// POST /api/admin/dishes - Create a new dish (Admin only)
adminRouter.post("/dishes", authMiddleware, adminAuthMiddleware, (req, res) =>
  menuAdminController.createDish(req, res)
);

// PUT /api/admin/dishes/:id - Update a dish (Admin only)
adminRouter.put(
  "/dishes/:id",
  authMiddleware,
  adminAuthMiddleware,
  (req, res) => menuAdminController.updateDish(req, res)
);

// DELETE /api/admin/dishes/:id - Delete a dish (Admin only)
adminRouter.delete(
  "/dishes/:id",
  authMiddleware,
  adminAuthMiddleware,
  (req, res) => menuAdminController.deleteDish(req, res)
);

// PATCH /api/admin/dishes/:id/availability - Toggle dish availability (Admin only)
adminRouter.patch(
  "/dishes/:id/availability",
  authMiddleware,
  adminAuthMiddleware,
  (req, res) => menuAdminController.toggleAvailability(req, res)
);

export default router;
export { adminRouter as adminMenuRoutes };
