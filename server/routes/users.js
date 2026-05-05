import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { Course } from "../models/Course.js";

const router = express.Router();

// Get user profile
router.get("/profile", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user.toJSON());
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// Update user profile
router.put("/profile", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const { name, preferences } = req.body;
    user.name = name || user.name;
    user.preferences = { ...user.preferences, ...preferences };
    user.updatedAt = new Date();

    await user.save();

    res.json({
      message: "Profile updated successfully",
      user: user.toJSON(),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// Track study time in seconds; optionally by course
router.post("/track-time", authenticateToken, async (req, res) => {
  try {
    const { seconds, courseId, contentId } = req.body;
    const incSecondsRaw = Number(seconds);
    const incSeconds = Number.isFinite(incSecondsRaw) ? incSecondsRaw : 0;
    if (incSeconds < 0) {
      return res.status(400).json({ error: "Invalid seconds" });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const progress = user.progress || {};
    const totalHours = progress.hoursLearned || 0;
    const dailySeconds = progress.dailySeconds || {};
    const byCourse = progress.byCourse || {};
    const byContent = progress.byContent || {};

    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;

    // Normalize IDs to strings for consistent storage
    const courseIdStr = courseId ? String(courseId) : null;
    const contentIdStr = contentId ? String(contentId) : null;

    if (incSeconds > 0) {
      dailySeconds[key] = (dailySeconds[key] || 0) + incSeconds;
      if (courseIdStr) {
        byCourse[courseIdStr] = (byCourse[courseIdStr] || 0) + incSeconds;
      }
    }
    
    // Always mark content as opened if contentId is provided, even if seconds is 0
    if (contentIdStr) {
      const existing = byContent[contentIdStr] || { seconds: 0, opened: false, lastAt: null };
      byContent[contentIdStr] = {
        seconds: Math.max(0, (existing.seconds || 0) + incSeconds),
        opened: true, // Always mark as opened when tracking
        lastAt: new Date().toISOString()
      };
    }

    progress.dailySeconds = dailySeconds;
    progress.byCourse = byCourse;
    progress.byContent = byContent;
    progress.hoursLearned = totalHours + (incSeconds > 0 ? incSeconds / 3600 : 0);
    user.progress = progress;
    
    // Mark the progress field as modified for Mongoose to save it properly
    // This is required for Schema.Types.Mixed fields
    user.markModified('progress');
    
    await user.save();

    res.json({ 
      message: "Time tracked", 
      progress: {
        byContent: byContent[contentIdStr] || null,
        byCourse: courseIdStr ? byCourse[courseIdStr] || 0 : null
      }
    });
  } catch (error) {
    console.error("Track time error:", error);
    res.status(500).json({ error: "Failed to track time", details: error.message });
  }
});

// Get students (for teachers)
router.get("/students", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "Access denied" });
    }

    const students = await User.find({ role: "student" });
    res.json(students.map((student) => student.toJSON()));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// Get leaderboard data (accessible to all authenticated users)
router.get("/leaderboard", authenticateToken, async (req, res) => {
  try {
    // Get students with minimal data needed for leaderboard
    const students = await User.find(
      { role: "student" },
      { name: 1, avatar: 1, email: 1 } // Only return necessary fields
    );

    res.json({
      success: true,
      students: students.map((student) => student.toJSON()),
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch leaderboard data" });
  }
});

// Get teacher analytics (courses, students, performance)
router.get("/teacher-analytics", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get teacher's courses with populated students
    const courses = await Course.find({ teacherId: req.user._id }).populate({
      path: 'students',
      select: 'name learningRate achievements progress'
    });

    const allStudents = courses.flatMap(course => course.students || []);
    const uniqueStudents = allStudents.filter((student, index, self) => 
      student && index === self.findIndex(s => s && s._id && s._id.toString() === student._id.toString())
    );

    // Calculate average performance based on learning rate and assignment completion
    let totalPerformance = 0;
    let studentCount = 0;

    uniqueStudents.forEach(student => {
      const learningRate = student.learningRate || 0;
      const completedAssignments = student.achievements?.filter(a => a.status === 'complete').length || 0;
      const totalAssignments = student.achievements?.length || 1; // avoid division by zero
      
      // Weight: 70% learning rate + 30% assignment completion rate
      const assignmentRate = (completedAssignments / totalAssignments) * 100;
      const performance = (learningRate * 0.7) + (assignmentRate * 0.3);
      
      totalPerformance += performance;
      studentCount++;
    });

    const averagePerformance = studentCount > 0 ? Math.round(totalPerformance / studentCount) : 0;

    // Build comprehensive student data for analytics
    const detailedStudents = uniqueStudents.map(s => {
      const achievements = s.achievements || [];
      const progress = s.progress || {};
      const byCourse = progress.byCourse || {};
      const byContent = progress.byContent || {};
      
      // Calculate course-specific data
      const courseStats = courses.map(course => {
        // Handle both populated and non-populated students
        const studentIds = course.students.map(st => 
          typeof st === 'object' ? st._id?.toString() : st.toString()
        );
        const isEnrolled = studentIds.includes(s._id.toString());
        if (!isEnrolled) return null;
        
        const courseAssignments = achievements.filter(a => a.courseId?.toString() === course._id.toString());
        const completedAssignments = courseAssignments.filter(a => 
          a.status === 'complete' || a.status === 'graded' || a.status === 'submitted'
        );
        
        // Count content viewed for this course
        const courseContent = (course.content || []).filter(c => c.kind !== 'quiz');
        const contentViewed = courseContent.filter(c => {
          const cp = byContent[c._id?.toString()];
          return cp && (cp.opened || (cp.seconds || 0) > 0);
        });
        
        // Count quizzes attempted
        const quizzes = (course.content || []).filter(c => c.kind === 'quiz');
        const quizAttempts = (course.quizAttempts || []).filter(qa => {
          if (!qa || !qa.studentId) return false;
          // quizAttempts.studentId is stored as ObjectId string in the database
          const qaStudentId = qa.studentId.toString();
          return qaStudentId === s._id.toString();
        });
        
        return {
          courseId: course._id.toString(),
          courseTitle: course.title,
          assignments: {
            total: courseAssignments.length,
            completed: completedAssignments.length,
            completionRate: courseAssignments.length > 0 
              ? Math.round((completedAssignments.length / courseAssignments.length) * 100) 
              : 0,
            list: courseAssignments.map(a => ({
              title: a.title,
              status: a.status,
              dueDate: a.dueDate,
              subject: a.subject
            }))
          },
          content: {
            total: courseContent.length,
            viewed: contentViewed.length,
            viewRate: courseContent.length > 0 
              ? Math.round((contentViewed.length / courseContent.length) * 100) 
              : 0,
            timeSpent: courseContent.reduce((sum, c) => {
              const cp = byContent[c._id?.toString()];
              return sum + (cp?.seconds || 0);
            }, 0) // in seconds
          },
          quizzes: {
            total: quizzes.length,
            attempted: quizAttempts.length,
            averageScore: quizAttempts.length > 0
              ? Math.round(quizAttempts.reduce((sum, qa) => sum + (qa.score || 0), 0) / quizAttempts.length)
              : 0,
            attempts: quizAttempts.map(qa => ({
              score: qa.score,
              totalQuestions: qa.totalQuestions,
              completedAt: qa.completedAt
            }))
          },
          studyTime: byCourse[course._id.toString()] || 0 // in seconds
        };
      }).filter(Boolean);

      return {
        studentId: s._id.toString(),
        name: s.name,
        email: s.email,
        studentCode: s.studentCode || null,
        overall: {
          learningRate: s.learningRate || 0,
          totalAssignments: achievements.length,
          completedAssignments: achievements.filter(a => 
            a.status === 'complete' || a.status === 'graded' || a.status === 'submitted'
          ).length,
          totalStudyHours: (progress.hoursLearned || 0),
          enrolledCourses: courseStats.length
        },
        courses: courseStats,
        recentActivity: {
          lastLogin: s.updatedAt || s.createdAt,
          recentAssignments: achievements
            .filter(a => a.status === 'pending')
            .sort((a, b) => new Date(b.dueDate || 0) - new Date(a.dueDate || 0))
            .slice(0, 5)
            .map(a => ({
              title: a.title,
              dueDate: a.dueDate,
              status: a.status
            }))
        },
        engagement: {
          averageCompletionRate: courseStats.length > 0
            ? Math.round(courseStats.reduce((sum, cs) => 
                sum + cs.assignments.completionRate + cs.content.viewRate, 0) / (courseStats.length * 2))
            : 0,
          totalQuizzesAttempted: courseStats.reduce((sum, cs) => sum + cs.quizzes.attempted, 0),
          averageQuizScore: courseStats.reduce((sum, cs) => {
            const attempts = cs.quizzes.attempts || [];
            const avg = attempts.length > 0
              ? attempts.reduce((s, q) => s + (q.score || 0), 0) / attempts.length
              : 0;
            return sum + avg;
          }, 0) / Math.max(courseStats.length, 1)
        }
      };
    });

    res.json({
      totalStudents: uniqueStudents.length,
      totalCourses: courses.length,
      averagePerformance,
      timestamp: new Date().toISOString(),
      students: detailedStudents
    });
  } catch (error) {
    console.error("Teacher analytics error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// Link parent to child by student code
router.post("/link-child", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "parent") {
      return res.status(403).json({ error: "Only parents can link children" });
    }

    const { studentCode } = req.body;
    if (!studentCode) {
      return res.status(400).json({ error: "Student code is required" });
    }

    // Find student by student code
    const student = await User.findOne({ studentCode, role: "student" });
    if (!student) {
      return res.status(404).json({ error: "Student not found with this code" });
    }

    // Get parent user
    const parent = await User.findById(req.user._id);
    if (!parent) {
      return res.status(404).json({ error: "Parent not found" });
    }

    // Check if already linked
    if (parent.children.includes(student._id)) {
      return res.status(400).json({ error: "Child already linked" });
    }

    // Link child to parent
    parent.children.push(student._id);
    await parent.save();

    res.json({ 
      message: "Child linked successfully", 
      child: student.toJSON() 
    });
  } catch (error) {
    console.error("Link child error:", error);
    res.status(500).json({ error: "Failed to link child" });
  }
});

// Get parent's children details
router.get("/children", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "parent") {
      return res.status(403).json({ error: "Only parents can access this" });
    }

    const parent = await User.findById(req.user._id).populate({
      path: 'children',
      select: 'name email studentCode avatar learningRate progress achievements enrolledCourses',
      populate: {
        path: 'enrolledCourses',
        select: 'title teacherId content quizAttempts', // Include content and quizAttempts for progress calculation
        populate: {
          path: 'teacherId',
          select: 'name email avatar'
        }
      }
    });

    if (!parent) {
      return res.status(404).json({ error: "Parent not found" });
    }

    res.json(parent.children || []);
  } catch (error) {
    console.error("Get children error:", error);
    res.status(500).json({ error: "Failed to fetch children" });
  }
});

// Get teachers for a specific child (for parent messaging)
router.get("/children/:childId/teachers", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "parent") {
      return res.status(403).json({ error: "Only parents can access this" });
    }

    const { childId } = req.params;

    // Verify this child belongs to the parent
    const parent = await User.findById(req.user._id);
    if (!parent || !parent.children.includes(childId)) {
      return res.status(403).json({ error: "Unauthorized access to this child" });
    }

    // Get child's enrolled courses and their teachers
    const student = await User.findById(childId).populate({
      path: 'enrolledCourses',
      select: 'title teacherId',
      populate: {
        path: 'teacherId',
        select: 'name email avatar'
      }
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    // Extract unique teachers
    const teachers = [];
    const teacherIds = new Set();

    student.enrolledCourses.forEach(course => {
      if (course.teacherId && !teacherIds.has(course.teacherId._id.toString())) {
        teacherIds.add(course.teacherId._id.toString());
        teachers.push({
          ...course.teacherId.toJSON(),
          courses: [{ _id: course._id, title: course.title }]
        });
      } else if (course.teacherId) {
        // Add course to existing teacher
        const teacher = teachers.find(t => t._id.toString() === course.teacherId._id.toString());
        if (teacher) {
          teacher.courses.push({ _id: course._id, title: course.title });
        }
      }
    });

    res.json(teachers);
  } catch (error) {
    console.error("Get teachers error:", error);
    res.status(500).json({ error: "Failed to fetch teachers" });
  }
});

export default router;
