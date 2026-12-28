import express from "express";
import {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser,
} from "../controllers/userController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every route below requires a logged-in admin
router.use(protect, authorizeRoles("admin"));

router.route("/").get(getUsers).post(createUser);
router.route("/:id").get(getUserById).put(updateUser).delete(deleteUser);
router.route("/:id/status").patch(toggleUserStatus).put(toggleUserStatus);  //change active status

export default router;
