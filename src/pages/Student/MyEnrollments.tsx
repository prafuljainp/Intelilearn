import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { useAuth } from '../../contexts/AuthContext';
import { BookOpen, Users, Clock } from 'lucide-react';

const MyEnrollments: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await API.getAllCourses();
        setCourses(Array.isArray(res) ? res : []);
      } catch (e) {
        console.error('Failed to load enrollments', e);
      }
    };
    fetch();
  }, []);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Enrollments</h1>
        <p className="text-gray-600 dark:text-gray-400">Courses you have joined</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <motion.div key={course._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card hover className="p-6">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{course.title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{course.description || 'No description'}</p>
                </div>
                <BookOpen className="w-5 h-5 text-blue-500" />
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mt-3">
                <span className="flex items-center"><Users className="w-4 h-4 mr-1" /> {course.students?.length || 0}</span>
                <span className="flex items-center"><Clock className="w-4 h-4 mr-1" /> {course.duration || '8 weeks'}</span>
              </div>
              <div className="mt-4">
                <Button variant="outline" size="sm">Open</Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default MyEnrollments;







