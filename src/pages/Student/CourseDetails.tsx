import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { ExternalLink, FileText, Play, ListChecks, Calendar, CheckCircle2, Clock } from 'lucide-react';
import Quiz from './Quiz';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

export default function CourseDetails(/* props */) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState<any>(null);
  const [activeQuiz, setActiveQuiz] = useState<{ contentId: string } | null>(null);
  const [activeContent, setActiveContent] = useState<any | null>(null);
  const [userProgress, setUserProgress] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0); // Force refresh key
  const [isUpdating, setIsUpdating] = useState(false); // Track if progress is being updated

  const load = async () => {
    try {
      if (!id) return;
      const data = await API.getCourseById(id);
      setCourse(data);
      
      // Load user progress
      await refreshProgress();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Failed to load course');
    }
  };

  const refreshProgress = async () => {
    try {
      const profile = await API.getProfile();
      setUserProgress(profile.progress || {});
      
      // Also update localStorage
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed.progress = profile.progress || {};
          localStorage.setItem('user', JSON.stringify(parsed));
        }
      } catch {}
    } catch (e) {
      console.error('Failed to load progress:', e);
    }
  };

  const trackAndRefresh = async (seconds: number, courseId: string, contentId: string) => {
    try {
      setIsUpdating(true);
      
      // Track the time
      await API.trackStudyTime({ seconds, courseId, contentId });
      
      // Refresh progress after tracking to update UI
      await refreshProgress();
      
      // Force a state update by reloading course data
      const updatedCourse = await API.getCourseById(courseId);
      setCourse(updatedCourse);
      
      // Force re-render by updating refresh key
      setRefreshKey(prev => prev + 1);
      
      // Wait for state to propagate
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error('Failed to track study time:', error);
      toast.error('Failed to track progress');
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Cleanup intervals when activeContent changes or component unmounts
  useEffect(() => {
    return () => {
      // Cleanup all tracking intervals
      Object.keys(window).forEach(key => {
        if (key.startsWith('__ytInterval_') || key.startsWith('__pdfInterval_') || key.startsWith('__linkInterval_')) {
          const intervalId = (window as any)[key];
          if (intervalId) {
            clearInterval(intervalId);
            delete (window as any)[key];
          }
        }
      });
    };
  }, [activeContent]);

  // Calculate progress for each content item
  const calculateContentProgress = () => {
    if (!course || !userProgress) {
      return {};
    }
    
    const byContent = userProgress.byContent || {};
    const progress: Record<string, any> = {};
    
    if (Array.isArray(course.content)) {
      course.content.forEach((c: any) => {
        const contentId = c._id?.toString() || c._id;
        const cp = byContent[contentId];
        
        progress[contentId] = {
          opened: cp?.opened || false,
          seconds: cp?.seconds || 0,
          lastAt: cp?.lastAt || null,
          viewed: (cp?.opened || false) || (cp?.seconds || 0) > 0
        };
      });
    }
    
    // Check quiz attempts
    if (Array.isArray(course.quizAttempts)) {
      const studentId = (user as any)?._id?.toString() || (user as any)?._id;
      course.quizAttempts.forEach((qa: any) => {
        if (qa.studentId?.toString() === studentId || qa.studentId === studentId) {
          const contentId = qa.contentId?.toString() || qa.contentId;
          if (!progress[contentId]) progress[contentId] = {};
          progress[contentId].quizAttempted = true;
          progress[contentId].quizScore = qa.score;
          progress[contentId].viewed = true;
        }
      });
    }
    
    return progress;
  };
  
  const contentProgress = calculateContentProgress();

  // Calculate overall course progress
  const calculateCourseProgress = () => {
    if (!course || !contentProgress) {
      return 0;
    }
    
    const contentItems = Array.isArray(course.content) ? course.content : [];
    if (contentItems.length === 0) {
      return 0;
    }
    
    // Count all content items (excluding quizzes which are tracked separately)
    const nonQuizContent = contentItems.filter((c: any) => c.kind !== 'quiz');
    const quizzes = contentItems.filter((c: any) => c.kind === 'quiz' && Array.isArray(c.questions) && c.questions.length > 0);
    
    // Count viewed non-quiz content
    const viewedNonQuizCount = nonQuizContent.filter((c: any) => {
      const contentId = c._id?.toString() || c._id;
      const isViewed = contentProgress[contentId]?.viewed || false;
      return isViewed;
    }).length;
    
    // Count attempted quizzes
    const attemptedQuizCount = quizzes.filter((c: any) => {
      const contentId = c._id?.toString() || c._id;
      const attempted = contentProgress[contentId]?.quizAttempted || false;
      return attempted;
    }).length;
    
    const totalItems = nonQuizContent.length + quizzes.length;
    const viewedItems = viewedNonQuizCount + attemptedQuizCount;
    
    const percentage = totalItems > 0 ? Math.round((viewedItems / totalItems) * 100) : 0;
    
    return percentage;
  };
  
  const courseProgressPercentage = calculateCourseProgress();

  if (!course) {
    return <div className="p-6">Loading...</div>;
  }

  if (activeQuiz) {
    return (
      <div className="p-6 space-y-4">
        <Button variant="outline" onClick={() => setActiveQuiz(null)}>Back to Content</Button>
        <Quiz courseId={course._id} contentId={activeQuiz.contentId} />
      </div>
    );
  }

  // helper to resolve content URL (supports absolute or relative '/uploads/...' paths)
  const resolveContentUrl = (url?: string) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    // fallback to VITE_API_BASE if present, otherwise assume localhost:5000
    const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:5000';
    return `${apiBase}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{course.title}</h1>
          <p className="text-gray-600 dark:text-gray-400">{course.description || 'No description provided'}</p>
          <div key={`progress-${refreshKey}`} className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 dark:from-blue-900/20 dark:to-green-900/20 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Course Progress {isUpdating && <span className="text-xs text-blue-500">(Updating...)</span>}
              </span>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">
                {courseProgressPercentage}% Complete
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-2">
              <div 
                key={`progress-bar-${refreshKey}`}
                className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-500"
                style={{ width: `${courseProgressPercentage}%` }}
              />
            </div>
            {Array.isArray(course.content) && course.content.length > 0 && (
              <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>
                  {(() => {
                    const nonQuizContent = course.content.filter((c: any) => c.kind !== 'quiz');
                    const quizzes = course.content.filter((c: any) => c.kind === 'quiz' && Array.isArray(c.questions) && c.questions.length > 0);
                    const totalItems = nonQuizContent.length + quizzes.length;
                    const viewedItems = nonQuizContent.filter((c: any) => {
                      const contentId = c._id?.toString() || c._id;
                      return contentProgress[contentId]?.viewed || false;
                    }).length + quizzes.filter((c: any) => {
                      const contentId = c._id?.toString() || c._id;
                      return contentProgress[contentId]?.quizAttempted || false;
                    }).length;
                    return `${viewedItems} of ${totalItems} items completed`;
                  })()}
                </span>
                <span>
                  {Math.round((userProgress?.byCourse?.[course._id] || 0) / 60)} minutes studied
                </span>
              </div>
            )}
          </div>
        </div>
        <Button onClick={() => navigate('/courses')}>Back to Courses</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Content</h3>
            <div className="space-y-2">
              {Array.isArray(course.content) && course.content.length > 0 ? (
                course.content.map((c: any) => {
                  const contentId = c._id?.toString() || c._id;
                  const progress = contentProgress[contentId] || {};
                  const isViewed = progress.viewed || false;
                  const timeSpent = progress.seconds || 0;
                  const minutes = Math.floor(timeSpent / 60);
                  
                  return (
                    <div 
                      key={c._id} 
                      className={`flex items-center justify-between p-3 rounded ${
                        isViewed 
                          ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
                          : 'bg-gray-50 dark:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="flex items-center space-x-2 text-gray-900 dark:text-white flex-1">
                          {isViewed ? (
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          ) : (
                            <Clock className="w-5 h-5 text-gray-400" />
                          )}
                          {c.kind === 'video' && <Play className="w-4 h-4" />}
                          {c.kind === 'pdf' && <FileText className="w-4 h-4" />}
                          {c.kind === 'link' && <ExternalLink className="w-4 h-4" />}
                          {c.kind === 'quiz' && <ListChecks className="w-4 h-4" />}
                          <span>[{c.kind}] {c.title || c.url || 'Untitled'}</span>
                        </div>
                        {isViewed && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {progress.quizAttempted ? (
                              <span>Score: {progress.quizScore || 0}%</span>
                            ) : (
                              <span>{minutes > 0 ? `${minutes}m ` : ''}{timeSpent % 60}s</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        {c.url && c.kind !== 'quiz' && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={async () => { 
                              try {
                                setActiveContent(c);
                                
                                // Track immediately when opening content
                                await trackAndRefresh(0, course._id, c._id);
                              } catch (error) {
                                console.error('Error opening content:', error);
                                toast.error('Failed to open content');
                              }
                            }}
                          >
                            {isViewed ? 'Review' : 'Open'}
                          </Button>
                        )}
                        {c.kind === 'quiz' && Array.isArray(c.questions) && c.questions.length > 0 && (
                          <Button size="sm" onClick={() => setActiveQuiz({ contentId: c._id })}>
                            {progress.quizAttempted ? 'Retake Quiz' : 'Take Quiz'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-gray-600 dark:text-gray-400">No content yet</div>
              )}
            </div>
          </Card>

          {activeContent && (
            <Card className="p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <div className="text-gray-900 dark:text-white font-medium">
                  Viewing: {activeContent.title || activeContent.url || 'Content'} ({activeContent.kind})
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={async () => {
                    // Cleanup intervals when closing
                    const intervalKeys = [
                      `__ytInterval_${activeContent._id}`,
                      `__pdfInterval_${activeContent._id}`,
                      `__linkInterval_${activeContent._id}`
                    ];
                    intervalKeys.forEach(key => {
                      const intervalId = (window as any)[key];
                      if (intervalId) {
                        clearInterval(intervalId);
                        delete (window as any)[key];
                      }
                    });
                    setActiveContent(null);
                    // Refresh progress when closing content
                    await refreshProgress();
                  }}
                >
                  Close
                </Button>
              </div>
              <div className="bg-black/5 dark:bg-white/5">
                {activeContent.kind === 'video' && (() => {
                  const url: string = activeContent.url || '';
                  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
                  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
                  if (ytMatch) {
                    const id = ytMatch[1];
                    const embed = `https://www.youtube.com/embed/${id}`;
                    return (
                      <>
                        <div className="p-2 flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                          <span>Embedded YouTube Player</span>
                          <a href={embed} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Open in new tab</a>
                        </div>
                        <iframe
                          title="YouTube Player"
                          src={embed}
                          className="w-full"
                          style={{ height: 540 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          onLoad={() => {
                            trackAndRefresh(0, course._id, activeContent._id);
                            // Track time for YouTube videos every 30 seconds
                            const intervalId = setInterval(async () => {
                              await trackAndRefresh(30, course._id, activeContent._id);
                              // Reload course data to update progress display
                              load();
                            }, 30000);
                            (window as any)[`__ytInterval_${activeContent._id}`] = intervalId;
                          }}
                        />
                      </>
                    );
                  }
                  if (vimeoMatch) {
                    const id = vimeoMatch[1];
                    const embed = `https://player.vimeo.com/video/${id}`;
                    return (
                      <>
                        <div className="p-2 flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                          <span>Embedded Vimeo Player</span>
                          <a href={embed} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Open in new tab</a>
                        </div>
                        <iframe
                          title="Vimeo Player"
                          src={embed}
                          className="w-full"
                          style={{ height: 540 }}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          onLoad={() => {
                            trackAndRefresh(0, course._id, activeContent._id);
                            // Track time for YouTube videos every 30 seconds
                            const intervalId = setInterval(() => {
                              trackAndRefresh(30, course._id, activeContent._id);
                            }, 30000);
                            (window as any)[`__ytInterval_${activeContent._id}`] = intervalId;
                          }}
                        />
                      </>
                    );
                  }
                  const isFile = /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
                  const [lastPing, setLastPing] = [Date.now(), (v:any)=>{}];
                  return (
                    <video
                      controls
                      className="w-full"
                      style={{ maxHeight: 540 }}
                      crossOrigin="anonymous"
                      playsInline
                      onPlay={() => {
                        trackAndRefresh(0, course._id, activeContent._id);
                      }}
                      onTimeUpdate={async (e) => {
                        // heartbeat every ~10s
                        const now = Date.now();
                        const el = e.currentTarget as HTMLVideoElement;
                        const lastPing = (window as any)[`__vidPingAt_${activeContent._id}`] || 0;
                        if ((now - lastPing) > 10000) {
                          (window as any)[`__vidPingAt_${activeContent._id}`] = now;
                          await trackAndRefresh(10, course._id, activeContent._id);
                        }
                      }}
                      onPause={() => {
                        // Track final time when video is paused
                        const el = document.querySelector(`video[data-content-id="${activeContent._id}"]`) as HTMLVideoElement;
                        if (el) {
                          const currentTime = Math.floor(el.currentTime);
                          if (currentTime > 0) {
                            trackAndRefresh(0, course._id, activeContent._id);
                          }
                        }
                      }}
                      data-content-id={activeContent._id}
                    >
                      <source src={url} type={isFile ? `video/${url.split('.').pop()?.toLowerCase()}` : 'video/mp4'} />
                      Your browser does not support the video tag.
                    </video>
                  );
                })()}
                {activeContent.kind === 'pdf' && (
                  <>
                    <div className="p-2 flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                      <span>PDF Document</span>
                      {activeContent.url && (
                        <a 
                          href={(() => {
                            let url = activeContent.url;
                            if (!url.startsWith('http://') && !url.startsWith('https://')) {
                              const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
                              const baseUrl = apiUrl.replace('/api', '');
                              url = `${baseUrl}${url.startsWith('/') ? url : '/' + url}`;
                            }
                            return url;
                          })()} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                          onClick={() => trackAndRefresh(0, course._id, activeContent._id)}
                        >
                          Open in new tab
                        </a>
                      )}
                    </div>
                    {activeContent.url && activeContent.url.trim() ? (
                      <div className="w-full" style={{ height: 600 }}>
                        {(() => {
                          // Ensure absolute URL - if it's relative, prepend base URL
                          let pdfUrl = activeContent.url.trim();
                          console.log('Original PDF URL:', pdfUrl);
                          
                          if (!pdfUrl.startsWith('http://') && !pdfUrl.startsWith('https://')) {
                            // If relative, construct from base URL
                            const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                            
                            // Handle both /uploads/... and uploads/... formats
                            if (!pdfUrl.startsWith('/')) {
                              pdfUrl = '/' + pdfUrl;
                            }
                            
                            pdfUrl = `${baseUrl}${pdfUrl}`;
                            console.log('Constructed PDF URL:', pdfUrl);
                          }
                          
                          // Prevent rendering if URL is invalid
                          if (!pdfUrl || pdfUrl === '/' || pdfUrl === '') {
                            console.error('Invalid PDF URL:', pdfUrl);
                            return (
                              <div className="p-8 text-center text-gray-600 dark:text-gray-400">
                                <p>Invalid PDF URL</p>
                                <p className="text-xs mt-2">Please contact your teacher</p>
                                <p className="text-xs mt-1 text-red-500">URL: {activeContent.url}</p>
                              </div>
                            );
                          }
                          
                          // Try using object tag as fallback for better PDF support
                          return (
                            <div className="w-full h-full">
                              <object
                                data={pdfUrl}
                                type="application/pdf"
                                className="w-full h-full"
                                onLoad={() => {
                                  console.log('PDF loaded successfully:', pdfUrl);
                                  trackAndRefresh(0, course._id, activeContent._id);
                                  // Track time spent viewing PDF every 30 seconds
                                  const intervalId = setInterval(async () => {
                                    await trackAndRefresh(30, course._id, activeContent._id);
                                    load();
                                  }, 30000);
                                  (window as any)[`__pdfInterval_${activeContent._id}`] = intervalId;
                                }}
                              >
                                <iframe
                                  src={pdfUrl}
                                  className="w-full h-full border-0"
                                  title="PDF Viewer"
                                  onError={(e) => {
                                    console.error('PDF iframe failed to load:', pdfUrl, e);
                                    toast.error('Failed to load PDF. Try opening in new tab.');
                                  }}
                                />
                                <div className="p-8 text-center">
                                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                                    Unable to display PDF in browser
                                  </p>
                                  <a 
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                  >
                                    Download PDF
                                  </a>
                                </div>
                              </object>
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-gray-600 dark:text-gray-400">
                        <p>PDF URL not available</p>
                        <p className="text-xs mt-2">URL: {activeContent.url || '(empty)'}</p>
                      </div>
                    )}
                  </>
                )}
                {activeContent.kind === 'link' && (
                  <>
                    <div className="p-2 flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                      <span>Embedded Page</span>
                      {activeContent.url && (
                        <a href={activeContent.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Open in new tab</a>
                      )}
                    </div>
                    <iframe
                      title="Embedded Page"
                      src={activeContent.url}
                      className="w-full"
                      style={{ height: 600 }}
                      onLoad={() => {
                        trackAndRefresh(0, course._id, activeContent._id);
                        // Track time spent viewing link content every 30 seconds
                        const intervalId = setInterval(async () => {
                          await trackAndRefresh(30, course._id, activeContent._id);
                          // Reload course data to update progress display
                          load();
                        }, 30000);
                        // Store interval ID to clear it when component unmounts or content changes
                        (window as any)[`__linkInterval_${activeContent._id}`] = intervalId;
                      }}
                    />
                  </>
                )}
              </div>
            </Card>
          )}
        </div>
        <div>
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Sessions</h3>
            <div className="space-y-2">
              {Array.isArray(course.sessions) && course.sessions.length > 0 ? (
                course.sessions
                  .slice()
                  .sort((a: any, b: any) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
                  .map((s: any) => (
                    <div key={s._id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                      <div className="text-gray-900 dark:text-white">{s.topic || 'Session'}</div>
                      <div className="text-xs text-gray-500 flex items-center">
                        <Calendar className="w-3 h-3 mr-1" />
                        {new Date(s.startAt).toLocaleString()} • {s.durationMinutes} min
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-gray-600 dark:text-gray-400">No sessions scheduled</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};


