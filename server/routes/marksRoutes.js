import express from "express";
import StudentMarks from "../models/StudentMarks.js";
import { authenticateToken } from "./authRoutes.js";

const router = express.Router();

/**
 * TEACHER: Add / Update Student Marks
 */
router.post("/update", authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    const role = (user.role || "").toLowerCase();

    if (role !== "teacher") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { studentId, test1, test2 } = req.body;

    if (!studentId) {
      return res.status(400).json({ message: "Student ID is required" });
    }

    let marks = await StudentMarks.findOne({ studentId });

    if (marks) {
      marks.test1 = test1;
      marks.test2 = test2;
      marks.updatedAt = Date.now();
      await marks.save();
    } else {
      marks = await StudentMarks.create({
        studentId,
        test1,
        test2
      });
    }

    return res.json({
      message: "Marks updated successfully",
      marks
    });
  } catch (error) {
    console.error("Update marks error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * STUDENT / PARENT: View Marks (Read-only)
 */
router.get("/view/:studentId", authenticateToken, async (req, res) => {
  try {
    const { studentId } = req.params;
    const user = req.user;
    const role = (user.role || "").toLowerCase();
    const userId = String(user.id || user._id);

    // Student can view only their own marks
    if (role === "student" && userId !== studentId) {
      return res.status(403).json({ message: "Access denied" });
    }

    const marks = await StudentMarks.findOne({ studentId });

    if (!marks) {
      return res.status(404).json({ message: "Marks not found" });
    }

    return res.json(marks);
  } catch (error) {
    console.error("View marks error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
