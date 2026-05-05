import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  UserPlus,
  FilePlus,
  BookOpen,
  Send,
  PlusCircle,
  Calendar,
  TrendingUp,
  CheckCircle2,
  Clock,
} from "lucide-react";
import Card from "../../components/UI/Card";
import Button from "../../components/UI/Button";
import * as API from "../../api/APICalls";
import { toast } from "react-hot-toast";

const CourseManagement: React.FC = () => {
  const [courseId, setCourseId] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [newCourse, setNewCourse] = useState({ title: "", description: "" });
  const [courseDetails, setCourseDetails] = useState<any | null>(null);
  const [studentProgress, setStudentProgress] = useState<any | null>(null);
  const [session, setSession] = useState({
    topic: "",
    agenda: "",
    startAt: "",
    durationMinutes: 60,
    meetingLink: "",
  });
  const [contentFile, setContentFile] = useState<File | null>(null);
  const [contentItem, setContentItem] = useState<any>({
    kind: "video",
    title: "",
    description: "",
    url: "",
  });
  const [assignmentData, setAssignmentData] = useState({
    title: "",
    description: "",
    dueDate: "",
    points: "",
  });

  const handleAddStudent = async () => {
    try {
      if (!courseId) return toast.error("Enter Course ID");
      if (!studentCode) return toast.error("Enter Student Code");
      await API.addStudentToCourse(courseId, { studentCode });
      toast.success("Student added!");
      setStudentCode("");
    } catch (error: any) {
      const msg = error?.response?.data?.error || "Failed to add student.";
      console.error("Error:", error);
      toast.error(msg);
    }
  };

  const handleCreateCourse = async () => {
    try {
      if (!newCourse.title) return toast.error("Enter a title");
      const res = await API.createCourse(newCourse);
      toast.success("Course created");
      setCourseId(res._id || "");
      setNewCourse({ title: "", description: "" });
      const details = await API.getCourseById(res._id);
      setCourseDetails(details);
    } catch (error: any) {
      const msg = error?.response?.data?.error || "Failed to create course.";
      toast.error(msg);
    }
  };

  const loadCourse = async () => {
    try {
      if (!courseId) return toast.error("Enter Course ID");
      const details = await API.getCourseById(courseId);
      setCourseDetails(details);

      // Load student progress
      try {
        const progress = await API.getStudentProgress(courseId);
        setStudentProgress(progress);
      } catch (e: any) {
        console.error("Failed to load student progress:", e);
        setStudentProgress(null);
      }

      toast.success("Course loaded");
    } catch (error: any) {
      const msg = error?.response?.data?.error || "Failed to load course.";
      toast.error(msg);
    }
  };

  const handleSchedule = async () => {
    try {
      if (!courseId) return toast.error("Enter Course ID");
      if (!session.startAt) return toast.error("Select start date/time");
      await API.scheduleSession(courseId, session);
      toast.success("Session scheduled");
      const details = await API.getCourseById(courseId);
      setCourseDetails(details);
      setSession({
        topic: "",
        agenda: "",
        startAt: "",
        durationMinutes: 60,
        meetingLink: "",
      });
    } catch (error: any) {
      const msg = error?.response?.data?.error || "Failed to schedule session.";
      toast.error(msg);
    }
  };

  const handleAddAssignment = async () => {
    try {
      await API.addAssignmentToCourse(courseId, assignmentData);
      alert("Assignment added!");
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to add assignment.");
    }
  };

  // Example Add Content submit (replace or merge with your existing handler)
  const handleAddContent = async (courseId: string) => {
    try {
      // For non-quiz content require at least one: file OR url
      if (contentItem.kind !== "quiz") {
        if (!contentFile && !(contentItem.url && contentItem.url.trim())) {
          alert("Please provide a URL or select a file to upload.");
          return;
        }
      }

      // If file present, send multipart/form-data (file will be used)
      if (contentFile) {
        const form = new FormData();
        form.append("kind", contentItem.kind);
        form.append("title", contentItem.title || "");
        form.append("description", contentItem.description || "");
        if (contentItem.url) form.append("url", contentItem.url); // optional fallback
        form.append("file", contentFile, contentFile.name);

        await API.addCourseContentMultipart(courseId, form);
      } else {
        // No file -> send JSON with url (if any)
        await API.addCourseContent(courseId, {
          kind: contentItem.kind,
          title: contentItem.title,
          description: contentItem.description,
          url: contentItem.url,
        });
      }

      alert("Content added");
      setContentFile(null);
      setContentItem({ kind: "video", title: "", description: "", url: "" });
      // refresh course details as needed
    } catch (err: any) {
      const msg = err?.response?.data?.error || "Failed to add content";
      alert(msg);
    }
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
            <BookOpen className="w-8 h-8 text-blue-500 mr-3" />
            Course Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage students and assignments easily
          </p>
        </div>
      </motion.div>

      {/* Create Course */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <PlusCircle className="w-5 h-5 text-blue-500 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Create Course
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            type="text"
            placeholder="Title"
            value={newCourse.title}
            onChange={(e) =>
              setNewCourse({ ...newCourse, title: e.target.value })
            }
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <input
            type="text"
            placeholder="Description"
            value={newCourse.description}
            onChange={(e) =>
              setNewCourse({ ...newCourse, description: e.target.value })
            }
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <Button
            onClick={handleCreateCourse}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Create
          </Button>
        </div>
      </Card>

      {/* Course ID input */}
      <Card className="p-6">
        <div className="space-y-4">
          <input
            type="text"
            placeholder="Course ID"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <div>
            <Button
              onClick={loadCourse}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Load Course
            </Button>
          </div>
        </div>
      </Card>

      {/* Add Student */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <UserPlus className="w-5 h-5 text-green-500 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Add Student
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Student Code"
            value={studentCode}
            onChange={(e) => setStudentCode(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <Button
            onClick={handleAddStudent}
            className="bg-green-600 hover:bg-green-700"
          >
            <Send className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </Card>

      {/* Course Students */}
      {courseDetails && (
        <Card className="p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Students in {courseDetails.title}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Course ID: {courseDetails._id}
            </p>
          </div>
          <div className="space-y-2">
            {Array.isArray(courseDetails.students) &&
            courseDetails.students.length > 0 ? (
              courseDetails.students.map((s: any) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
                >
                  <div className="text-gray-900 dark:text-white">{s.name}</div>
                  <div className="text-xs text-gray-500">
                    {s.studentCode || "—"}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-600 dark:text-gray-400">No students yet</p>
            )}
          </div>
        </Card>
      )}

      {/* Schedule Sessions */}
      {courseDetails && (
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <Calendar className="w-5 h-5 text-blue-500 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Schedule a Class
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <input
              type="text"
              placeholder="Topic (optional)"
              value={session.topic}
              onChange={(e) => setSession({ ...session, topic: e.target.value })}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="datetime-local"
              value={session.startAt}
              onChange={(e) => setSession({ ...session, startAt: e.target.value })}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="number"
              placeholder="Duration (min)"
              value={session.durationMinutes}
              onChange={(e) =>
                setSession({ ...session, durationMinutes: Number(e.target.value) })
              }
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="text"
              placeholder="Meeting Link (optional)"
              value={session.meetingLink}
              onChange={(e) => setSession({ ...session, meetingLink: e.target.value })}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <Button
              onClick={handleSchedule}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Schedule
            </Button>
          </div>

          <div className="mt-6">
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">
              Scheduled Classes
            </h4>
            <div className="space-y-2">
              {Array.isArray(courseDetails.sessions) &&
              courseDetails.sessions.length > 0 ? (
                courseDetails.sessions
                  .slice()
                  .sort(
                    (a: any, b: any) =>
                      new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
                  )
                  .map((sess: any) => (
                    <div
                      key={sess._id}
                      className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
                    >
                      <div className="text-gray-900 dark:text-white">
                        {sess.topic || "Class"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(sess.startAt).toLocaleString()} •{" "}
                        {sess.durationMinutes} min
                      </div>
                    </div>
                  ))
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No sessions yet</p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Add Course Content */}
      {courseDetails && (
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <BookOpen className="w-5 h-5 text-purple-500 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Add Course Content
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <select
              value={contentItem.kind}
              onChange={(e) =>
                setContentItem({ ...contentItem, kind: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            >
              <option value="video">Video</option>
              <option value="pdf">PDF</option>
              <option value="link">Link</option>
              <option value="quiz">Quiz</option>
            </select>
            <input
              type="text"
              placeholder="Title (optional)"
              value={contentItem.title || ""}
              onChange={(e) =>
                setContentItem({ ...contentItem, title: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="text"
              placeholder="URL (YouTube/PDF/Link)"
              value={contentItem.url || ""}
              onChange={(e) =>
                setContentItem({ ...contentItem, url: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={contentItem.description || ""}
              onChange={(e) =>
                setContentItem({ ...contentItem, description: e.target.value })
              }
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
            />
            <input
              type="file"
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
              accept=".mp4,.webm,.ogg,.pdf"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const inputElement = e.currentTarget; // Store reference before async
                if (!file) return;
                if (!courseId) return toast.error("Enter Course ID");
                try {
                  await API.uploadCourseContentFile(courseId, file, {
                    title: contentItem.title,
                    description: contentItem.description,
                  });
                  toast.success("File uploaded");
                  const details = await API.getCourseById(courseId);
                  setCourseDetails(details);
                } catch (error: any) {
                  toast.error(error?.response?.data?.error || "Upload failed");
                } finally {
                  if (inputElement) inputElement.value = "";
                }
              }}
            />
            <Button
              onClick={async () => {
                try {
                  if (!courseId) return toast.error("Enter Course ID");
                  if (!contentItem.kind) return toast.error("Select content type");
                  if (contentItem.kind !== "quiz" && !contentItem.url)
                    return toast.error("Provide URL or upload a file");
                  await API.addCourseContent(courseId, contentItem as any);
                  toast.success("Content added");
                  const details = await API.getCourseById(courseId);
                  setCourseDetails(details);
                  setContentItem({ kind: "link", title: "", description: "", url: "" });
                } catch (error: any) {
                  const msg = error?.response?.data?.error || "Failed to add content.";
                  toast.error(msg);
                }
              }}
              className="bg-purple-600 hover:bg-purple-700"
            >
              Add
            </Button>
          </div>

          <div className="mt-6">
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">
              Course Content
            </h4>
            <div className="space-y-2">
              {Array.isArray(courseDetails.content) &&
              courseDetails.content.length > 0 ? (
                courseDetails.content.map((c: any) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
                  >
                    <div className="text-gray-900 dark:text-white">
                      [{c.kind}] {c.title || c.url || "Untitled"}
                    </div>
                    <div className="flex space-x-2">
                      {c.url && (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-600"
                          href={c.url}
                        >
                          Open
                        </a>
                      )}
                      {c.kind === "video" && (
                        <button
                          onClick={async () => {
                            try {
                              await API.generateQuiz(courseId, c._id, 5);
                              toast.success("AI Quiz generated!");
                              const details = await API.getCourseById(courseId);
                              setCourseDetails(details);
                            } catch (error: any) {
                              toast.error(error?.response?.data?.error || "Failed to generate quiz");
                            }
                          }}
                          className="text-xs text-purple-600 hover:text-purple-800"
                        >
                          Generate AI Quiz
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          const title = prompt("Edit title", c.title || "");
                          if (title === null) return;
                          try {
                            await API.updateCourseContent(courseId, c._id, { title });
                            toast.success("Content updated");
                            const details = await API.getCourseById(courseId);
                            setCourseDetails(details);
                          } catch (error: any) {
                            toast.error(error?.response?.data?.error || "Failed to update content");
                          }
                        }}
                        className="text-xs text-gray-600 hover:text-gray-800"
                      >
                        Edit
                      </button>
                      <button
                        onClick={async () => {
                          if (!confirm("Delete this content?")) return;
                          try {
                            await API.deleteCourseContent(courseId, c._id);
                            toast.success("Content deleted");
                            const details = await API.getCourseById(courseId);
                            setCourseDetails(details);
                          } catch (error: any) {
                            toast.error(error?.response?.data?.error || "Failed to delete content");
                          }
                        }}
                        className="text-xs text-red-600 hover:text-red-800"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No content yet</p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Student Progress View */}
      {courseDetails && studentProgress && (
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <TrendingUp className="w-5 h-5 text-green-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Student Progress
              </h3>
            </div>
            <Button variant="outline" size="sm" onClick={loadCourse}>
              Refresh
            </Button>
          </div>

          {studentProgress.students && studentProgress.students.length > 0 ? (
            <div className="space-y-4">
              {studentProgress.students.map((student: any) => (
                <div
                  key={student.studentId}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {student.studentName}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {student.studentEmail}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        {student.progressPercentage}%
                      </div>
                      <div className="text-xs text-gray-500">Complete</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {student.totalTimeSpentHours} hours
                      </div>
                    </div>
                  </div>

                  <div className="mb-2">
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${student.progressPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {student.viewedCount} of {student.totalCount} items completed
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {student.contentStats.map((content: any, idx: number) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between p-2 rounded text-sm ${
                          content.viewed
                            ? "bg-green-50 dark:bg-green-900/20"
                            : "bg-gray-50 dark:bg-gray-800"
                        }`}
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          {content.viewed ? (
                            <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                          ) : (
                            <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          )}
                          <span className="text-gray-900 dark:text-white truncate">
                            [{content.kind}] {content.title}
                          </span>
                        </div>
                        {content.viewed && (
                          <div className="text-xs text-gray-600 dark:text-gray-400 ml-2 flex-shrink-0">
                            {content.quizAttempted ? (
                              <span>Score: {content.quizScore}%</span>
                            ) : (
                              <span>
                                {Math.floor(content.seconds / 60)}m{" "}
                                {content.seconds % 60}s
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-600 dark:text-gray-400 text-center py-4">
              No students enrolled in this course yet.
            </div>
          )}
        </Card>
      )}

      {/* Add Assignment */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <FilePlus className="w-5 h-5 text-purple-500 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Add Assignment
          </h3>
        </div>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Title"
            value={assignmentData.title}
            onChange={(e) =>
              setAssignmentData({ ...assignmentData, title: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <textarea
            placeholder="Description"
            value={assignmentData.description}
            onChange={(e) =>
              setAssignmentData({ ...assignmentData, description: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <input
            type="date"
            value={assignmentData.dueDate}
            onChange={(e) =>
              setAssignmentData({ ...assignmentData, dueDate: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <input
            type="number"
            placeholder="Points"
            value={assignmentData.points}
            onChange={(e) =>
              setAssignmentData({ ...assignmentData, points: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none"
          />
          <Button
            onClick={handleAddAssignment}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Send className="w-4 h-4 mr-1" /> Add Assignment
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default CourseManagement;
