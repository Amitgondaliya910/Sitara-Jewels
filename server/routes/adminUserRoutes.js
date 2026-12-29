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
import validate from "../middleware/validate.js";
import {
    createUserSchema,
    updateUserSchema,
    toggleUserStatusSchema,
} from "../validators/userValidation.js";

const router = express.Router();

// Every route below requires a logged-in admin
router.use(protect, authorizeRoles("admin"));

router.route("/").get(getUsers).post(validate(createUserSchema), createUser);
router.route("/:id").get(getUserById).put(validate(updateUserSchema), updateUser).delete(deleteUser);
router
    .route("/:id/status")
    .patch(validate(toggleUserStatusSchema), toggleUserStatus)
    .put(validate(toggleUserStatusSchema), toggleUserStatus);  //change active status

export default router;
