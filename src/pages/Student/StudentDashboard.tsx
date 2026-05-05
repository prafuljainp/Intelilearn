import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  TrendingUp, 
  Award, 
  Clock, 
  Target,
  Brain,
  MessageCircle,
  Calendar
} from 'lucide-react';
import Card from '../../components/UI/Card';
import ProgressChart from '../../components/Charts/ProgressChart';
import * as API from '../../api/APICalls';
import { useAuth } from '../../contexts/AuthContext';
import { calculateStudentProgress, formatTime } from '../../utils/progressUtils';

const StudentDashboard: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [studentProgress, setStudentProgress] = useState<any>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileRes = await API.getProfile();
        setProfile(profileRes);

        // Get courses - for students, this returns only enrolled courses with content
        const allCourses = await API.getCourses();
        
        console.log('Dashboard - Profile enrolled courses:', profileRes.enrolledCourses);
        console.log('Dashboard - Courses from API:', allCourses);
        
        // For students, getCourses already returns only enrolled courses
        // But we still filter to be safe
        const enrolledCourseIds = profileRes.enrolledCourses || [];
        const enrolledCourses = Array.isArray(allCourses) 
          ? allCourses.filter((course: any) => {
              const isEnrolled = enrolledCourseIds.includes(course._id) || 
                enrolledCourseIds.some((id: any) => id.toString() === course._id.toString());
              console.log(`Course ${course.title} (${course._id}): enrolled=${isEnrolled}, has content=${Array.isArray(course.content)}, content length=${course.content?.length || 0}`);
              return isEnrolled;
            })
          : [];
        
        console.log('Dashboard - Filtered enrolled courses:', enrolledCourses.length);
        setCourses(enrolledCourses);

        // Calculate student progress with ONLY enrolled courses
        if (profileRes && enrolledCourses.length > 0 && user) {
          const userId = user._id?.toString() || user._id;
          console.log('Dashboard - Calculating progress for user:', userId);
          const progress = calculateStudentProgress(enrolledCourses, profileRes.progress, userId);
          console.log('Dashboard - Calculated progress:', progress);
          setStudentProgress(progress);
        } else {
          console.log('Dashboard - No enrolled courses, setting empty progress');
          // No enrolled courses
          setStudentProgress({
            totalCourses: 0,
            averageProgress: 0,
            totalHours: profileRes?.progress?.hoursLearned || 0,
            courseProgresses: []
          });
        }

        // Use empty/default progress; no fake data
        setProgressData([]);
        setAchievements(profileRes.achievements || []);
      } catch (error) {
        console.error('Error loading student dashboard:', error);
      }
    };

    fetchData();
  }, [user]);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white"
      >
        <h1 className="text-2xl font-bold mb-2">Welcome back, {profile?.name || 'Student'}!</h1>
        <p className="text-blue-100">Ready to continue your learning journey?</p>
        <div className="mt-4 flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <Target className="w-5 h-5" />
            <span>Learning Rate: {(profile?.learningRate ?? 0)}%</span>
          </div>
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5" />
            <span>{achievements.length} Badges Earned</span>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Enrolled Courses</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{studentProgress?.totalCourses || 0}</p>
            </div>
            <BookOpen className="w-8 h-8 text-blue-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Average Progress</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{studentProgress?.averageProgress || 0}%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Study Hours</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{studentProgress?.totalHours?.toFixed(1) || '0.0'}h</p>
            </div>
            <Clock className="w-8 h-8 text-purple-500" />
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm">Learning Rate</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{profile?.learningRate || 50}%</p>
            </div>
            <Brain className="w-8 h-8 text-orange-500" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Progress Chart */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Learning Progress
          </h3>
          <ProgressChart data={progressData} height={250} />
        </Card>

        {/* Recent Courses */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              My Courses
            </h3>
            <button 
              onClick={() => navigate('/courses')}
              className="text-blue-600 dark:text-blue-400 text-sm hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-4">
            {studentProgress?.courseProgresses && studentProgress.courseProgresses.length > 0 ? (
              studentProgress.courseProgresses.slice(0, 3).map((courseProgress: any) => (
                <div 
                  key={courseProgress.courseId} 
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                  onClick={() => navigate(`/courses/${courseProgress.courseId}`)}
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white">{courseProgress.courseTitle}</h4>
                    <div className="flex items-center mt-1">
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mr-3">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${courseProgress.progressPercentage}%` }}></div>
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">{courseProgress.progressPercentage}%</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {courseProgress.viewedContent}/{courseProgress.totalContent} content • {courseProgress.attemptedQuizzes}/{courseProgress.totalQuizzes} quizzes • {formatTime(courseProgress.timeSpent)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No courses enrolled yet</p>
                <button 
                  onClick={() => navigate('/courses')}
                  className="mt-2 text-blue-600 dark:text-blue-400 text-sm hover:underline"
                >
                  Browse Courses
                </button>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* AI Tutor & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Tutor Interaction */}
        <Card className="p-6">
          <div className="flex items-center mb-4">
            <Brain className="w-6 h-6 text-purple-500 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Ilm AI Tutor
            </h3>
          </div>
          <div className="space-y-3">
            <div className="bg-blue-50 dark:bg-blue-900/50 p-3 rounded-lg">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {studentProgress && studentProgress.totalCourses > 0 ? (
                  `Great progress! You're ${studentProgress.averageProgress}% through your courses. Your learning rate of ${profile?.learningRate || 50}% shows you're making steady progress. Keep it up!`
                ) : (
                  "Welcome! I'm here to help you learn. Enroll in courses to get started with personalized AI tutoring and recommendations."
                )}
              </p>
            </div>
            <button 
              onClick={() => navigate('/ai-tutor')}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat with Ilm</span>
            </button>
          </div>
        </Card>

        {/* Recent Achievements */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Award className="w-6 h-6 text-yellow-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Achievements
              </h3>
            </div>
          </div>
          <div className="space-y-3">
            {achievements && achievements.length > 0 ? (
              achievements.slice(0, 4).map((achievement, index) => (
                <div key={achievement.assignmentId || index} className="flex items-center space-x-3 p-3 bg-yellow-50 dark:bg-yellow-900/50 rounded-lg">
                  <span className="text-2xl">
                    {achievement.status === 'complete' ? '🏆' : 
                     achievement.status === 'graded' ? '⭐' : 
                     achievement.status === 'submitted' ? '📝' : '📌'}
                  </span>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white">
                      {achievement.title || 'Assignment'}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {achievement.description || `Status: ${achievement.status || 'pending'}`}
                    </p>
                    {achievement.grade && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        Grade: {achievement.grade}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Award className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No achievements yet</p>
                <p className="text-xs mt-1">Complete assignments to earn achievements</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default StudentDashboard;
