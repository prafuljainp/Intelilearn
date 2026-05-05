import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { 
  BookOpen, 
  TrendingUp, 
  Clock, 
  Award, 
  UserPlus, 
  MessageCircle,
  GraduationCap,
  BarChart3
} from 'lucide-react';
import { calculateStudentProgress } from '../../utils/progressUtils';

export default function ParentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [children, setChildren] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChild, setSelectedChild] = useState<any>(null);

  useEffect(() => {
    loadChildren();
  }, []);

  const loadChildren = async () => {
    try {
      setLoading(true);
      const childrenData = await API.getChildren();
      setChildren(childrenData);
      
      if (childrenData.length === 0) {
        // No children linked, redirect to link page
        navigate('/link-child');
      } else if (childrenData.length > 0) {
        setSelectedChild(childrenData[0]);
      }
    } catch (error: any) {
      console.error('Failed to load children:', error);
      toast.error('Failed to load children data');
    } finally {
      setLoading(false);
    }
  };

  const handleMessageTeacher = (teacher: any) => {
    navigate('/messages', { 
      state: { 
        newMessage: true, 
        receiverId: teacher._id,
        studentId: selectedChild._id 
      } 
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (children.length === 0) {
    return null; // Will redirect to link-child
  }

  // Calculate child progress - filter out any courses that aren't fully populated
  const childProgress = selectedChild ? (() => {
    const enrolledCourses = (selectedChild.enrolledCourses || []).filter((course: any) => 
      course && course._id && course.title && Array.isArray(course.content)
    );
    
    if (enrolledCourses.length === 0) {
      return {
        totalCourses: 0,
        averageProgress: 0,
        totalHours: selectedChild.progress?.hoursLearned || 0,
        courseProgresses: []
      };
    }
    
    return calculateStudentProgress(
      enrolledCourses,
      selectedChild.progress || {},
      selectedChild._id
    );
  })() : null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Parent Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Monitor your child's academic progress
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate('/link-child')}
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Link Another Child
        </Button>
      </div>

      {/* Children Selector */}
      {children.length > 1 && (
        <Card className="p-4">
          <div className="flex items-center space-x-4 overflow-x-auto">
            {children.map((child) => (
              <button
                key={child._id}
                onClick={() => setSelectedChild(child)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  selectedChild?._id === child._id
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                  {child.name.charAt(0)}
                </div>
                <span className="font-medium whitespace-nowrap">{child.name}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {selectedChild && (
        <>
          {/* Student Info Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {selectedChild.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedChild.name}
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Student Code: {selectedChild.studentCode}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-600 dark:text-gray-400">Learning Rate</div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {selectedChild.learningRate || 50}%
                </div>
              </div>
            </div>
          </Card>

          {/* Progress Overview */}
          {childProgress && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Enrolled Courses</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {childProgress.totalCourses}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Avg Progress</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {childProgress.averageProgress}%
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                    <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Study Hours</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {childProgress.totalHours.toFixed(1)}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
                    <Award className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Achievements</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {selectedChild.achievements?.length || 0}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Course Progress */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Course Progress
            </h3>
            <div className="space-y-4">
              {childProgress && childProgress.courseProgresses.length > 0 ? (
                childProgress.courseProgresses.map((course) => (
                  <div key={course.courseId} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {course.courseTitle}
                      </span>
                      <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                        {course.progressPercentage}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${course.progressPercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                      <span>
                        {course.viewedContent}/{course.totalContent} content viewed
                      </span>
                      <span>
                        {Math.floor(course.timeSpent / 60)} minutes studied
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-600 dark:text-gray-400">
                  No courses enrolled yet
                </p>
              )}
            </div>
          </Card>

          {/* Teachers */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <GraduationCap className="w-5 h-5 mr-2" />
              Teachers
            </h3>
            
            {/* Show warning if no enrolled courses */}
            {(!selectedChild.enrolledCourses || selectedChild.enrolledCourses.length === 0) && (
              <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  <strong>No courses found.</strong> Your child needs to enroll in courses first. 
                  Ask them to join courses from their student portal, or contact their teacher to be added.
                </p>
              </div>
            )}
            
            <div className="space-y-3">
              {selectedChild.enrolledCourses && selectedChild.enrolledCourses.length > 0 ? (
                (() => {
                  // Extract unique teachers
                  const teachersMap = new Map();
                  selectedChild.enrolledCourses.forEach((course: any) => {
                    if (course.teacherId) {
                      const teacherId = course.teacherId._id;
                      if (!teachersMap.has(teacherId)) {
                        teachersMap.set(teacherId, {
                          ...course.teacherId,
                          courses: []
                        });
                      }
                      teachersMap.get(teacherId).courses.push(course);
                    }
                  });

                  return Array.from(teachersMap.values()).map((teacher: any) => (
                    <div
                      key={teacher._id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                          {teacher.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {teacher.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {teacher.courses.map((c: any) => c.title).join(', ')}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMessageTeacher(teacher)}
                      >
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Message
                      </Button>
                    </div>
                  ));
                })()
              ) : (
                <p className="text-gray-600 dark:text-gray-400">
                  No teachers assigned yet
                </p>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
