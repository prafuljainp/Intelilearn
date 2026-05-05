// Utility functions for calculating course and student progress

export interface CourseProgress {
  courseId: string;
  courseTitle: string;
  totalContent: number;
  viewedContent: number;
  totalQuizzes: number;
  attemptedQuizzes: number;
  progressPercentage: number;
  timeSpent: number; // in seconds
}

export interface StudentProgress {
  totalCourses: number;
  averageProgress: number;
  totalHours: number;
  courseProgresses: CourseProgress[];
}

export const calculateCourseProgress = (
  course: any,
  userProgress: any,
  userId: string
): CourseProgress => {
  const courseId = course._id?.toString() || course._id;
  const byContent = userProgress?.byContent || {};
  const contentItems = Array.isArray(course.content) ? course.content : [];
  
  // Separate content types
  const nonQuizContent = contentItems.filter((c: any) => c.kind !== 'quiz');
  const quizzes = contentItems.filter((c: any) => c.kind === 'quiz' && Array.isArray(c.questions) && c.questions.length > 0);
  
  // Count viewed non-quiz content
  const viewedNonQuizCount = nonQuizContent.filter((c: any) => {
    const contentId = c._id?.toString() || c._id;
    const cp = byContent[contentId];
    return cp && (cp.opened || (cp.seconds || 0) > 0);
  }).length;
  
  // Count attempted quizzes
  const attemptedQuizCount = quizzes.filter((c: any) => {
    const contentId = c._id?.toString() || c._id;
    if (Array.isArray(course.quizAttempts)) {
      return course.quizAttempts.some((qa: any) => {
        const qaStudentId = qa.studentId?.toString() || qa.studentId;
        const qaContentId = qa.contentId?.toString() || qa.contentId;
        return qaStudentId === userId && qaContentId === contentId;
      });
    }
    return false;
  }).length;
  
  // Calculate total progress
  const totalItems = nonQuizContent.length + quizzes.length;
  const completedItems = viewedNonQuizCount + attemptedQuizCount;
  const progressPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  
  // Calculate time spent on this course
  const byCourse = userProgress?.byCourse || {};
  const timeSpent = byCourse[courseId] || 0;
  
  return {
    courseId,
    courseTitle: course.title || 'Untitled Course',
    totalContent: nonQuizContent.length,
    viewedContent: viewedNonQuizCount,
    totalQuizzes: quizzes.length,
    attemptedQuizzes: attemptedQuizCount,
    progressPercentage,
    timeSpent
  };
};

export const calculateStudentProgress = (
  courses: any[],
  userProgress: any,
  userId: string
): StudentProgress => {
  const courseProgresses = courses.map(course => 
    calculateCourseProgress(course, userProgress, userId)
  );
  
  const totalCourses = courses.length;
  const averageProgress = totalCourses > 0 
    ? Math.round(courseProgresses.reduce((sum, cp) => sum + cp.progressPercentage, 0) / totalCourses)
    : 0;
  
  const totalHours = userProgress?.hoursLearned || 0;
  
  return {
    totalCourses,
    averageProgress,
    totalHours,
    courseProgresses
  };
};

export const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
};