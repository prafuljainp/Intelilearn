import express from "express";
import { authenticateToken } from "../middleware/auth.js";
import { Course } from "../models/Course.js";
import { User } from "../models/User.js"; // Assuming you have a User model for student data
import multer from 'multer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Setup multer storage for uploads
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const uploadsDir = join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeName = (file.originalname || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, uniqueSuffix + '-' + safeName);
  }
});
const upload = multer({ storage });

// Get all courses
router.get("/", authenticateToken, async (req, res) => {
  try {
    let userCourses = [];

    if (req.user.role === "teacher") {
      userCourses = await Course.find({ teacherId: req.user._id });
    } else if (req.user.role === "student") {
      // For students, include content and quizAttempts for progress calculation
      userCourses = await Course.find({ students: req.user._id }).select(
        'title description teacherId students content quizAttempts sessions assignments createdAt updatedAt'
      );
    }

    res.json(userCourses);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch courses" });
  }
});

// Student self-join using auth and a courseId
router.post("/:id/join", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ error: "Only students can join courses" });
    }
    const courseId = req.params.id;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: "Course not found" });

    const studentId = req.user._id;
    if (!course.students.includes(studentId.toString())) {
      course.students.push(studentId);
      await course.save();
      
      // Update student's enrolledCourses
      let student = await User.findById(studentId);
      if (!student.enrolledCourses.includes(courseId.toString())) {
        student.enrolledCourses.push(courseId);
        await student.save();
      }
      
      // Update teacher's students list
      let teacher = await User.findById(course.teacherId);
      if (!teacher.students.includes(studentId.toString())) {
        teacher.students.push(studentId);
        await teacher.save();
      }
    }

    res.json({ message: "Joined course successfully", course });
  } catch (error) {
    console.error("Error joining course:", error);
    res.status(500).json({ error: "Failed to join course" });
  }
});

// Create course (teachers only)
router.post("/", authenticateToken, upload.single("file"), async (req, res) => {
  try {
    if (req.user.role !== "teacher") return res.status(403).json({ error: "Only teachers can create courses" });

    const { title, description, category, url } = req.body;
    const newCourse = new Course({
      title,
      description,
      category,
      teacherId: req.user._id,
      content: [],
    });

    // if file uploaded, save relative URL; else if url provided, use that; else leave empty
    if (req.file) {
      // Store relative URL for flexibility across environments
      newCourse.image = `/uploads/${req.file.filename}`;
    } else if (url) {
      newCourse.image = url;
    }

    await newCourse.save();
    res.status(201).json({ course: newCourse });
  } catch (err) {
    console.error("Create course error:", err);
    res.status(500).json({ error: "Failed to create course" });
  }
});

// Get course by ID
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate({
      path: 'students',
      select: 'name email studentCode role',
    });
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    // Check if user has access to this course
    const hasAccess =
      (req.user.role === "teacher" && course.teacherId.toString() === req.user._id.toString()) ||
      (req.user.role === "student" && course.students.map((s)=>s._id ? s._id.toString() : s.toString()).includes(req.user._id.toString()));

    if (!hasAccess) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json(course);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch course" });
  }
});

// Schedule a session (class) under a course (teachers only)
router.post('/:id/sessions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can schedule sessions' });
    }
    const courseId = req.params.id;
    const { topic, agenda, startAt, durationMinutes, meetingLink } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can schedule sessions' });
    }
    const session = { topic, agenda, startAt, durationMinutes, meetingLink };
    course.sessions.push(session);
    await course.save();
    res.status(201).json({ message: 'Session scheduled', course });
  } catch (error) {
    console.error('Schedule session error:', error);
    res.status(500).json({ error: 'Failed to schedule session' });
  }
});
//submit assignments
router.post(
  "/submit/:id",
  authenticateToken,
  async (req, res) => {
    try {
      const assignmentId=req.params.id;
      const id=req.user._id;
      let user=await User.findOne({_id:id});
      user.achievements.map((e)=>{
        if(e.assignmentId===assignmentId){
          e.status="complete"
          user.learningRate=Math.min(100,user.learningRate+1);
          // increment hours learned baseline (e.g., +1 hour per submission)
          const currentHours = (user.progress && user.progress.hoursLearned) ? user.progress.hoursLearned : 0;
          user.progress = { ...(user.progress || {}), hoursLearned: currentHours + 1 };
        }
      })

      user.markModified('achievements');
      user.markModified('progress'); // Mark progress as modified for Mongoose
      await user.save();
      res.json({ message: "Assignment submitted successfully"});
    } catch (error) {
      console.error("Submit assignment error:", error);
      res.status(500).json({ error: "Failed to submit assignment" });
    }
  }
);

router.post("/:id/add-student", authenticateToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    const { studentId, studentCode } = req.body;

    // Only teachers can add students
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: "Course not found" });

    if (course.teacherId.toString() !== req.user._id.toString())
      return res
        .status(403)
        .json({ error: "Only the course teacher can add students" });

    let resolvedStudentId = studentId;
    if (!resolvedStudentId && studentCode) {
      const studentByCode = await User.findOne({ studentCode, role: "student" });
      if (!studentByCode) return res.status(404).json({ error: "Student not found for code" });
      resolvedStudentId = studentByCode._id;
    }

    if (!resolvedStudentId) return res.status(400).json({ error: "studentId or studentCode required" });

    if (!course.students.includes(resolvedStudentId.toString())) {
      course.students.push(resolvedStudentId);
      await course.save();
      
      // Update student's enrolledCourses
      let student = await User.findById(resolvedStudentId);
      if (!student.enrolledCourses.includes(courseId.toString())) {
        student.enrolledCourses.push(courseId);
        await student.save();
      }

      // Update teacher's students list
      let teacher = await User.findById(course.teacherId);
      if (!teacher.students.includes(resolvedStudentId.toString())) {
        teacher.students.push(resolvedStudentId);
        await teacher.save();
      }
    }


    res.json({ message: "Student added successfully", course });
  } catch (error) {
    console.error("Error adding student:", error);
    res.status(500).json({ error: "Failed to add student" });
  }
});

// Add assignment to course
router.post("/:id/add-assignment", authenticateToken, async (req, res) => {
  try {
    const courseId = req.params.id;
    const { title, description, dueDate, points } = req.body;
    const id = uuidv4();

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: "Course not found" });

    if (course.teacherId.toString() !== req.user._id.toString())
      return res
        .status(403)
        .json({ error: "Only the course teacher can add assignments" });

    const newAssignment = {
      id,
      title,
      description,
      dueDate,
      points,
    };

    course.assignments.push(newAssignment);
    await course.save();

    let x = await User.find({ _id: { $in: course.students } });
    console.log(x);
    let y = await Course.findById(courseId);
    if (!y){
      throw new Error("Course invalid");
    }

    x.forEach((student) => {
      student.achievements.push({
        title:title,
        courseId: courseId,
        courseTitle: y.title,
        assignmentId:id,
        description:description,
        dueDate:dueDate,
        status: "pending",
        attempts: 1,
      });
      student.save();
    });

    res.json({ message: "Assignment added successfully", course });
  } catch (error) {
    console.error("Error adding assignment:", error);
    res.status(500).json({ error: "Failed to add assignment" });
  }
});

// Add content item to a course (teachers only)
router.post('/:id/content', authenticateToken, upload.single("file"), async (req, res) => {
  try {
    if (req.user.role !== 'teacher') return res.status(403).json({ error: "Only teachers can add content" });

    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: "Course not found" });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Only course owner can add content" });
    }

    const { kind, title, description, url } = req.body;
    const item = { kind, title, description };

    // prefer uploaded file if present; else use provided url; else allow empty (no compulsory field)
    if (req.file) {
      // Store relative URL for flexibility across environments
      item.url = `/uploads/${req.file.filename}`;
      item.originalName = req.file.originalname;
    } else if (url) {
      item.url = url;
    }

    course.content = course.content || [];
    course.content.push(item);
    await course.save();

    res.status(201).json({ message: "Content added", course });
  } catch (err) {
    console.error("Add content error:", err);
    res.status(500).json({ error: "Failed to add content" });
  }
});

// Upload a file as course content (teachers only)
router.post('/:id/content/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can upload content' });
    }
    const courseId = req.params.id;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can upload content' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Store relative URL - more flexible for different environments
    const fileUrl = `/uploads/${req.file.filename}`;
    
    console.log('File uploaded:', {
      originalName: req.file.originalname,
      filename: req.file.filename,
      url: fileUrl,
      size: req.file.size
    });
    const original = req.file.originalname || '';
    const lower = original.toLowerCase();
    let kind = 'link';
    if (lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogg')) kind = 'video';
    if (lower.endsWith('.pdf')) kind = 'pdf';

    const title = req.body.title || original;
    const description = req.body.description || '';

    const item = { kind, title, description, url: fileUrl };
    course.content.push(item);
    await course.save();

    res.status(201).json({ message: 'File uploaded', url: fileUrl, kind, course });
  } catch (error) {
    console.error('Upload content error:', error);
    res.status(500).json({ error: 'Failed to upload content' });
  }
});

// Update a content item (teachers only)
router.put('/:id/content/:contentId', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can update content' });
    }
    const courseId = req.params.id;
    const contentId = req.params.contentId;
    const { kind, title, description, url, questions } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can update content' });
    }
    const content = course.content.id(contentId);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    if (kind) content.kind = kind;
    if (title !== undefined) content.title = title;
    if (description !== undefined) content.description = description;
    if (url !== undefined) content.url = url;
    if (questions !== undefined) content.questions = questions;
    await course.save();
    res.json({ message: 'Content updated', course });
  } catch (error) {
    console.error('Update content error:', error);
    res.status(500).json({ error: 'Failed to update content' });
  }
});

// Delete a content item (teachers only)
router.delete('/:id/content/:contentId', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can delete content' });
    }
    const courseId = req.params.id;
    const contentId = req.params.contentId;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can delete content' });
    }
    const content = course.content.id(contentId);
    if (!content) return res.status(404).json({ error: 'Content not found' });
    content.deleteOne();
    await course.save();
    res.json({ message: 'Content deleted', course });
  } catch (error) {
    console.error('Delete content error:', error);
    res.status(500).json({ error: 'Failed to delete content' });
  }
});
// Generate AI quiz questions from content
router.post('/:id/generate-quiz', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Only teachers can generate quizzes' });
    }
    const courseId = req.params.id;
    const { contentId, numQuestions = 5 } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can generate quizzes' });
    }

    const content = course.content.id(contentId);
    if (!content) return res.status(404).json({ error: 'Content not found' });

    // Generate AI questions based on content
    const questions = await generateQuizQuestions(content, numQuestions);
    
    // Update the content with generated questions
    content.questions = questions;
    await course.save();

    res.json({ message: 'Quiz generated successfully', questions });
  } catch (error) {
    console.error('Generate quiz error:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
});

// Submit quiz answers and get score
router.post('/:id/submit-quiz', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Only students can submit quizzes' });
    }
    const courseId = req.params.id;
    const { contentId, answers } = req.body;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });

    // Check if student is enrolled
    if (!course.students.includes(req.user._id)) {
      return res.status(403).json({ error: 'You are not enrolled in this course' });
    }

    const content = course.content.id(contentId);
    if (!content || content.kind !== 'quiz') {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    // Calculate score
    let correctAnswers = 0;
    const questions = content.questions || [];
    
    answers.forEach((selectedAnswer, index) => {
      if (questions[index] && selectedAnswer === questions[index].answerIndex) {
        correctAnswers++;
      }
    });

    const score = questions.length > 0 ? Math.round((correctAnswers / questions.length) * 100) : 0;

    // Save quiz attempt
    const quizAttempt = {
      studentId: req.user._id,
      contentId: contentId,
      answers: answers,
      score: score,
      totalQuestions: questions.length,
      completedAt: new Date()
    };

    course.quizAttempts.push(quizAttempt);
    await course.save();

    res.json({ 
      message: 'Quiz submitted successfully', 
      score: score,
      correctAnswers: correctAnswers,
      totalQuestions: questions.length,
      answers: questions.map((q, i) => ({
        question: q.question,
        correctAnswer: q.options[q.answerIndex],
        yourAnswer: q.options[answers[i]] || 'Not answered',
        isCorrect: answers[i] === q.answerIndex
      }))
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
});

// Get quiz results for a course (teachers only)
router.get('/:id/quiz-results', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ error: 'Access denied' });
    }
    const courseId = req.params.id;
    const course = await Course.findById(courseId).populate('quizAttempts.studentId', 'name email');
    if (!course) return res.status(404).json({ error: 'Course not found' });
    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only the course teacher can view results' });
    }

    res.json({ quizAttempts: course.quizAttempts });
  } catch (error) {
    console.error('Get quiz results error:', error);
    res.status(500).json({ error: 'Failed to fetch quiz results' });
  }
});

// Get student progress for a course (teachers only)
router.get("/:id/student-progress", authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== "teacher") {
      return res.status(403).json({ error: "Only teachers can view student progress" });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    if (course.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Get all students enrolled in this course
    const students = await User.find({ 
      _id: { $in: course.students },
      role: "student"
    }).select("name email progress achievements");

    // Get course content
    const courseContent = course.content || [];

    // Build progress data for each student
    const studentProgress = students.map(student => {
      const progress = student.progress || {};
      const byContent = progress.byContent || {};
      const byCourse = progress.byCourse || {};
      
      // Calculate content viewing stats
      const contentStats = courseContent.map((content) => {
        const contentId = content._id?.toString() || content._id;
        const cp = byContent[contentId];
        
        const stats = {
          contentId: contentId,
          title: content.title || content.url || "Untitled",
          kind: content.kind,
          viewed: false,
          seconds: 0,
          lastViewed: null,
          quizScore: null,
          quizAttempted: false
        };

        if (cp) {
          stats.viewed = cp.opened || (cp.seconds || 0) > 0;
          stats.seconds = cp.seconds || 0;
          stats.lastViewed = cp.lastAt || null;
        }

        // Check quiz attempts
        if (content.kind === 'quiz' && Array.isArray(course.quizAttempts)) {
          const attempts = course.quizAttempts.filter((qa) => {
            const qaStudentId = qa.studentId?.toString() || qa.studentId;
            const qaContentId = qa.contentId?.toString() || qa.contentId;
            return qaStudentId === student._id.toString() && qaContentId === contentId;
          });
          
          if (attempts.length > 0) {
            const latestAttempt = attempts[attempts.length - 1];
            stats.quizAttempted = true;
            stats.quizScore = latestAttempt.score || 0;
            stats.viewed = true;
          }
        }

        return stats;
      });

      // Separate non-quiz content and quizzes
      const nonQuizContent = contentStats.filter((s) => s.kind !== 'quiz');
      const quizzes = contentStats.filter((s) => s.kind === 'quiz');
      
      // Count viewed non-quiz content
      const viewedNonQuizCount = nonQuizContent.filter((s) => s.viewed).length;
      
      // Count attempted quizzes
      const attemptedQuizCount = quizzes.filter((s) => s.quizAttempted).length;
      
      // Calculate total items (non-quiz content + quizzes)
      const totalItems = nonQuizContent.length + quizzes.length;
      const viewedItems = viewedNonQuizCount + attemptedQuizCount;
      const progressPercentage = totalItems > 0 ? Math.round((viewedItems / totalItems) * 100) : 0;
      const totalTimeSpent = byCourse[course._id.toString()] || 0;

      return {
        studentId: student._id.toString(),
        studentName: student.name,
        studentEmail: student.email,
        progressPercentage,
        totalTimeSpent, // in seconds
        totalTimeSpentHours: (totalTimeSpent / 3600).toFixed(2),
        contentStats,
        viewedCount: viewedItems,
        totalCount: totalItems
      };
    });

    res.json({
      courseId: course._id.toString(),
      courseTitle: course.title,
      students: studentProgress
    });
  } catch (error) {
    console.error("Error fetching student progress:", error);
    res.status(500).json({ error: "Failed to fetch student progress" });
  }
});

// Helper function to generate quiz questions using AI
async function generateQuizQuestions(content, numQuestions) {
  // This is a mock implementation - replace with actual AI service
  const questions = [];
  const questionTypes = ['What is', 'Which of the following', 'How does', 'Why is', 'When should'];
  
  for (let i = 0; i < numQuestions; i++) {
    const questionType = questionTypes[i % questionTypes.length];
    const options = [
      `Option A for question ${i + 1}`,
      `Option B for question ${i + 1}`,
      `Option C for question ${i + 1}`,
      `Option D for question ${i + 1}`
    ];
    
    questions.push({
      question: `${questionType} the main concept in "${content.title || 'this content'}"?`,
      options: options,
      answerIndex: Math.floor(Math.random() * 4) // Random correct answer for demo
    });
  }
  
  return questions;
}

// Migration endpoint to fix existing enrollments (run once)
router.post("/migrate-enrollments", authenticateToken, async (req, res) => {
  try {
    // Only allow admins or teachers to run this
    if (req.user.role !== "teacher" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Unauthorized" });
    }

    let fixed = 0;
    let skipped = 0;

    // Get all courses
    const courses = await Course.find({});
    
    for (const course of courses) {
      for (const studentId of course.students) {
        const student = await User.findById(studentId);
        if (student && student.role === 'student') {
          // Check if course is already in enrolledCourses
          const courseIdStr = course._id.toString();
          const isEnrolled = student.enrolledCourses.some(
            (id) => id.toString() === courseIdStr
          );
          
          if (!isEnrolled) {
            student.enrolledCourses.push(course._id);
            await student.save();
            fixed++;
            console.log(`Fixed enrollment for student ${student.name} in course ${course.title}`);
          } else {
            skipped++;
          }
        }
      }
    }

    res.json({ 
      message: "Migration complete", 
      fixed, 
      skipped,
      details: `Fixed ${fixed} enrollments, skipped ${skipped} already correct`
    });
  } catch (error) {
    console.error("Migration error:", error);
    res.status(500).json({ error: "Migration failed", details: error.message });
  }
});

export default router;
